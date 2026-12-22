// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// LiteForge Marketplace Escrow (Bos 23 Des 2026: escrow marketplace
/// jangan wallet EOA server lagi, jadikan smart contract).
///
/// Masalah lama: NFT listing masuk wallet escrow EOA, kunci di Pages
/// Secrets. Kunci bocor = semua NFT listing + zkLTC escrow bisa diambil.
/// Kontrak ini menggantikan custody itu:
///
/// 1. zkLTC listing = FULL atomik/trustless. NFT terkunci di kontrak,
///    pembeli bayar zkLTC persis harga, kontrak langsung kirim NFT ke
///    pembeli, penjual dapat harga - fee 5%, fee ke treasury. Server
///    tidak pegang apa-apa dan tidak bisa campur tangan.
/// 2. AEGIS listing = harga dibayar saldo in-game (ledger server), jadi
///    tidak mungkin atomik on-chain. NFT tetap terkunci di kontrak dan
///    HANYA bisa lepas lewat voucher EIP-712 bertanda tangan signer
///    server yang menyebut listingId + wallet pembeli + harga persis.
///    Kontrak menolak lepas ke alamat lain. Server debit ledger dulu,
///    baru tanda tangan; kalau release revert (mis. penjual cancel
///    duluan), server wajib refund ledger pembeli (jalur refund lama).
/// 3. Cancel hanya penjual, NFT balik ke penjual. Listing kedaluwarsa
///    bisa dikembalikan siapa pun, tetap ke penjual.
/// 4. Owner (Safe multisig 2-of-3) HANYA bisa: pause listing/buy baru,
///    whitelist kontrak NFT, ganti signer (epoch naik, voucher lama
///    mati), ganti treasury, transfer ownership dua langkah. Owner
///    TIDAK BISA mengambil NFT listing, dana kredit, atau mengubah
///    harga/penerima listing yang sudah ada. Tidak ada rescue/sweep.
///
/// Pembayaran zkLTC memakai pull-payment (kredit + withdraw) supaya
/// penjual/treasury yang menolak ETH tidak bisa mengunci penjualan.
/// Approve dari UI wajib exact satu token (tidak pernah
/// setApprovalForAll), sama seperti migrasi NFT v2.
///
/// Testnet chain 4441 dulu; mainnet wajib audit eksternal.

interface IERC721Lite {
    function transferFrom(address from, address to, uint256 tokenId) external;
    function safeTransferFrom(address from, address to, uint256 tokenId) external;
    function ownerOf(uint256 tokenId) external view returns (address);
}

