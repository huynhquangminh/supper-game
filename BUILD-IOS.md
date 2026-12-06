# BUILD-IOS — Build XómGem lên iPhone và gửi người khác thử qua TestFlight

> Viết 2026-11-24. Máy: MacBook Air M2, **macOS 14.5**, Cocos Creator **3.8.8**, đã có tài khoản Apple Developer (trả phí).
> Trước mỗi lần build, xem thêm `RELEASE-CHECKLIST.md`.

## 0. Việc phải làm trước (một lần)

### 0.1 Nâng macOS — bắt buộc
Từ 28/04/2026 Apple chỉ nhận bản build bằng **Xcode 26** trở lên (iOS 26 SDK). Xcode 26 cần **macOS Sequoia 15.6 trở lên**; máy đang ở 14.5 nên **không cài được Xcode 26**.

- Nâng lên **macOS Sequoia 15.6+** (an toàn nhất với Cocos 3.8.8) hoặc macOS Tahoe 26. Xcode 26.3 chạy được trên cả hai.
- Nên sao lưu (Time Machine) trước khi nâng. Ổ trống hiện ~60GB: đủ cho macOS + Xcode (~40GB khi đã cài iOS platform), nhưng sẽ hơi chật.

### 0.2 Cài đúng **Xcode 26.3** — KHÔNG lấy bản mới nhất trên App Store
Xcode 26.5 trở lên đang **lỗi biên dịch engine Cocos 3.8.8** (file `enoki/half.h`: "cannot be specialized"); Xcode 26.3 build được.

1. Vào https://developer.apple.com/download/all, đăng nhập, tìm **Xcode 26.3**, tải file `.xip`.
2. Mở file `.xip` để giải nén → kéo `Xcode.app` vào `/Applications`.
3. Mở Xcode một lần, đồng ý điều khoản, chọn cài **iOS** platform.
4. Terminal: `sudo xcode-select -s /Applications/Xcode.app` (để Cocos tìm đúng Xcode).
5. Xcode → Settings → **Accounts** → `+` → thêm Apple ID của tài khoản Developer.

### 0.3 Chuẩn bị iPhone
- Cắm cáp vào Mac → bấm **Tin cậy** trên iPhone.
- iPhone: Cài đặt → Quyền riêng tư & Bảo mật → **Chế độ nhà phát triển** → bật (máy khởi động lại). Chỉ mục này mới xuất hiện sau khi iPhone đã kết nối với Xcode ít nhất một lần.

### 0.4 Chọn Bundle ID (hỏi xong mới build)
Ví dụ `com.minhhuynh.xomgem`. **Sau khi đã tạo app trên App Store Connect thì không đổi được**, nên dùng tên trung tính, không phụ thuộc tên app (tên app vẫn đổi thoải mái sau này).

## 1. Build từ Cocos Creator ra project Xcode

1. Mở project `app` trong Cocos Creator 3.8.8 → menu **Project → Build** (⇧⌘B) → **New Build Task**.
2. Thiết lập chung:
   - Platform: **iOS**
   - Start Scene: `db://assets/core/Map.scene` (đánh dấu cả trong danh sách scene)
   - Debug: **tắt** cho bản gửi TestFlight; bật cũng được khi chỉ chạy thử trên máy mình.
3. Mục iOS:
   - **Bundle Identifier**: giá trị ở bước 0.4
   - **Orientation**: chỉ **Portrait** (Core dọc, hiện cả 10 game đều dọc)
   - **Target iOS Version**: 15.0 (Xcode 26 hỗ trợ từ iOS 15)
   - **Developer Team**: chọn team của bạn
   - Render Backend: **Metal**
4. Bấm **Build**. Xong thì bấm **Open** (hoặc mở `app/build/ios/proj/*.xcodeproj` bằng Xcode).

Lần build đầu Cocos tạo thư mục `app/native/engine/ios/` (Info.plist, icon...). Chỗ này **sửa được và giữ lại qua các lần build** — sửa cấu hình iOS ở đây, đừng sửa trong `build/`.

### 1.1 Sửa một lần trong `app/native/engine/ios/`
- **Info.plist**: thêm `ITSAppUsesNonExemptEncryption` = `NO` (app chỉ dùng HTTPS thường). Như vậy mỗi lần upload, App Store Connect không hỏi câu xuất khẩu mã hóa nữa.
- **Icon app**: Apple từ chối bản upload không có icon 1024×1024 (PNG, không trong suốt). Nhờ Claude xuất icon từ logo **cổng xóm** của XómGem rồi đặt vào `Images.xcassets/AppIcon.appiconset`.
- **Tên dưới icon trên iPhone**: Info.plist → `CFBundleDisplayName` = `XómGem`.

