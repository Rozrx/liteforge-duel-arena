// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// LiteForge DEX — AMM constant-product AEGIS / wzkLTC milik LiteForge
/// (Bos 22 Des 2026: DEX sendiri, tidak numpang LitVMSwap).
/// Testnet chain 4441 dulu; mainnet wajib audit eksternal + multisig owner.
/// Fee swap 1%: 0,3% ke treasury, 0,7% tinggal di pool buat LP.
/// LP share = saldo internal (bukan NFT), add/remove kapan saja.
/// Native zkLTC: swap/add bisa kirim value (di-wrap ke wzkLTC di dalam),
/// hasil zkLTC di-unwrap otomatis. Approve selalu exact amount dari UI.
interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}
interface IWzk is IERC20 {
    function deposit() external payable;
    function withdraw(uint256 amount) external;
}

contract LiteForgeDEX {
    IERC20 public immutable aegis;
    IWzk public immutable wzk;
    address public owner;
    address public pendingOwner;
    address public treasury;
    bool public paused;

    uint256 public reserveAegis;
    uint256 public reserveWzk;
    uint256 public totalShares;
    mapping(address => uint256) public sharesOf;

    uint256 public constant FEE_BPS = 100;        // 1% total
    uint256 public constant TREASURY_BPS = 30;    // 0,3% dari input ke treasury
    uint256 public constant MIN_LIQUIDITY = 1000; // share pertama dikunci permanen
    address internal constant DEAD = 0x000000000000000000000000000000000000dEaD;

    uint256 private _lock = 1;
    modifier nonReentrant() {
        require(_lock == 1, "REENTRANCY");
        _lock = 2;
        _;
        _lock = 1;
    }
    modifier onlyOwner() { require(msg.sender == owner, "NOT_OWNER"); _; }

    event Swap(address indexed user, bool aegisIn, uint256 amountIn, uint256 amountOut, uint256 treasuryFee);
    event AddLiquidity(address indexed user, uint256 aegisAmt, uint256 wzkAmt, uint256 shares);
    event RemoveLiquidity(address indexed user, uint256 shares, uint256 aegisAmt, uint256 wzkAmt);
    event TreasurySet(address treasury);
    event Paused(bool paused);
    event OwnershipTransferStarted(address indexed from, address indexed to);
    event OwnershipTransferred(address indexed from, address indexed to);

    constructor(address _aegis, address _wzk, address _treasury) {
        require(_aegis != address(0) && _wzk != address(0) && _treasury != address(0), "ZERO_ADDR");
        aegis = IERC20(_aegis);
        wzk = IWzk(_wzk);
        treasury = _treasury;
        owner = msg.sender;
    }

    receive() external payable {} // terima zkLTC hasil unwrap wzk

    // ---------- view / quote ----------
    function getReserves() external view returns (uint256, uint256) {
        return (reserveAegis, reserveWzk);
    }
    /// Quote persis rumus swap: fee 1% dipotong dari input
    /// (0,3% treasury + 0,7% LP), sisanya masuk kurva x*y=k.
    function quote(bool aegisIn, uint256 amountIn) public view returns (uint256 amountOut, uint256 treasuryFee) {
        require(amountIn > 0, "ZERO_IN");
        (uint256 rIn, uint256 rOut) = aegisIn ? (reserveAegis, reserveWzk) : (reserveWzk, reserveAegis);
        require(rIn > 0 && rOut > 0, "NO_LIQUIDITY");
        treasuryFee = amountIn * TREASURY_BPS / 10000;
        uint256 inAfterFee = amountIn * (10000 - FEE_BPS) / 10000;
        amountOut = rOut * inAfterFee / (rIn + inAfterFee);
        require(amountOut > 0 && amountOut < rOut, "BAD_OUT");
    }
    function priceAegisPerZk() external view returns (uint256) {
        require(reserveWzk > 0, "NO_LIQUIDITY");
        return reserveAegis * 1e18 / reserveWzk;
    }

    // ---------- swap ----------
    /// aegisIn=true: bayar AEGIS (approve exact), terima zkLTC native.
    /// aegisIn=false: kirim zkLTC native sebagai value (amountIn == msg.value),
    /// terima AEGIS. minOut = slippage guard, deadline = anti tx basi.
    function swap(bool aegisIn, uint256 amountIn, uint256 minOut, uint256 deadline)
        external payable nonReentrant returns (uint256 amountOut)
    {
        require(!paused, "PAUSED");
        require(block.timestamp <= deadline, "EXPIRED");
        require(minOut > 0, "ZERO_MINOUT");
        uint256 treasuryFee;
        (amountOut, treasuryFee) = quote(aegisIn, amountIn);
        require(amountOut >= minOut, "SLIPPAGE");

        if (aegisIn) {
            require(msg.value == 0, "NO_VALUE");
            _pull(aegis, amountIn);
            if (treasuryFee > 0) _push(aegis, treasury, treasuryFee);
            reserveAegis += amountIn - treasuryFee;
            reserveWzk -= amountOut;
            wzk.withdraw(amountOut);
            _sendNative(msg.sender, amountOut);
        } else {
            require(msg.value == amountIn, "VALUE_MISMATCH");
            wzk.deposit{value: amountIn}();
            if (treasuryFee > 0) _push(wzk, treasury, treasuryFee);
            reserveWzk += amountIn - treasuryFee;
            reserveAegis -= amountOut;
            _push(aegis, msg.sender, amountOut);
        }
        emit Swap(msg.sender, aegisIn, amountIn, amountOut, treasuryFee);
    }

    // ---------- liquidity ----------
    /// Tambah likuiditas: AEGIS via approve exact + zkLTC native sebagai
    /// value (wzkAmt == msg.value) ATAU wzkAmt dari saldo wzk (value 0,
    /// approve exact wzk). Rasio mengikuti harga pool; kelebihan sisi
    /// yang tidak terpakai dikembalikan (refund) di tx yang sama.
    function addLiquidity(uint256 aegisAmt, uint256 wzkAmt, uint256 minShares, uint256 deadline)
        external payable nonReentrant returns (uint256 shares)
    {
        require(block.timestamp <= deadline, "EXPIRED");
        require(aegisAmt > 0 && wzkAmt > 0, "ZERO_AMT");
        uint256 useA = aegisAmt;
        uint256 useW = wzkAmt;
        if (totalShares == 0) {
            shares = _sqrt(aegisAmt * wzkAmt);
            require(shares > MIN_LIQUIDITY, "TOO_SMALL");
            shares -= MIN_LIQUIDITY;
            totalShares = MIN_LIQUIDITY;
            sharesOf[DEAD] = MIN_LIQUIDITY;
        } else {
            uint256 shareA = aegisAmt * totalShares / reserveAegis;
            uint256 shareW = wzkAmt * totalShares / reserveWzk;
            shares = shareA < shareW ? shareA : shareW;
            require(shares > 0, "TOO_SMALL");
            useA = shares * reserveAegis / totalShares;
            useW = shares * reserveWzk / totalShares;
            // pembulatan ke atas 1 wei supaya reserve tidak bocor
            if (useA * totalShares < shares * reserveAegis) useA += 1;
            if (useW * totalShares < shares * reserveWzk) useW += 1;
            require(useA <= aegisAmt && useW <= wzkAmt, "RATIO");
        }
        require(shares >= minShares, "SLIPPAGE");
        _pull(aegis, aegisAmt);
        if (msg.value > 0) {
            require(msg.value == wzkAmt, "VALUE_MISMATCH");
            wzk.deposit{value: wzkAmt}();
        } else {
            _pull(wzk, wzkAmt);
        }
        reserveAegis += useA;
        reserveWzk += useW;
        totalShares += shares;
        sharesOf[msg.sender] += shares;
        if (aegisAmt > useA) _push(aegis, msg.sender, aegisAmt - useA);
        if (wzkAmt > useW) { // refund zkLTC native
            wzk.withdraw(wzkAmt - useW);
            _sendNative(msg.sender, wzkAmt - useW);
        }
        emit AddLiquidity(msg.sender, useA, useW, shares);
    }

    /// Kurang likuiditas: share dibakar, terima AEGIS + zkLTC native
    /// proporsional. Selalu bisa walau paused (dana LP tidak disandera).
    function removeLiquidity(uint256 shares, uint256 minAegis, uint256 minWzk, uint256 deadline)
        external nonReentrant returns (uint256 aegisAmt, uint256 wzkAmt)
    {
        require(block.timestamp <= deadline, "EXPIRED");
        require(shares > 0 && sharesOf[msg.sender] >= shares, "BAD_SHARES");
        aegisAmt = shares * reserveAegis / totalShares;
        wzkAmt = shares * reserveWzk / totalShares;
        require(aegisAmt >= minAegis && wzkAmt >= minWzk, "SLIPPAGE");
        require(aegisAmt > 0 && wzkAmt > 0, "TOO_SMALL");
        sharesOf[msg.sender] -= shares;
        totalShares -= shares;
        reserveAegis -= aegisAmt;
        reserveWzk -= wzkAmt;
        _push(aegis, msg.sender, aegisAmt);
        wzk.withdraw(wzkAmt);
        _sendNative(msg.sender, wzkAmt);
        emit RemoveLiquidity(msg.sender, shares, aegisAmt, wzkAmt);
    }

    // ---------- admin ----------
    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "ZERO_ADDR");
        treasury = _treasury;
        emit TreasurySet(_treasury);
    }
    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit Paused(_paused);
    }
    function transferOwnership(address to) external onlyOwner {
        require(to != address(0), "ZERO_ADDR");
        pendingOwner = to;
        emit OwnershipTransferStarted(owner, to);
    }
    function acceptOwnership() external {
        require(msg.sender == pendingOwner, "NOT_PENDING");
        emit OwnershipTransferred(owner, pendingOwner);
        owner = pendingOwner;
        pendingOwner = address(0);
    }
    /// Selamatkan token nyasar yang BUKAN reserve pool (kelebihan saldo
    /// di atas reserve saja; reserve LP tidak bisa disentuh owner).
    function skim(address token) external onlyOwner nonReentrant {
        IERC20 t = IERC20(token);
        uint256 bal = t.balanceOf(address(this));
        uint256 keep = token == address(aegis) ? reserveAegis
            : token == address(wzk) ? reserveWzk : 0;
        require(bal > keep, "NOTHING");
        _push(t, treasury, bal - keep);
    }

    // ---------- internal ----------
    function _pull(IERC20 token, uint256 amount) internal {
        uint256 before = token.balanceOf(address(this));
        require(token.transferFrom(msg.sender, address(this), amount), "TRANSFER_FROM_FAIL");
        require(token.balanceOf(address(this)) - before == amount, "FEE_TOKEN_UNSUPPORTED");
    }
    function _push(IERC20 token, address to, uint256 amount) internal {
        require(token.transfer(to, amount), "TRANSFER_FAIL");
    }
    function _sendNative(address to, uint256 amount) internal {
        (bool ok, ) = payable(to).call{value: amount}("");
        require(ok, "NATIVE_SEND_FAIL");
    }
    function _sqrt(uint256 y) internal pure returns (uint256 z) {
        if (y > 3) {
            z = y;
            uint256 x = y / 2 + 1;
            while (x < z) { z = x; x = (y / x + x) / 2; }
        } else if (y != 0) z = 1;
    }
}
