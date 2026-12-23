// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// LiteForge Prize Claim (Bos 24 Des 2026: kontrak claim reward zkLTC
/// khusus, jangan transfer langsung dari wallet signer lagi).
///
/// Alur:
/// 1. Treasury mengisi kontrak ini dengan zkLTC testnet (receive()).
/// 2. Pemain sign pesan claim di Wallet (jumlah + wallet + nonce).
/// 3. Server debit saldo hadiah in-game secara atomik, lalu signer
///    server menandatangani voucher EIP-712 yang mengikat recipient,
///    amount persis, nonce sekali pakai, expiry, dan signerEpoch.
/// 4. Server submit claim(); kontrak membayar recipient persis amount
///    voucher. Siapa pun boleh submit voucher, dana hanya bisa pergi
///    ke recipient yang tertulis di voucher.
///
/// Owner = Safe multisig 2-of-3. Owner hanya bisa pause, rotasi
/// signer (epoch naik, voucher lama mati), dan transfer ownership
/// dua langkah. Owner TIDAK bisa menarik zkLTC dari kontrak; tidak
/// ada rescue/sweep/withdraw owner. Batas per claim keras 0,01 zkLTC
/// sama seperti cap server, jadi signer bocor pun tidak bisa menguras
/// kontrak dalam satu voucher raksasa.
///
/// Testnet chain 4441 dulu; mainnet wajib audit eksternal.

contract LiteForgePrizeClaim {
    uint256 public constant MAX_CLAIM = 0.01 ether;
    uint64 public constant MAX_VOUCHER_TTL = 7 days;

    address public owner;
    address public pendingOwner;
    address public treasury;
    address public signer;
    uint256 public signerEpoch;
    bool public paused;

    uint256 public totalFunded;
    uint256 public totalClaimed;
    mapping(address => uint256) public claimedBy;
    mapping(bytes32 => bool) public voucherUsed;

    uint256 private _lock = 1;

    bytes32 public immutable DOMAIN_SEPARATOR;
    bytes32 public constant CLAIM_TYPEHASH = keccak256(
        "PrizeClaim(address recipient,uint256 amount,uint256 nonce,uint64 expiry,uint256 epoch)"
    );

    event Funded(address indexed from, uint256 amount);
    event Claimed(address indexed recipient, uint256 amount, uint256 nonce, uint256 epoch);
    event Paused(bool paused);
    event SignerSet(address signer, uint256 epoch);
    event OwnershipTransferStarted(address indexed from, address indexed to);
    event OwnershipTransferred(address indexed from, address indexed to);

    modifier nonReentrant() {
        require(_lock == 1, "REENTRANCY");
        _lock = 2;
        _;
        _lock = 1;
    }
    modifier onlyOwner() { require(msg.sender == owner, "NOT_OWNER"); _; }
    modifier notPaused() { require(!paused, "PAUSED"); _; }

    constructor(address _owner, address _treasury, address _signer) {
        require(_owner != address(0) && _treasury != address(0) && _signer != address(0), "ZERO_ADDR");
        require(_signer != _owner, "SIGNER_IS_OWNER");
        owner = _owner;
        treasury = _treasury;
        signer = _signer;
        signerEpoch = 1;
        DOMAIN_SEPARATOR = keccak256(abi.encode(
            keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
            keccak256(bytes("LiteForgePrizeClaim")),
            keccak256(bytes("1")),
            block.chainid,
            address(this)
        ));
    }

    /// Treasury (atau siapa pun) mengisi pool claim. Dana yang masuk
    /// hanya bisa keluar lewat voucher claim yang sah.
    receive() external payable {
        require(msg.value > 0, "ZERO_FUND");
        totalFunded += msg.value;
        emit Funded(msg.sender, msg.value);
    }

    function claimDigest(address recipient, uint256 amount, uint256 nonce,
        uint64 expiry, uint256 epoch) public view returns (bytes32)
    {
        return keccak256(abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR,
            keccak256(abi.encode(CLAIM_TYPEHASH, recipient, amount, nonce, expiry, epoch))));
    }

    function claim(address recipient, uint256 amount, uint256 nonce,
        uint64 expiry, bytes calldata sig) external nonReentrant notPaused
    {
        require(recipient != address(0), "BAD_RECIPIENT");
        require(amount > 0 && amount <= MAX_CLAIM, "BAD_AMOUNT");
        require(block.timestamp <= expiry, "VOUCHER_EXPIRED");
        require(expiry <= block.timestamp + MAX_VOUCHER_TTL, "VOUCHER_TTL_TOO_LONG");
        require(address(this).balance >= amount, "INSUFFICIENT_POOL");

        bytes32 digest = claimDigest(recipient, amount, nonce, expiry, signerEpoch);
        require(!voucherUsed[digest], "VOUCHER_USED");
        require(_recover(digest, sig) == signer, "BAD_SIGNATURE");

        voucherUsed[digest] = true;
        totalClaimed += amount;
        claimedBy[recipient] += amount;
        (bool ok, ) = payable(recipient).call{value: amount}("");
        require(ok, "PAYOUT_FAILED");
        emit Claimed(recipient, amount, nonce, signerEpoch);
    }

    function _recover(bytes32 digest, bytes calldata sig) internal pure returns (address) {
        require(sig.length == 65, "BAD_SIG_LENGTH");
        bytes32 r; bytes32 s; uint8 v;
        assembly {
            r := calldataload(sig.offset)
            s := calldataload(add(sig.offset, 32))
            v := byte(0, calldataload(add(sig.offset, 64)))
        }
        require(v == 27 || v == 28, "BAD_SIG_V");
        require(uint256(s) <= 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0, "SIG_MALLEABLE");
        address recovered = ecrecover(digest, v, r, s);
        require(recovered != address(0), "BAD_SIGNATURE");
        return recovered;
    }

    /* Owner Safe: pause + rotasi signer + ownership saja.
       Sengaja tidak ada withdraw/rescue/sweep. */

    function setPaused(bool p) external onlyOwner {
        paused = p;
        emit Paused(p);
    }

    function setSigner(address newSigner) external onlyOwner {
        require(newSigner != address(0) && newSigner != owner, "BAD_SIGNER");
        signer = newSigner;
        signerEpoch += 1;
        emit SignerSet(newSigner, signerEpoch);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0) && newOwner != signer, "BAD_OWNER");
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    function acceptOwnership() external {
        require(msg.sender == pendingOwner, "NOT_PENDING_OWNER");
        emit OwnershipTransferred(owner, pendingOwner);
        owner = pendingOwner;
        pendingOwner = address(0);
    }
}