## 2. Chạy thử trên iPhone của bạn (không cần TestFlight)

1. Trong Xcode: chọn target app → tab **Signing & Capabilities** → bật *Automatically manage signing* → chọn **Team**.
2. Thanh trên cùng: chọn iPhone của bạn làm đích → bấm **▶ Run** (⌘R).
3. Lần đầu có thể mất 5–10 phút (biên dịch engine). App tự mở trên iPhone.
4. Kiểm tra: Cài đặt → **Chế độ nhà phát triển** → bật → vào game chơi thử, không thua được. Game 8 Lăn Bi: nghiêng máy (bản native không cần HTTPS như lúc thử trên web).

## 3. Gửi người khác thử qua TestFlight

### 3.1 Tạo app trên App Store Connect (một lần)
https://appstoreconnect.apple.com → **Apps** → `+` → **New App**:
- Platform: iOS · Name: tên hiển thị trên store, **phải chưa ai dùng** (thử "XómGem"; đổi được sau) · Primary language: Vietnamese · Bundle ID: chọn đúng ID ở bước 0.4 (nếu chưa có trong danh sách, vào developer.apple.com → Identifiers đăng ký, hoặc Run từ Xcode một lần để Xcode tự đăng ký) · SKU: tự đặt, ví dụ `xomgem-001`.

### 3.2 Upload bản build
1. Tăng số build (xem `RELEASE-CHECKLIST.md`): Xcode → target → General → **Version** (vd 0.1.0) và **Build** (1, 2, 3...); mỗi lần upload phải là số build mới. Cập nhật cả `APP_VERSION` / `APP_BUILD` trong `AppConfig.ts` cho khớp.
2. Đích build: **Any iOS Device (arm64)**.
3. **Product → Archive**. Xong thì cửa sổ Organizer mở ra.
4. **Distribute App** → **App Store Connect** (hoặc "TestFlight & App Store") → **Upload** → để mặc định → Upload.
5. Chờ Apple xử lý (thường 10–30 phút; có email báo). Bản build hiện trong tab **TestFlight** của app.

### 3.3 Người thử nội bộ (nhanh, không cần Apple duyệt)
Dành cho tối đa **100 người** là thành viên tài khoản App Store Connect của bạn.
1. App Store Connect → **Users and Access** → `+` → mời người đó (vai trò *Developer* hoặc *Marketing* là đủ). Họ nhận email và chấp nhận lời mời.
2. Tab **TestFlight** → Internal Testing → tạo nhóm → thêm người thử → thêm bản build.
3. Người thử cài app **TestFlight** từ App Store, mở email mời → cài XómGem.

### 3.4 Người thử bên ngoài (bạn bè, người lạ)
Tối đa **10.000 người**, mời bằng email hoặc **link công khai**. Bản build đầu tiên của mỗi phiên bản phải qua **Beta App Review** (thường dưới 1–2 ngày).
1. Tab TestFlight → **Test Information**: mô tả bản thử, email nhận góp ý, thông tin liên hệ (bắt buộc cho người thử bên ngoài).
2. External Testing → tạo nhóm → thêm bản build → **Submit for Review**.
3. Duyệt xong: thêm email người thử, hoặc **Create Public Link** để gửi link cho ai cũng cài được.
4. Mỗi bản build dùng được **90 ngày**; sau đó phải upload bản mới.

Lưu ý: bản thử hiện **vẫn có công tắc "Chế độ nhà phát triển"** trong Cài đặt, người thử bên ngoài cũng bật được. Nếu muốn người lạ chơi đúng luật, báo Claude để có bản build riêng tắt công tắc này.

## 4. Lỗi hay gặp
| Lỗi | Cách xử lý |
|---|---|
| `enoki/half.h ... cannot be specialized` | Đang dùng Xcode quá mới → chuyển sang Xcode 26.3 (`xcode-select`). |
| `SDK version issue ... must be built with the iOS 26 SDK` | Bản build bằng Xcode cũ hơn 26 → build lại bằng Xcode 26.3. |
| `Missing app icon` khi upload | Chưa có icon 1024×1024 (mục 1.1). |
| `Redundant Binary Upload` / số build trùng | Tăng số Build rồi Archive lại. |
| iPhone báo "Untrusted Developer" | Chỉ xảy ra khi ký bằng tài khoản miễn phí; với tài khoản trả phí thì kiểm tra lại Team trong Signing. |
| Không thấy "Chế độ nhà phát triển" trên iPhone | Cắm máy và mở Xcode một lần, mục này mới hiện. |
