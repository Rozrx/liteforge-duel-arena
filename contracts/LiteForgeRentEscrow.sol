// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// LiteForge Player NFT Rent Escrow (Bos 23 Des 2026).
///
/// Pemilik NFT yang punya minimal 2 NFT bisa merentalkan
/// kelebihannya. Syarat minimal 2 + satu NFT pegangan ditegakkan
/// server dari balanceOf on-chain sebelum listing dan sebelum
/// rental dimulai; kontrak ini menjaga custody-nya:
///
/// 1. Listing: NFT masuk escrow kontrak (approve exact 1 token).
///    Pemilik bisa cancel sebelum disewa, NFT balik langsung.
/// 2. Rental: harga dibayar saldo AEGIS in-game (ledger server),
///    jadi mulai sewa dikunci voucher EIP-712 signer server yang
///    menyebut listingId + wallet penyewa + durasi + harga persis
///    + expiry sewa. Selama rental aktif pemilik TIDAK bisa cancel
///    dan NFT tidak bisa diambil siapa pun. Penyewa tidak menerima
///    NFT ke wallet — hanya manfaat in-game dari server.
/// 3. Expiry: siapa pun (server keeper) bisa memicu returnExpired,
///    NFT hanya bisa balik ke wallet pemilik asal. Listing yang
///    tidak disewa juga kedaluwarsa dan balik ke pemilik.
/// 4. Owner (Safe multisig 2-of-3) HANYA bisa: pause listing/rental
///    baru, whitelist NFT, ganti signer (epoch naik), transfer
///    ownership dua langkah. TIDAK ada fungsi ambil NFT/dana,
///    rescue, atau sweep. Pause tidak menahan cancel/return.
///
/// Testnet chain 4441 dulu; mainnet wajib audit eksternal.

interface IERC721Lite {
    function safeTransferFrom(address from, address to, uint256 tokenId) external;
    function ownerOf(uint256 tokenId) external view returns (address);
}

