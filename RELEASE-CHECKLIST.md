# RELEASE-CHECKLIST — XómGem

> Claude đọc file này **mỗi lần người dùng nói "build app"** và nhắc các mục chưa xong.
> Mục ⛔ chỉ làm khi người dùng nói **"release app ra người dùng thật"** (lên App Store / mở TestFlight công khai).

## ⛔ Khi release ra người dùng thật (người dùng yêu cầu 2026-11-24)

1. **Tắt chế độ nhà phát triển**: `app/assets/core/scripts/config/AppConfig.ts` → `DEV_TOOLS_ENABLED = false`.
   - Công tắc "Chế độ nhà phát triển" trong Cài đặt biến mất, `settings.devMode` luôn `false` (kể cả máy đã lưu là bật).
   - Không cần sửa từng game: game chỉ đọc `ctx.info.devMode`.
2. **Mốc mở khóa thật**: `GameCatalog.ts` → `UNLOCK_PHASE` từ `'dev'` (mọi game mở ở 10 điểm) sang `'launch'`, và chốt `minScore` của từng game (người dùng quyết từng game).
3. **Quảng cáo thật**: `config/AdConfig.ts` → điền `REAL_UNITS` (3 mã đơn vị từ AdMob) và đặt `ADS_USE_TEST_IDS = false`; `app/native/engine/ios/Info.plist` → `GADApplicationIdentifier` = mã app AdMob thật (`ca-app-pub-…~…`); SDK có trong `app/native/engine/ios/libs/`; thêm mục "Tùy chọn quyền riêng tư" (UMP) cho người dùng châu Âu nếu AdMob yêu cầu; SDK là framework tĩnh nên **file khai báo quyền riêng tư (PrivacyInfo.xcprivacy) của Google không tự vào app** — kiểm tra báo cáo quyền riêng tư khi Archive, nếu thiếu thì gộp vào PrivacyInfo của app; app-ads.txt đã xác minh; khai nhãn quyền riêng tư (dữ liệu quảng cáo) trên App Store Connect; có trang chính sách quyền riêng tư.
4. Kiểm tra không còn lệnh thử nào lộ ra cho người chơi (các `?…` trên địa chỉ chỉ chạy trong trình duyệt, bản native tự bỏ qua).

## Mỗi lần build để thử (TestFlight / máy thật)

- [ ] Tăng số build: `APP_BUILD` trong `AppConfig.ts` **và** Build trong Xcode (mỗi lần upload TestFlight phải khác số cũ). Đổi `APP_VERSION` khi ra bản mới.
- [ ] Dùng **Xcode 26.3** (Xcode 26.5 trở lên đang lỗi biên dịch engine Cocos 3.8.8, file `enoki/half.h`).
- [ ] Chế độ nhà phát triển: hiện **vẫn bật** cho bản thử (`DEV_TOOLS_ENABLED = true`). Người thử TestFlight cũng thấy công tắc này.
- [ ] Quảng cáo: bản iPhone dùng AdMob với **mã thử của Google** (nhãn "Test Ad"), cần SDK trong `app/native/engine/ios/libs/` (thiếu thì build vẫn được nhưng không có QC). **Đừng bấm vào quảng cáo thật của chính mình** khi đã đổi sang mã thật (AdMob có thể khóa tài khoản).
- [ ] Mở thử game 8 (Lăn Bi) trên máy thật để kiểm tra cảm biến nghiêng.

## Lịch sử
- 2026-12-05: thêm mục quảng cáo (AdsService bước 1 dùng quảng cáo giả lập).
- 2026-11-24: tạo file; thêm `DEV_TOOLS_ENABLED` + công tắc "Chế độ nhà phát triển" (không thua ở mọi game).
