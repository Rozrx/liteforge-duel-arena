#!/usr/bin/env bash
# LiteForge Duel Arena — backup D1 harian otomatis, terenkripsi.
# Ekspor via konektor custom.cloudflare (token di Secure Vault, tidak pernah
# tampil di sini), enkripsi GPG AES256, checksum sha256 file terenkripsi,
# salinan kedua di luar repo, retensi 14 file terbaru per lokasi.
# Plaintext hanya sesaat di folder privat chmod 700 lalu dihapus sesudah
# dekripsi verifikasi cocok. Gagal ekspor/enkripsi = tidak ada retensi.
set -euo pipefail
export TZ=Asia/Jakarta
HELPER="$HOME/workspace/custom-connectors/custom.cloudflare/bin/d1_backup.py"
DIR1="$HOME/workspace/backups-private/liteforge-copy2"
DIR2="$HOME/workspace/backups-private/liteforge"
PASSFILE="$DIR2/.backup-passphrase"
KEEP=14
mkdir -p "$DIR1" "$DIR2"
chmod 700 "$HOME/workspace/backups-private" "$DIR1" "$DIR2"
test -s "$PASSFILE"
chmod 600 "$PASSFILE"
STAMP="$(date +%Y-%m-%d-%H%M)"
NAME="liteforge-d1-backup-${STAMP}.sql.gpg"
PLAIN="$(mktemp "$DIR2/.plain-XXXXXX.sql")"
ENC1="$DIR1/$NAME"
ENC2="$DIR2/$NAME"
cleanup() { rm -f "$PLAIN"; }
trap cleanup EXIT
chmod 600 "$PLAIN"

python3 "$HELPER" verify >/dev/null
python3 "$HELPER" export --out "$PLAIN"
test -s "$PLAIN"
grep -q "CREATE TABLE" "$PLAIN"
chmod 600 "$PLAIN"
PLAIN_SHA="$(sha256sum "$PLAIN" | awk '{print $1}')"
gpg --batch --yes --pinentry-mode loopback --passphrase-file "$PASSFILE" \
  --symmetric --cipher-algo AES256 --s2k-mode 3 --s2k-count 65011712 \
  --output "$ENC1" "$PLAIN"
chmod 600 "$ENC1"
# Bukti dekripsi: hash plaintext hasil dekripsi harus sama persis.
DECRYPT_SHA="$(gpg --batch --yes --pinentry-mode loopback \
  --passphrase-file "$PASSFILE" --decrypt "$ENC1" 2>/dev/null | sha256sum | awk '{print $1}')"
[ "$PLAIN_SHA" = "$DECRYPT_SHA" ] || { echo "DECRYPT CHECKSUM MISMATCH"; exit 1; }
SHA="$(sha256sum "$ENC1" | awk '{print $1}')"
printf '%s  %s\n' "$SHA" "$NAME" > "$ENC1.sha256"
chmod 600 "$ENC1.sha256"
cp -p "$ENC1" "$ENC2"
cp -p "$ENC1.sha256" "$ENC2.sha256"
SHA2="$(sha256sum "$ENC2" | awk '{print $1}')"
[ "$SHA" = "$SHA2" ] || { echo "CHECKSUM MISMATCH salinan kedua"; exit 1; }
rm -f "$PLAIN"
trap - EXIT

# Retensi: hanya sesudah backup baru terverifikasi; simpan KEEP terbaru.
for d in "$DIR1" "$DIR2"; do
  ls -1t "$d"/liteforge-d1-backup-*.sql.gpg 2>/dev/null | tail -n +$((KEEP+1)) | while read -r old; do
    rm -f "$old" "$old.sha256"
    echo "retensi hapus: $old"
  done
done
SIZE="$(stat -c%s "$ENC1")"
echo "BACKUP_OK file=$NAME size_bytes=$SIZE sha256=$SHA copies=2 keep=$KEEP encrypted=gpg-aes256"
