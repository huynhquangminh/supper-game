# RELEASE-CHECKLIST — XómGem

> Claude đọc file này **mỗi lần người dùng nói "build app"** và nhắc các mục chưa xong.
> Mục ⛔ chỉ làm khi người dùng nói **"release app ra người dùng thật"** (lên App Store / mở TestFlight công khai).

## ⛔ Khi release ra người dùng thật (người dùng yêu cầu 2026-11-24)

1. **Tắt chế độ nhà phát triển**: `app/assets/core/scripts/config/AppConfig.ts` → `DEV_TOOLS_ENABLED = false`. ⛔ **Chưa**: đang `true` từ 2026-12-29 để thử.
   - Công tắc "Chế độ nhà phát triển" trong Cài đặt biến mất, `settings.devMode` luôn `false` (kể cả máy đã lưu là bật).
   - Không cần sửa từng game: game chỉ đọc `ctx.info.devMode`.
2. **Mốc mở khóa**: `UNLOCK_PHASE` đã là `'launch'`; chốt nốt các `minScore` còn tạm (người dùng quyết từng game).
3. **Quảng cáo thật**: `config/AdConfig.ts` → `REAL_UNITS` **đã điền 2026-12-06**, ⛔ **còn phải đặt `ADS_USE_TEST_IDS = false`** (đang `true` từ 2026-12-29 để thử); `GADApplicationIdentifier` trong `Info.plist` **đã là mã thật** (2026-12-06); liên kết app trong AdMob với trang App Store sau khi app lên store; SDK có trong `app/native/engine/ios/libs/`; mục "Quyền riêng tư quảng cáo" (UMP) trong Cài đặt đã có (2026-12-06), thông báo GDPR đã xuất bản trong AdMob; `PrivacyInfo.xcprivacy` của app **đã có** (2026-12-26, gộp cả SDK Google; nâng SDK thì gộp lại) — khi Archive xem lại báo cáo quyền riêng tư trong Xcode; app-ads.txt đã xác minh; khai nhãn quyền riêng tư (dữ liệu quảng cáo) trên App Store Connect; trang chính sách quyền riêng tư **đã có** (2026-12-26: `https://xom-game.minhhuynh.workers.dev/privacy/`, Cài đặt đã nối link) — điền Privacy Policy URL `…/privacy/`, Support URL `…/support/`, Marketing URL `https://xom-game.minhhuynh.workers.dev/` trên App Store Connect, rồi ~24 giờ sau xem AdMob đã xác minh app-ads.txt chưa; khi nộp duyệt, ghi trong App Review Notes: hộp ATT hiện ngay sau màn nhập tên ở lần mở đầu tiên (cần có mạng).
4. **Cấu hình build phát hành**: Bundle ID `com.minhhuynh.xomgem`, team trả phí, `debug: false` trong `tools/ios-build.json`; đặt cùng số phiên bản ở `AppConfig.ts` (`APP_VERSION`, `APP_BUILD`) và `Info.plist` (`CFBundleShortVersionString`, `CFBundleVersion`).
5. **Trang App Store**: chép từ `store-assets/STORE-LISTING.md`, ảnh trong `store-assets/screenshots/ios-6.9/{vi,en}/`. Độ tuổi 13+, không chọn Made for Kids.
6. Kiểm tra không còn lệnh thử nào lộ ra cho người chơi (các `?…` trên địa chỉ chỉ chạy trong trình duyệt, bản native tự bỏ qua).

## Mỗi lần build để thử (TestFlight / máy thật)

- [ ] Tăng số build: `APP_BUILD` trong `AppConfig.ts` **và** Build trong Xcode (mỗi lần upload TestFlight phải khác số cũ). Đổi `APP_VERSION` khi ra bản mới.
- [ ] Dùng **Xcode 26.3** (Xcode 26.5 trở lên đang lỗi biên dịch engine Cocos 3.8.8, file `enoki/half.h`).
- [ ] ⏰ **Từ tháng 4/2027** Apple chỉ nhận bản build bằng Xcode 27 / iOS 27 SDK (ITMS-90725): trước đó phải thử Cocos 3.8.8 (hoặc bản mới hơn) với Xcode 27.
- [ ] Bản upload kế tiếp phải là build **2** trở lên (build 1 đã gửi lên App Store Connect), sửa cả `AppConfig.ts` và `Info.plist`.
- [ ] Chế độ nhà phát triển: **đang bật** từ 2026-12-29 để thử; nhớ tắt trước khi nộp store.
- [ ] Quảng cáo: bản iPhone dùng AdMob với **mã thử của Google** (nhãn "Test Ad"), cần SDK trong `app/native/engine/ios/libs/` (thiếu thì build vẫn được nhưng không có QC). **Đừng bấm vào quảng cáo thật của chính mình** khi đã đổi sang mã thật (AdMob có thể khóa tài khoản).
- [ ] Mở thử game 8 (Lăn Bi) trên máy thật để kiểm tra cảm biến nghiêng.
- [ ] Xem câu trong hộp ATT: iPhone tiếng Việt hiện tiếng Việt, tiếng Anh hiện tiếng Anh (2026-12-26).
- [ ] Thử hỏi quyền quảng cáo (2026-12-12): xóa app → cài lại → **tắt mạng** → nhập tên: không hiện màn giải thích / hộp ATT, vào game không có QC → **bật mạng**, từ game về con phố (hoặc đưa app xuống nền rồi mở lại): hiện màn giải thích → hộp ATT. Nếu iPhone đã từng trả lời ATT: Cài đặt iPhone › Quyền riêng tư › Theo dõi để đặt lại.

## Lịch sử
- 2026-12-05: thêm mục quảng cáo (AdsService bước 1 dùng quảng cáo giả lập).
- 2026-11-24: tạo file; thêm `DEV_TOOLS_ENABLED` + công tắc "Chế độ nhà phát triển" (không thua ở mọi game).
