# store-assets — ảnh để đưa lên App Store / Google Play

```
store-assets/
├── icons/
│   ├── ios/AppStore-1024.png     ← upload lên App Store Connect (1024×1024, không trong suốt)
│   ├── ios/Icon-<px>.png         ← các cỡ icon iPhone (giống AppIcon.appiconset trong app)
│   └── android/PlayStore-512.png ← icon trang Google Play (512×512)
├── screenshots/
│   ├── raw/      ← bỏ ảnh chụp màn hình gốc từ iPhone vào đây
│   ├── ios-6.9/  ← ảnh 1320×2868 để upload ô 6.9" (bắt buộc)
│   ├── ios-6.3/{vi,en}/  ← ảnh 1206×2622 cho ô 6.3" (thu nhỏ từ bộ 6.9", 2026-12-29)
│   └── ios-6.5/  ← ảnh 1242×2688 cho ô 6.5" (dự phòng, không bắt buộc khi đã có 6.9")
├── header/   ← ảnh 5244×2950 cho ô Header and Search Results (2026-12-29)
└── tools/
    ├── make_icons.py       ← xuất lại icon từ art-src/core/app_icon_1024.png
    └── fit_screenshots.py  ← đổi ảnh trong raw/ sang đúng cỡ App Store
```

## Icon
Nguồn: `art-src/core/app_icon.py` (cổng xóm "Ngày hội", chốt 2026-11-24).
Đổi icon thì chạy lần lượt:
```
python3 art-src/core/app_icon.py
python3 store-assets/tools/make_icons.py
```

## Ảnh chụp màn hình (App Store)
- 1–10 ảnh mỗi ngôn ngữ, PNG/JPG, **không có nền trong suốt**, dọc.
- Ô **6.9"** nhận 1320×2868 hoặc 1290×2796. App Store tự thu nhỏ cho máy nhỏ hơn.
- Ô **6.3"** nhận 1206×2622 hoặc 1179×2556.
- `11-street-gate` và `12-settings` là ảnh thêm: mỗi ô chỉ nhận tối đa 10 ảnh, muốn dùng thì bỏ bớt ảnh khác.
- App chỉ chạy trên iPhone (2026-12-26) nên không cần ảnh iPad.

**Chụp tự động từ Preview** (đang dùng, 2026-12-26): ảnh nằm sẵn trong `screenshots/ios-6.9/vi/` và `screenshots/ios-6.9/en/`, đánh số theo thứ tự hiện trên store. Muốn chụp lại: mở project trong Cocos rồi xem `tools/capture/README.md`.

Cách làm bằng tay (chụp trên iPhone):
1. Trên iPhone, mở từng game, chụp màn hình (nút nguồn + tăng âm lượng) lúc đang chơi đẹp mắt.
   Gợi ý thứ tự: con phố XómGem → Chim Đập Tường → Soi Màu → Bóng Đổi Màu → … → Rượt Đuổi.
2. Chép ảnh vào `screenshots/raw/`, đặt tên theo thứ tự hiện trên store: `01-con-pho.png`, `02-bird-jump.png`…
3. Chạy `python3 store-assets/tools/fit_screenshots.py` → ảnh đúng cỡ nằm trong `ios-6.9/` và `ios-6.5/`.

Lưu ý: tắt chế độ nhà phát triển và quảng cáo thử trước khi chụp (Apple từ chối ảnh có chữ "QUẢNG CÁO THỬ" hay công cụ debug).
