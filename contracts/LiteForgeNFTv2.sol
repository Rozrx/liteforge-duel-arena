// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

interface ILiteForgeLegacyNFT {
    function ownerOf(uint256 tokenId) external view returns (address);
    function cardOf(uint256 tokenId) external view returns (string memory);
    function transferFrom(address from, address to, uint256 tokenId) external;
    function burn(uint256 tokenId) external;
}

/// @title LiteForge Duel Arena NFT v2 (local candidate — NOT deployed)
/// @notice One parameterized ERC-721 for a configured set of LiteForge
///         cards. It can be deployed once for all 16 NFT cards, or once
///         per legacy series with that series' card subset.
///
/// Security model:
/// - `owner` is intended to be a multisig (for example a Safe), never the
///   deployer EOA by assumption. Ownership moves only by propose+accept.
/// - Owner powers are deliberately narrow: rotate/revoke the voucher
///   signer, change baseURI until metadata is frozen, and propose a new
///   owner. There is no drain, pause, blacklist, rescue, sweep, forced
///   transfer, forced burn, cap increase, card addition, or legacy-list
///   change after deployment.
/// - `signer` is a separate hot voucher key. Rotating or revoking it
///   increments `signerEpoch`, invalidating every outstanding voucher.
/// - Per-card supply is split at deployment into a voucher-mint cap and a
///   separate migration reserve. Voucher mints cannot consume the
///   migration reserve, and migration cannot exceed its reserve. Burned
///   tokens do not reopen either cap: caps count tokens ever minted.
/// - Vouchers are EIP-712 typed data binding this contract, chain,
///   recipient, cardId, nonce, expiry, and signer epoch. A nonce is
///   global to this contract and can be used once. Only the recipient
///   can submit their voucher, and expiry is at most 7 days (+1 hour
///   clock-skew grace) in the future.
/// - Migration is voluntary and atomic: the player approves this
///   contract for one exact legacy token, calls `migrate`, the legacy
///   token is transferred here and then burned (or sent to the dead
///   address for the v1 contract, which has no burn function), and the
///   same cardId is minted here. A legacy token can migrate once.
/// - Burn is only by the token's own owner. Approved addresses,
///   operators, the contract owner/multisig, and the signer cannot burn
///   a player's token.
contract LiteForgeNFTv2 {
    string public name;
    string public symbol;
    string public baseURI;
    bool public metadataFrozen;

    address public owner;
    address public pendingOwner;
    address public signer;
    uint256 public signerEpoch;

    uint256 public totalMinted;
    uint256 public burnedCount;

    address public constant DEAD_ADDRESS =
        0x000000000000000000000000000000000000dEaD;
    uint256 public constant MAX_VOUCHER_TTL = 7 days + 1 hours;

    uint8 public constant LEGACY_SEND_TO_DEAD = 0;
    uint8 public constant LEGACY_BURN = 1;

    struct CardConfig {
        bool exists;
        uint256 voucherCap;
        uint256 migrationCap;
        uint256 voucherMinted;
        uint256 migrationMinted;
        uint256 burned;
    }

    struct LegacyConfig {
        bool exists;
        uint8 mode;
    }

    string[] private _cardIds;
    mapping(bytes32 => CardConfig) private _cards;
    mapping(address => LegacyConfig) private _legacyContracts;

    mapping(address => uint256) private _balances;
    mapping(uint256 => address) private _owners;
    mapping(uint256 => address) private _tokenApprovals;
    mapping(address => mapping(address => bool)) private _operatorApprovals;
    mapping(uint256 => string) private _tokenCard;
    mapping(uint256 => bool) public usedNonces;
    mapping(address => mapping(uint256 => bool)) public migratedLegacyTokens;

    uint256 private _migrationLock;

    bytes32 private immutable _domainNameHash;
    bytes32 private immutable _domainVersionHash;
    bytes32 private constant _DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");
    bytes32 private constant _VOUCHER_TYPEHASH =
        keccak256("MintVoucher(address to,string cardId,uint256 nonce,uint256 expiry,uint256 signerEpoch)");

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner_, address indexed approved, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner_, address indexed operator, bool approved);
    event Minted(address indexed to, uint256 indexed tokenId, string cardId, uint256 nonce);
    event Migrated(
        address indexed player,
        address indexed legacyContract,
        uint256 indexed legacyTokenId,
        uint256 newTokenId,
        string cardId
    );
    event Burned(address indexed owner_, uint256 indexed tokenId, string cardId);
    event CardConfigured(string cardId, uint256 voucherCap, uint256 migrationCap);
    event LegacyConfigured(address indexed legacyContract, uint8 mode);
    event OwnershipTransferStarted(address indexed currentOwner, address indexed pendingOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event SignerChanged(address indexed oldSigner, address indexed newSigner, uint256 signerEpoch);
    event SignerRevoked(address indexed oldSigner, uint256 signerEpoch);
    event BaseURIChanged(string newBaseURI);
    event MetadataFrozen(string finalBaseURI);

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    /// @param owner_ Multisig that owns admin powers from deployment.
    /// @param signer_ Separate hot voucher signer.
    /// @param cardIds_ Exact card IDs this deployment may mint/migrate.
    /// @param voucherCaps_ Lifetime voucher-mint cap per card.
    /// @param migrationCaps_ Lifetime migration reserve per card. Set from
    ///        the live legacy snapshot after legacy minting is frozen.
    /// @param legacyContracts_ Exact legacy contracts accepted for migration.
    /// @param legacyModes_ 0 = transfer legacy token to dead address
    ///        (v1), 1 = burn legacy token after this contract owns it.
    constructor(
        string memory name_,
        string memory symbol_,
        string memory baseURI_,
        address owner_,
        address signer_,
        string[] memory cardIds_,
        uint256[] memory voucherCaps_,
        uint256[] memory migrationCaps_,
        address[] memory legacyContracts_,
        uint8[] memory legacyModes_
    ) {
        require(bytes(name_).length != 0, "empty name");
        require(bytes(symbol_).length != 0, "empty symbol");
        require(bytes(baseURI_).length != 0, "empty baseURI");
        require(owner_ != address(0), "zero owner");
        require(signer_ != address(0), "zero signer");
        require(owner_ != signer_, "owner is signer");
        require(cardIds_.length != 0, "no cards");
        require(cardIds_.length == voucherCaps_.length, "voucher caps length");
        require(cardIds_.length == migrationCaps_.length, "migration caps length");
        require(legacyContracts_.length == legacyModes_.length, "legacy modes length");

        name = name_;
        symbol = symbol_;
        baseURI = baseURI_;
        owner = owner_;
        signer = signer_;
        signerEpoch = 1;
        _domainNameHash = keccak256(bytes(name_));
        _domainVersionHash = keccak256(bytes("1"));

        for (uint256 i = 0; i < cardIds_.length; i++) {
            string memory cardId = cardIds_[i];
            require(bytes(cardId).length != 0, "empty cardId");
            require(voucherCaps_[i] != 0, "zero voucher cap");
            require(
                voucherCaps_[i] <= type(uint256).max - migrationCaps_[i],
                "cap overflow"
            );
            bytes32 key = keccak256(bytes(cardId));
            require(!_cards[key].exists, "duplicate card");
            _cards[key] = CardConfig({
                exists: true,
                voucherCap: voucherCaps_[i],
                migrationCap: migrationCaps_[i],
                voucherMinted: 0,
                migrationMinted: 0,
                burned: 0
            });
            _cardIds.push(cardId);
            emit CardConfigured(cardId, voucherCaps_[i], migrationCaps_[i]);
        }

        for (uint256 i = 0; i < legacyContracts_.length; i++) {
            address legacy = legacyContracts_[i];
            require(legacy != address(0), "zero legacy");
            require(legacy != address(this), "legacy is self");
            require(legacyModes_[i] <= LEGACY_BURN, "bad legacy mode");
            require(!_legacyContracts[legacy].exists, "duplicate legacy");
            _legacyContracts[legacy] = LegacyConfig({
                exists: true,
                mode: legacyModes_[i]
            });
            emit LegacyConfigured(legacy, legacyModes_[i]);
        }

        emit OwnershipTransferred(address(0), owner_);
        emit SignerChanged(address(0), signer_, signerEpoch);
    }

    // ---- ownership (propose + accept; no renounce) ----

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "zero owner");
        require(newOwner != owner, "already owner");
        require(newOwner != signer, "owner is signer");
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    function acceptOwnership() external {
        require(msg.sender == pendingOwner, "not pending owner");
        require(msg.sender != signer, "owner is signer");
        address previousOwner = owner;
        owner = msg.sender;
        pendingOwner = address(0);
        emit OwnershipTransferred(previousOwner, msg.sender);
    }

    function cancelOwnershipTransfer() external onlyOwner {
        require(pendingOwner != address(0), "no pending owner");
        pendingOwner = address(0);
        emit OwnershipTransferStarted(owner, address(0));
    }

    // ---- narrow owner admin ----

    /// @notice Rotate the voucher signer. Every outstanding voucher from
    ///         earlier epochs becomes invalid immediately.
    function setSigner(address signer_) external onlyOwner {
        require(signer_ != address(0), "zero signer");
        require(signer_ != owner, "owner is signer");
        require(signer_ != signer, "already signer");
        address oldSigner = signer;
        signer = signer_;
        signerEpoch += 1;
        emit SignerChanged(oldSigner, signer_, signerEpoch);
    }

    /// @notice Emergency stop for new voucher mints only. Transfers,
    ///         burns, and migration of existing assets keep working.
    function revokeSigner() external onlyOwner {
        require(signer != address(0), "signer already revoked");
        address oldSigner = signer;
        signer = address(0);
        signerEpoch += 1;
        emit SignerRevoked(oldSigner, signerEpoch);
    }

    function setBaseURI(string calldata baseURI_) external onlyOwner {
        require(!metadataFrozen, "metadata frozen");
        require(bytes(baseURI_).length != 0, "empty baseURI");
        baseURI = baseURI_;
        emit BaseURIChanged(baseURI_);
    }

    /// @notice Irreversibly freeze metadata location.
    function freezeMetadata() external onlyOwner {
        require(!metadataFrozen, "metadata frozen");
        metadataFrozen = true;
        emit MetadataFrozen(baseURI);
    }

    // ---- configuration / supply views ----

    function cardCount() external view returns (uint256) {
        return _cardIds.length;
    }

    function cardIdAt(uint256 index) external view returns (string memory) {
        require(index < _cardIds.length, "card index out of range");
        return _cardIds[index];
    }

    /// @notice Compatibility with the legacy contracts' validCards view.
    function validCards(bytes32 cardKey) external view returns (bool) {
        return _cards[cardKey].exists;
    }

    function isValidCard(string calldata cardId) external view returns (bool) {
        return _cards[keccak256(bytes(cardId))].exists;
    }

    function cardConfig(string calldata cardId)
        external
        view
        returns (
            bool exists,
            uint256 voucherCap,
            uint256 migrationCap,
            uint256 voucherMinted,
            uint256 migrationMinted,
            uint256 burned,
            uint256 liveSupply
        )
    {
        CardConfig storage card = _cards[keccak256(bytes(cardId))];
        exists = card.exists;
        voucherCap = card.voucherCap;
        migrationCap = card.migrationCap;
        voucherMinted = card.voucherMinted;
        migrationMinted = card.migrationMinted;
        burned = card.burned;
        liveSupply = card.voucherMinted + card.migrationMinted - card.burned;
    }

    function cardCap(string calldata cardId) external view returns (uint256) {
        CardConfig storage card = _cards[keccak256(bytes(cardId))];
        require(card.exists, "unknown card");
        return card.voucherCap + card.migrationCap;
    }

    function mintedByCard(string calldata cardId) external view returns (uint256) {
        CardConfig storage card = _cards[keccak256(bytes(cardId))];
        require(card.exists, "unknown card");
        return card.voucherMinted + card.migrationMinted;
    }

    function liveSupplyByCard(string calldata cardId) external view returns (uint256) {
        CardConfig storage card = _cards[keccak256(bytes(cardId))];
        require(card.exists, "unknown card");
        return card.voucherMinted + card.migrationMinted - card.burned;
    }

    function legacyConfig(address legacyContract)
        external
        view
        returns (bool exists, uint8 mode)
    {
        LegacyConfig storage legacy = _legacyContracts[legacyContract];
        return (legacy.exists, legacy.mode);
    }

    function totalSupply() external view returns (uint256) {
        return totalMinted - burnedCount;
    }

    // ---- EIP-712 voucher mint ----

    function domainSeparator() public view returns (bytes32) {
        return keccak256(
            abi.encode(
                _DOMAIN_TYPEHASH,
                _domainNameHash,
                _domainVersionHash,
                block.chainid,
                address(this)
            )
        );
    }

    /// @notice EIP-712 digest the server signer signs for a mint voucher.
    function voucherDigest(
        address to,
        string memory cardId,
        uint256 nonce,
        uint256 expiry
    ) public view returns (bytes32) {
        bytes32 structHash = keccak256(
            abi.encode(
                _VOUCHER_TYPEHASH,
                to,
                keccak256(bytes(cardId)),
                nonce,
                expiry,
                signerEpoch
            )
        );
        return keccak256(abi.encodePacked("\x19\x01", domainSeparator(), structHash));
    }

    function mintWithVoucher(
        address to,
        string calldata cardId,
        uint256 nonce,
        uint256 expiry,
        bytes calldata signature
    ) external returns (uint256 tokenId) {
        require(signer != address(0), "signer revoked");
        require(to != address(0), "zero to");
        require(msg.sender == to, "recipient must mint");
        require(block.timestamp <= expiry, "voucher expired");
        require(expiry <= block.timestamp + MAX_VOUCHER_TTL, "voucher ttl too long");
        require(!usedNonces[nonce], "nonce used");

        bytes32 key = keccak256(bytes(cardId));
        CardConfig storage card = _cards[key];
        require(card.exists, "unknown card");
        require(card.voucherMinted < card.voucherCap, "voucher cap reached");
        require(
            _recover(voucherDigest(to, cardId, nonce, expiry), signature) == signer,
            "bad voucher signer"
        );

        usedNonces[nonce] = true;
        card.voucherMinted += 1;
        tokenId = _mint(to, cardId);
        emit Minted(to, tokenId, cardId, nonce);
    }

    function _recover(bytes32 digest, bytes calldata signature)
        internal
        pure
        returns (address)
    {
        require(signature.length == 65, "bad signature length");
        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly {
            r := calldataload(signature.offset)
            s := calldataload(add(signature.offset, 32))
            v := byte(0, calldataload(add(signature.offset, 64)))
        }
        require(v == 27 || v == 28, "bad v");
        require(
            uint256(s) <=
                0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0,
            "bad s"
        );
        address recovered = ecrecover(digest, v, r, s);
        require(recovered != address(0), "bad voucher signer");
        return recovered;
    }

    // ---- voluntary 1:1 legacy migration ----

    /// @notice Migrate one legacy NFT owned by the caller.
    /// @dev Caller must first approve this contract for the exact legacy
    ///      token (legacy.approve(address(this), legacyTokenId)). The
    ///      legacy token is destroyed/dead-addressed in the same
    ///      transaction before the replacement is minted. If any step
    ///      fails, the whole transaction reverts and the player keeps
    ///      the legacy token.
    function migrate(address legacyContract, uint256 legacyTokenId)
        external
        returns (uint256 tokenId)
    {
        require(_migrationLock == 0, "migration reentrancy");
        _migrationLock = 1;

        LegacyConfig storage legacy = _legacyContracts[legacyContract];
        require(legacy.exists, "legacy not allowed");
        require(
            !migratedLegacyTokens[legacyContract][legacyTokenId],
            "already migrated"
        );

        ILiteForgeLegacyNFT legacyNft = ILiteForgeLegacyNFT(legacyContract);
        require(legacyNft.ownerOf(legacyTokenId) == msg.sender, "not legacy owner");
        string memory cardId = legacyNft.cardOf(legacyTokenId);
        bytes32 key = keccak256(bytes(cardId));
        CardConfig storage card = _cards[key];
        require(card.exists, "card not configured");
        require(card.migrationMinted < card.migrationCap, "migration cap reached");

        // Effects before external calls. A revert below rolls these back.
        migratedLegacyTokens[legacyContract][legacyTokenId] = true;
        card.migrationMinted += 1;

        legacyNft.transferFrom(msg.sender, address(this), legacyTokenId);
        require(
            legacyNft.ownerOf(legacyTokenId) == address(this),
            "legacy transfer failed"
        );

        if (legacy.mode == LEGACY_BURN) {
            legacyNft.burn(legacyTokenId);
            // A burned legacy token must no longer have an owner.
            try legacyNft.ownerOf(legacyTokenId) returns (address remainingOwner) {
                require(remainingOwner == address(0), "legacy burn failed");
            } catch {
                // Expected for the real legacy contracts.
            }
        } else {
            legacyNft.transferFrom(address(this), DEAD_ADDRESS, legacyTokenId);
            require(
                legacyNft.ownerOf(legacyTokenId) == DEAD_ADDRESS,
                "legacy dead transfer failed"
            );
        }

        tokenId = _mint(msg.sender, cardId);
        emit Migrated(msg.sender, legacyContract, legacyTokenId, tokenId, cardId);
        _migrationLock = 0;
    }

    function _mint(address to, string memory cardId) internal returns (uint256 tokenId) {
        totalMinted += 1;
        tokenId = totalMinted;
        _owners[tokenId] = to;
        _balances[to] += 1;
        _tokenCard[tokenId] = cardId;
        emit Transfer(address(0), to, tokenId);
    }

    // ---- burn: token owner only ----

    function burn(uint256 tokenId) external {
        address tokenOwner = ownerOf(tokenId);
        require(msg.sender == tokenOwner, "only token owner can burn");
        string memory cardId = _tokenCard[tokenId];
        delete _tokenApprovals[tokenId];
        delete _owners[tokenId];
        delete _tokenCard[tokenId];
        _balances[tokenOwner] -= 1;
        burnedCount += 1;
        _cards[keccak256(bytes(cardId))].burned += 1;
        emit Transfer(tokenOwner, address(0), tokenId);
        emit Burned(tokenOwner, tokenId, cardId);
    }

    // ---- ERC-721 views ----

    function balanceOf(address owner_) external view returns (uint256) {
        require(owner_ != address(0), "zero owner");
        return _balances[owner_];
    }

    function ownerOf(uint256 tokenId) public view returns (address) {
        address tokenOwner = _owners[tokenId];
        require(tokenOwner != address(0), "nonexistent token");
        return tokenOwner;
    }

    function cardOf(uint256 tokenId) external view returns (string memory) {
        require(_owners[tokenId] != address(0), "nonexistent token");
        return _tokenCard[tokenId];
    }

    function tokenURI(uint256 tokenId) external view returns (string memory) {
        require(_owners[tokenId] != address(0), "nonexistent token");
        return string(abi.encodePacked(baseURI, _tokenCard[tokenId], ".json"));
    }

    function getApproved(uint256 tokenId) external view returns (address) {
        require(_owners[tokenId] != address(0), "nonexistent token");
        return _tokenApprovals[tokenId];
    }

    function isApprovedForAll(address owner_, address operator)
        external
        view
        returns (bool)
    {
        return _operatorApprovals[owner_][operator];
    }

    function supportsInterface(bytes4 interfaceId) external pure returns (bool) {
        return interfaceId == 0x01ffc9a7 // ERC165
            || interfaceId == 0x80ac58cd // ERC721
            || interfaceId == 0x5b5e139f; // ERC721Metadata
    }

    // ---- ERC-721 approvals / transfers ----

    function approve(address to, uint256 tokenId) external {
        address tokenOwner = ownerOf(tokenId);
        require(to != tokenOwner, "approve to owner");
        require(
            msg.sender == tokenOwner || _operatorApprovals[tokenOwner][msg.sender],
            "not authorized"
        );
        _tokenApprovals[tokenId] = to;
        emit Approval(tokenOwner, to, tokenId);
    }

    function setApprovalForAll(address operator, bool approved) external {
        require(operator != address(0), "zero operator");
        require(operator != msg.sender, "approve self");
        _operatorApprovals[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }

    function transferFrom(address from, address to, uint256 tokenId) public {
        require(ownerOf(tokenId) == from, "not owner");
        require(_isAuthorized(from, tokenId), "not authorized");
        require(to != address(0), "zero to");
        delete _tokenApprovals[tokenId];
        _balances[from] -= 1;
        _balances[to] += 1;
        _owners[tokenId] = to;
        emit Transfer(from, to, tokenId);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId) external {
        safeTransferFrom(from, to, tokenId, "");
    }

    function safeTransferFrom(
        address from,
        address to,
        uint256 tokenId,
        bytes memory data
    ) public {
        transferFrom(from, to, tokenId);
        if (to.code.length > 0) {
            (bool ok, bytes memory ret) = to.call(
                abi.encodeWithSignature(
                    "onERC721Received(address,address,uint256,bytes)",
                    msg.sender,
                    from,
                    tokenId,
                    data
                )
            );
            require(
                ok && ret.length == 32 &&
                    abi.decode(ret, (bytes4)) == 0x150b7a02,
                "unsafe recipient"
            );
        }
    }

    function _isAuthorized(address from, uint256 tokenId) internal view returns (bool) {
        return msg.sender == from
            || _tokenApprovals[tokenId] == msg.sender
            || _operatorApprovals[from][msg.sender];
    }
}
