#!/bin/bash
# HTTPS tạm cho Preview của Cocos Creator (để thử trên điện thoại thật).
# Vì sao: iPhone (và Chrome Android) chỉ cho đọc cảm biến nghiêng / gia tốc khi trang chạy HTTPS.
# Cách làm: Cloudflare Quick Tunnel (miễn phí, không cần tài khoản) tạo một địa chỉ
#   https://<chữ-ngẫu-nhiên>.trycloudflare.com  →  http://localhost:<cổng Preview>
# Lần đầu chạy, script tự tải cloudflared bản Apple Silicon (arm64) vào tools/bin/ (không cài vào hệ thống).
#
# Dùng:
#   1. Mở project trong Cocos Creator, bấm Preview (trình duyệt) để Preview chạy.
#   2. Terminal:  bash tools/https-preview.sh          (cổng mặc định 7456)
#               hoặc bash tools/https-preview.sh 7457   (nếu Preview dùng cổng khác)
#   3. Tìm dòng có https://....trycloudflare.com, mở địa chỉ đó trên điện thoại
#      (có thể thêm lệnh thử, vd  https://....trycloudflare.com/?play=8).
#   4. Xong thì bấm Ctrl+C để tắt. Mỗi lần chạy lại sẽ ra địa chỉ mới.
# Lưu ý: ai có địa chỉ này cũng mở được Preview trong lúc đường hầm đang chạy → tắt khi không dùng.

set -e
PORT="${1:-7456}"
DIR="$(cd "$(dirname "$0")" && pwd)"
BIN="$DIR/bin/cloudflared"
URL="https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-darwin-arm64.tgz"

if [ ! -x "$BIN" ]; then
  echo "Đang tải cloudflared (bản Apple Silicon arm64)..."
  mkdir -p "$DIR/bin"
  /usr/bin/curl -fL --progress-bar -o "$DIR/bin/cloudflared.tgz" "$URL"
  /usr/bin/tar -xzf "$DIR/bin/cloudflared.tgz" -C "$DIR/bin"
  /bin/rm -f "$DIR/bin/cloudflared.tgz"
  /bin/chmod +x "$BIN"
  /usr/bin/xattr -d com.apple.quarantine "$BIN" 2>/dev/null || true
  echo "Đã tải: $("$BIN" --version)"
fi

if ! /usr/bin/curl -s -o /dev/null --max-time 3 "http://localhost:$PORT"; then
  echo "⚠️  Chưa thấy Preview ở http://localhost:$PORT"
  echo "   Mở Cocos Creator và bấm Preview trước, hoặc truyền đúng cổng: bash tools/https-preview.sh <cổng>"
  exit 1
fi

echo ""
echo "▶ Đang mở đường hầm HTTPS tới http://localhost:$PORT ..."
echo "  Chờ vài giây, tìm dòng  https://....trycloudflare.com  bên dưới rồi mở trên điện thoại."
echo "  Ctrl+C để tắt."
echo ""
exec "$BIN" tunnel --no-autoupdate --url "http://localhost:$PORT"