contract LiteForgeRentEscrow {
    enum State { NONE, ACTIVE, RENTED, CANCELLED, RETURNED }

    struct Listing {
        address owner;
        address nft;
        uint256 tokenId;
        uint256 price1;     // AEGIS tenths, 1 hari
        uint256 price7;     // AEGIS tenths, 7 hari
        uint256 price30;    // AEGIS tenths, 30 hari
        uint64 listingExpiresAt;
        uint64 rentExpiresAt;
        State state;
        address renter;
    }

    uint256 public constant MIN_PRICE_TENTHS = 50;      // 5 AEGIS
    uint256 public constant MAX_PRICE_TENTHS = 8000;    // 800 AEGIS
    uint64 public constant MIN_LISTING_DURATION = 1 hours;
    uint64 public constant MAX_LISTING_DURATION = 30 days;

    address public owner;
    address public pendingOwner;
    address public signer;
    uint256 public signerEpoch;
    bool public paused;

    uint256 public nextListingId = 1;
    mapping(uint256 => Listing) public listings;
    mapping(address => bool) public nftWhitelisted;
    mapping(bytes32 => bool) public voucherUsed;

    uint256 private _lock = 1;
    bool private _listingInProgress;

    bytes32 public immutable DOMAIN_SEPARATOR;
    bytes32 public constant RENT_TYPEHASH = keccak256(
        "RentStart(uint256 listingId,address renter,uint256 days_,uint256 priceTenths,uint64 rentExpiresAt,uint256 nonce,uint64 expiry,uint256 epoch)"
    );

    event Listed(uint256 indexed id, address indexed owner, address indexed nft,
        uint256 tokenId, uint256 price1, uint256 price7, uint256 price30,
        uint64 listingExpiresAt);
    event Cancelled(uint256 indexed id);
    event RentStarted(uint256 indexed id, address indexed renter,
        uint256 days_, uint256 priceTenths, uint64 rentExpiresAt);
    event Returned(uint256 indexed id, address indexed owner);
    event Paused(bool paused);
    event SignerSet(address signer, uint256 epoch);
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

    constructor(address _owner, address _signer, address[] memory _nfts) {
        require(_owner != address(0) && _signer != address(0), "ZERO_ADDR");
        require(_signer != _owner, "SIGNER_IS_OWNER");
        owner = _owner;
        signer = _signer;
        signerEpoch = 1;
        for (uint256 i = 0; i < _nfts.length; i++) {
            require(_nfts[i] != address(0), "ZERO_NFT");
            nftWhitelisted[_nfts[i]] = true;
            emit NftWhitelisted(_nfts[i], true);
        }
        DOMAIN_SEPARATOR = keccak256(abi.encode(
            keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
            keccak256(bytes("LiteForgeRentEscrow")),
            keccak256(bytes("1")),
            block.chainid,
            address(this)
        ));
    }

    function priceFor(uint256 id, uint256 days_) public view returns (uint256) {
        Listing storage l = listings[id];
        if (days_ == 1) return l.price1;
        if (days_ == 7) return l.price7;
        if (days_ == 30) return l.price30;
        return 0;
    }

    function list(address nft, uint256 tokenId,
        uint256 price1, uint256 price7, uint256 price30, uint64 duration)
        external nonReentrant notPaused returns (uint256 id)
    {
        require(nftWhitelisted[nft], "NFT_NOT_WHITELISTED");
        require(duration >= MIN_LISTING_DURATION &&
            duration <= MAX_LISTING_DURATION, "BAD_DURATION");
        require(price1 >= MIN_PRICE_TENTHS && price30 <= MAX_PRICE_TENTHS &&
            price7 >= price1 && price30 >= price7, "BAD_PRICE");
        require(IERC721Lite(nft).ownerOf(tokenId) == msg.sender, "NOT_TOKEN_OWNER");

        id = nextListingId++;
        uint64 expiresAt = uint64(block.timestamp) + duration;
        listings[id] = Listing({
            owner: msg.sender, nft: nft, tokenId: tokenId,
            price1: price1, price7: price7, price30: price30,
            listingExpiresAt: expiresAt, rentExpiresAt: 0,
            state: State.ACTIVE, renter: address(0)
        });
        _listingInProgress = true;
        IERC721Lite(nft).safeTransferFrom(msg.sender, address(this), tokenId);
        _listingInProgress = false;
        require(IERC721Lite(nft).ownerOf(tokenId) == address(this), "ESCROW_FAILED");
        emit Listed(id, msg.sender, nft, tokenId, price1, price7, price30, expiresAt);
    }

    function onERC721Received(address, address, uint256, bytes calldata)
        external view returns (bytes4)
    {
        require(_listingInProgress, "DIRECT_TRANSFER_REJECTED");
        return 0x150b7a02;
    }

    /// Cancel hanya pemilik dan hanya sebelum disewa.
    function cancel(uint256 id) external nonReentrant {
        Listing storage l = listings[id];
        require(l.state == State.ACTIVE, "NOT_ACTIVE");
        require(msg.sender == l.owner, "NOT_OWNER_OF_LISTING");
        l.state = State.CANCELLED;
        IERC721Lite(l.nft).safeTransferFrom(address(this), l.owner, l.tokenId);
        emit Cancelled(id);
    }

    function rentDigest(uint256 id, address renter, uint256 days_,
        uint256 priceTenths, uint64 rentExpiresAt,
        uint256 nonce, uint64 expiry, uint256 epoch)
        public view returns (bytes32)
    {
        return keccak256(abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR,
            keccak256(abi.encode(RENT_TYPEHASH, id, renter, days_,
                priceTenths, rentExpiresAt, nonce, expiry, epoch))));
    }

    /// Server debit ledger penyewa (ditahan) dulu, lalu voucher ini
    /// mengunci NFT sampai rentExpiresAt. Siapa pun boleh submit;
    /// isi voucher tidak bisa diubah tanpa tanda tangan signer.
    function startRent(uint256 id, address renter, uint256 days_,
        uint64 rentExpiresAt, uint256 nonce, uint64 expiry, bytes calldata sig)
        external nonReentrant notPaused
    {
        Listing storage l = listings[id];
        require(l.state == State.ACTIVE, "NOT_ACTIVE");
        require(block.timestamp <= l.listingExpiresAt, "LISTING_EXPIRED");
        require(renter != address(0) && renter != l.owner, "BAD_RENTER");
        uint256 price = priceFor(id, days_);
        require(price > 0, "BAD_DAYS");
        uint256 wantExpiry = block.timestamp + days_ * 1 days;
        require(rentExpiresAt >= wantExpiry - 1 hours &&
            rentExpiresAt <= wantExpiry + 1 hours, "BAD_RENT_EXPIRY");
        require(block.timestamp <= expiry, "VOUCHER_EXPIRED");
        require(expiry <= block.timestamp + 1 hours, "VOUCHER_TTL_TOO_LONG");

        bytes32 digest = rentDigest(id, renter, days_, price,
            rentExpiresAt, nonce, expiry, signerEpoch);
        require(!voucherUsed[digest], "VOUCHER_USED");
        require(_recover(digest, sig) == signer, "BAD_SIGNATURE");

        voucherUsed[digest] = true;
        l.state = State.RENTED;
        l.renter = renter;
        l.rentExpiresAt = rentExpiresAt;
        emit RentStarted(id, renter, days_, price, rentExpiresAt);
    }

    /// Listing tidak disewa lewat masa, atau rental selesai:
    /// siapa pun boleh memicu, NFT tetap balik pemilik asal.
    function returnExpired(uint256 id) external nonReentrant {
        Listing storage l = listings[id];
        bool listingDone = l.state == State.ACTIVE &&
            block.timestamp > l.listingExpiresAt;
        bool rentDone = l.state == State.RENTED &&
            block.timestamp > l.rentExpiresAt;
        require(listingDone || rentDone, "NOT_EXPIRED");
        l.state = State.RETURNED;
        IERC721Lite(l.nft).safeTransferFrom(address(this), l.owner, l.tokenId);
        emit Returned(id, l.owner);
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

    /* Owner Safe: pause/whitelist/signer/ownership saja.
       Sengaja TIDAK ada fungsi ambil NFT. */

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

    receive() external payable { revert("NO_PAYMENT"); }
}
