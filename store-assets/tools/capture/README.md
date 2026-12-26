# Chụp ảnh App Store từ Preview

Mở project trong Cocos Creator (Preview ở `http://localhost:7456`), rồi chạy trong một thư mục tạm, ngoài project:

```
mkdir -p /tmp/xg-shot && cp store-assets/tools/capture/*.js /tmp/xg-shot/ && cd /tmp/xg-shot
npm init -y && npm i puppeteer-core sharp      # cần Node 18+ và Google Chrome
node capture.js 10,15 vi 10 900 vi             # game, ngôn ngữ, số khung, cách nhau (ms), tiền tố tên file
```

- Ra ảnh PNG 1320×2868 (`vi10-01.png`…) và một bảng xem trước (`vi10.jpg`). Chọn khung đẹp, chép vào `store-assets/screenshots/ios-6.9/<vi|en>/`.
- `games.js`: địa chỉ thử, vị trí nút Chơi và cách tự chơi của từng game (`00` = con phố). Khóa là mã game (`game-XX`); vị trí trên con phố tự đọc từ `GameCatalog.ts`. Đổi màn bắt đầu của game thì sửa tọa độ ở đây (tính theo màn 440×956).
- Bỏ các khung có chữ "Chế độ dev". Đừng lưu code trong lúc chụp: Preview tự tải lại.