contract LiteForgeMarketEscrow {
    enum Currency { ZKLTC, AEGIS_LEDGER }
    enum State { NONE, ACTIVE, SOLD, CANCELLED, RETURNED }

    struct Listing {
        address seller;
        address nft;
        uint256 tokenId;
        Currency currency;
        uint256 price;      // zkLTC: wei. AEGIS: tenths (10 = 1 AEGIS).
        uint64 expiresAt;
        State state;
        address buyer;      // terisi saat SOLD
    }

    uint256 public constant FEE_BPS = 500;          // 5% sama seperti sekarang
    uint256 public constant MIN_ZKLTC = 0.001 ether;
    uint256 public constant MAX_ZKLTC = 10 ether;
    uint256 public constant MIN_AEGIS_TENTHS = 100;         // 10 AEGIS
    uint256 public constant MAX_AEGIS_TENTHS = 10_000_000;  // 1.000.000 AEGIS
    uint64 public constant MIN_DURATION = 1 hours;
    uint64 public constant MAX_DURATION = 30 days;

    address public owner;
    address public pendingOwner;
    address public treasury;
    address public signer;
    uint256 public signerEpoch;
    bool public paused;

    uint256 public nextListingId = 1;
    mapping(uint256 => Listing) public listings;
    mapping(address => bool) public nftWhitelisted;
    mapping(address => uint256) public credits;   // pull-payment zkLTC
    mapping(bytes32 => bool) public voucherUsed;

    uint256 private _lock = 1;
    bool private _listingInProgress;

    bytes32 public immutable DOMAIN_SEPARATOR;
    bytes32 public constant RELEASE_TYPEHASH = keccak256(
        "AegisRelease(uint256 listingId,address buyer,uint256 priceTenths,uint256 nonce,uint64 expiry,uint256 epoch)"
    );

    event Listed(uint256 indexed id, address indexed seller, address indexed nft,
        uint256 tokenId, Currency currency, uint256 price, uint64 expiresAt);
    event Cancelled(uint256 indexed id);
    event ReturnedExpired(uint256 indexed id);
    event BoughtZk(uint256 indexed id, address indexed buyer, uint256 price, uint256 fee, uint256 sellerNet);
    event ReleasedAegis(uint256 indexed id, address indexed buyer, uint256 priceTenths);
    event Withdrawn(address indexed account, uint256 amount);
    event Paused(bool paused);
    event SignerSet(address signer, uint256 epoch);
    event TreasurySet(address treasury);
    event NftWhitelisted(address indexed nft, bool allowed);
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

    constructor(address _owner, address _treasury, address _signer, address[] memory _nfts) {
        require(_owner != address(0) && _treasury != address(0) && _signer != address(0), "ZERO_ADDR");
        require(_signer != _owner, "SIGNER_IS_OWNER");
        owner = _owner;
        treasury = _treasury;
        signer = _signer;
        signerEpoch = 1;
        for (uint256 i = 0; i < _nfts.length; i++) {
            require(_nfts[i] != address(0), "ZERO_NFT");
            nftWhitelisted[_nfts[i]] = true;
            emit NftWhitelisted(_nfts[i], true);
        }
        DOMAIN_SEPARATOR = keccak256(abi.encode(
            keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
            keccak256(bytes("LiteForgeMarketEscrow")),
            keccak256(bytes("1")),
            block.chainid,
            address(this)
        ));
    }

    /* ---------------- listing ---------------- */

    function list(address nft, uint256 tokenId, Currency currency, uint256 price, uint64 duration)
        external nonReentrant notPaused returns (uint256 id)
    {
        require(nftWhitelisted[nft], "NFT_NOT_WHITELISTED");
        require(duration >= MIN_DURATION && duration <= MAX_DURATION, "BAD_DURATION");
        if (currency == Currency.ZKLTC) {
            require(price >= MIN_ZKLTC && price <= MAX_ZKLTC, "BAD_PRICE");
        } else {
            require(price >= MIN_AEGIS_TENTHS && price <= MAX_AEGIS_TENTHS, "BAD_PRICE");
        }
        require(IERC721Lite(nft).ownerOf(tokenId) == msg.sender, "NOT_TOKEN_OWNER");

        id = nextListingId++;
        uint64 expiresAt = uint64(block.timestamp) + duration;
        listings[id] = Listing({
            seller: msg.sender, nft: nft, tokenId: tokenId,
            currency: currency, price: price, expiresAt: expiresAt,
            state: State.ACTIVE, buyer: address(0)
        });
        _listingInProgress = true;
        IERC721Lite(nft).safeTransferFrom(msg.sender, address(this), tokenId);
        _listingInProgress = false;
        require(IERC721Lite(nft).ownerOf(tokenId) == address(this), "ESCROW_FAILED");
        emit Listed(id, msg.sender, nft, tokenId, currency, price, expiresAt);
    }

    /// Hanya menerima NFT yang sedang di-list lewat list(); transfer
    /// langsung ke kontrak ditolak supaya NFT tidak nyangkut tanpa listing.
    function onERC721Received(address, address, uint256, bytes calldata)
        external view returns (bytes4)
    {
        require(_listingInProgress, "DIRECT_TRANSFER_REJECTED");
        return 0x150b7a02;
    }

    function cancel(uint256 id) external nonReentrant {
        Listing storage l = listings[id];
        require(l.state == State.ACTIVE, "NOT_ACTIVE");
        require(msg.sender == l.seller, "NOT_SELLER");
        l.state = State.CANCELLED;
        IERC721Lite(l.nft).safeTransferFrom(address(this), l.seller, l.tokenId);
        emit Cancelled(id);
    }

    /// Listing lewat masa: siapa pun boleh memicu, NFT tetap balik penjual.
    function returnExpired(uint256 id) external nonReentrant {
        Listing storage l = listings[id];
        require(l.state == State.ACTIVE, "NOT_ACTIVE");
        require(block.timestamp > l.expiresAt, "NOT_EXPIRED");
        l.state = State.RETURNED;
        IERC721Lite(l.nft).safeTransferFrom(address(this), l.seller, l.tokenId);
        emit ReturnedExpired(id);
    }

    /* ---------------- zkLTC: atomik ---------------- */

    function buyZk(uint256 id) external payable nonReentrant notPaused {
        Listing storage l = listings[id];
        require(l.state == State.ACTIVE, "NOT_ACTIVE");
        require(l.currency == Currency.ZKLTC, "NOT_ZKLTC_LISTING");
        require(block.timestamp <= l.expiresAt, "EXPIRED");
        require(msg.sender != l.seller, "SELF_BUY");
        require(msg.value == l.price, "EXACT_PRICE_ONLY");

        uint256 fee = (l.price * FEE_BPS) / 10_000;
        uint256 sellerNet = l.price - fee;
        l.state = State.SOLD;
        l.buyer = msg.sender;
        credits[l.seller] += sellerNet;
        credits[treasury] += fee;
        IERC721Lite(l.nft).safeTransferFrom(address(this), msg.sender, l.tokenId);
        emit BoughtZk(id, msg.sender, l.price, fee, sellerNet);
    }

    function withdraw() external nonReentrant {
        uint256 amount = credits[msg.sender];
        require(amount > 0, "NO_CREDIT");
        credits[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "WITHDRAW_FAILED");
        emit Withdrawn(msg.sender, amount);
    }

    /* ---------------- AEGIS ledger: voucher signer ---------------- */

    function releaseDigest(uint256 id, address buyer, uint256 priceTenths,
        uint256 nonce, uint64 expiry, uint256 epoch) public view returns (bytes32)
    {
        return keccak256(abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR,
            keccak256(abi.encode(RELEASE_TYPEHASH, id, buyer, priceTenths, nonce, expiry, epoch))));
    }

    /// Server debit ledger pembeli dulu, lalu tanda tangan voucher ini.
    /// Siapa pun boleh submit; NFT hanya bisa pergi ke buyer di voucher.
    function releaseAegis(uint256 id, address buyer, uint256 nonce, uint64 expiry, bytes calldata sig)
        external nonReentrant notPaused
    {
        Listing storage l = listings[id];
        require(l.state == State.ACTIVE, "NOT_ACTIVE");
        require(l.currency == Currency.AEGIS_LEDGER, "NOT_AEGIS_LISTING");
        require(buyer != address(0) && buyer != l.seller, "BAD_BUYER");
        require(block.timestamp <= expiry, "VOUCHER_EXPIRED");
        require(expiry <= block.timestamp + 1 hours, "VOUCHER_TTL_TOO_LONG");

        bytes32 digest = releaseDigest(id, buyer, l.price, nonce, expiry, signerEpoch);
        require(!voucherUsed[digest], "VOUCHER_USED");
        require(_recover(digest, sig) == signer, "BAD_SIGNATURE");

        voucherUsed[digest] = true;
        l.state = State.SOLD;
        l.buyer = buyer;
        IERC721Lite(l.nft).safeTransferFrom(address(this), buyer, l.tokenId);
        emit ReleasedAegis(id, buyer, l.price);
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

    /* ---------------- owner (Safe multisig) ----------------
       Sengaja TIDAK ada fungsi ambil NFT/dana listing. Pause hanya
       menghentikan listing/buy/release baru; cancel, returnExpired,
       dan withdraw kredit tetap jalan saat pause. */

    function setPaused(bool p) external onlyOwner {
        paused = p;
        emit Paused(p);
    }

    function setSigner(address newSigner) external onlyOwner {
        require(newSigner != address(0) && newSigner != owner, "BAD_SIGNER");
        signer = newSigner;
        signerEpoch += 1;   // voucher epoch lama mati semua
        emit SignerSet(newSigner, signerEpoch);
    }

    function setTreasury(address newTreasury) external onlyOwner {
        require(newTreasury != address(0), "ZERO_ADDR");
        treasury = newTreasury;
        emit TreasurySet(newTreasury);
    }

    function setNftWhitelisted(address nft, bool allowed) external onlyOwner {
        require(nft != address(0), "ZERO_ADDR");
        nftWhitelisted[nft] = allowed;
        emit NftWhitelisted(nft, allowed);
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

    /// Tolak zkLTC kiriman langsung; dana hanya masuk lewat buyZk.
    receive() external payable { revert("USE_BUY"); }
}
