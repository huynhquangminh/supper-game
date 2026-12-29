# CLAUDE.md — XómGem

> File này chỉ ghi **những gì đang đúng** (viết lại 2026-12-12, sửa 2026-12-19). Lịch sử, phương án đã bỏ và ngày chốt từng chi tiết: `DECISIONS-LOG.md`.
> Chi tiết từng game: `app/assets/games/game-XX/GAME-DESIGN.md` (nếu thiếu chi tiết mới, tra mục của game đó trong phần lưu trữ của `DECISIONS-LOG.md`).
> Có quyết định mới thì ghi vào "Nhật ký" của `DECISIONS-LOG.md` rồi sửa file này cho khớp.

Tài liệu khác: `CORE-FLOWS.md` (kịch bản thao tác Core) · `CORE-SCREENS.md` (màn hình Core, ⚠️ một phần đã cũ) · `GAMEHOST.md` · `GAME-DESIGN-TEMPLATE.md` · `BUILD-IOS.md` · `SETUP.md` · `RELEASE-CHECKLIST.md` · `store-assets/README.md` · `store-assets/STORE-LISTING.md` (nội dung trang App Store). `SupperGame-tong-quan.md` là ý tưởng ban đầu (Ionic, top 5 tuần), **đã lỗi thời**, chỉ để tham khảo.

## 1. Quy ước làm việc (bắt buộc)

1. **Luôn trả lời bằng tiếng Việt** (tên biến, tên hàm, comment kỹ thuật trong code dùng tiếng Anh được).
2. **Cocos Creator 3.x**: import từ `'cc'`, không dùng API 2.x (mục 9).
3. **Người dùng là frontend dev (TS, Angular, React), mới học làm game**: giải thích khái niệm game trực tiếp, **không so sánh với Angular/React**.
4. **Phạm vi nhỏ, làm từng bước**: mỗi lần một phần nhỏ chạy được. **Hỏi trước khi quyết định kiến trúc lớn**: thêm thư viện/SDK/framework, đổi cấu trúc thư mục, đổi lệnh GameHost, schema dữ liệu, đồng bộ, backend.
5. **Code giống bản thiết kế đã duyệt, đặc biệt là FONT**:
   - Trước khi code một màn hình: mở lại canvas thiết kế, ghi ra font + độ đậm + cỡ chữ từng loại chữ, màu, bố cục.
   - Dùng đúng font đó: file font gốc (Google Fonts / google/fonts, SIL OFL) để trong `games/<id>/fonts/` + file giấy phép, nạp bằng `bundle.load(..., TTFFont)`, đủ các độ đậm. **Cấm thay bằng font hệ thống** (chỉ là dự phòng lúc chưa nạp xong).
   - Font thiết kế **không có dấu tiếng Việt**: báo người dùng và **sửa bản thiết kế trước**, không tự đổi font trong code.
   - **Mọi nút hành động có icon**: Chơi = tam giác, Chơi lại = mũi tên vòng, Về bản đồ = bản đồ gấp, Đổi nhân vật = hai mũi tên ngược chiều (`swap`), Xem QC chơi thử = màn hình + nút play, Cách chơi = dấu hỏi. Mỗi game có bản sao `drawBtnIcon` / `addBtnIcon` riêng.
   - Ghi font đã chốt vào `GAME-DESIGN.md` (câu 12) và comment đầu file code; trước khi báo xong, so ảnh chụp Preview với canvas.
6. **Game mới bắt buộc**: `icon.png` + `cover.png` (nguồn + `art-src/<game-id>/gen.py`), khai báo `icon`, `cover`, `color` thật trong `GameCatalog.ts`, không `placeholder`; (Core luôn đưa `ctx.info.devMode = false`: chế độ nhà phát triển không làm game "không thua"); có hàng nhân vật mở bằng QC có thưởng (mục 6).
7. **Không dùng nhân vật / hình / âm thanh / tên có bản quyền**: không Mario/Nintendo (game 4), không Flappy Bird (game 1), không hình/âm thanh game "2 Cars" (game 5), không Pikachu, Doraemon, Naruto, Tom & Jerry, Sonic, không bìa sách giáo khoa thật, không nhãn hiệu Cô Gái Hà Lan (game 7). Chỉ giữ lối chơi, hình tự vẽ.

## 2. Sản phẩm

- **Tên app: XómGem** (EN: XomGem). Thư mục / project vẫn tên `SupperGame` / `app`, không đổi. Khóa lưu trữ vẫn tiền tố `mmg.` (không đổi để không mất dữ liệu).
- App mobile (iOS trước, Android sau) chứa nhiều mini game nối tiếp như các "màn"; mỗi game có lối chơi và phong cách hình ảnh riêng, độ khó trung bình, kiểu chạm/phản xạ "cay cú", **không bạo lực**.
- **Người chơi 13+** (không vào Kids Category; hình ảnh / mô tả store không được trông như cho trẻ nhỏ).
- **Song ngữ Việt – Anh**: mọi chữ qua khóa dịch (`I18nService`, `LocalizedLabel`, namespace `core` + mỗi game một namespace); mặc định theo ngôn ngữ máy, đổi trong Cài đặt.
- **Màn hình dọc** cho Core và cả 15 game hiện có (catalog vẫn cho phép game chọn ngang).
- **Chỉ chạy trên máy, không server / backend** (định hướng 2026-12-05): không tài khoản, không đồng bộ, không bảng xếp hạng chung. Mọi dữ liệu lưu trên máy; game đã mở chơi được offline.
- Người chơi: lần đầu hỏi **tên hiển thị** + **giới tính (không bắt buộc)**, lọc từ xấu, gắn mã 4 số (vd `Minh#4821`, tạo trên máy). Nhân vật trên con phố bốc ngẫu nhiên kiểu A (Bé Tròn) hoặc C (Phố Teen) một lần (`player.figure`); nữ → bản nữ, còn lại → bản nam.
- **Landing page** (2026-12-26): `https://xom-game.minhhuynh.workers.dev/` (+ `/privacy/`, `/support/`, `/app-ads.txt`), trang tĩnh VI/EN trên Cloudflare Workers, repo `huynhquangminh/xom-game` (nhánh `main`, push là tự deploy). Dùng cho App Store Connect: Privacy Policy URL, Support URL, Marketing URL (AdMob đọc app-ads.txt từ Marketing URL). Thêm game mới vào app thì thêm vào trang (ảnh bìa webp + thẻ trong `index.html`). Email liên hệ `huynhtony08@gmail.com`. URL trong code: `config/AppConfig.ts`.
- Cài đặt có **"Xóa dữ liệu"** (xóa sạch dữ liệu trên máy); không có "Lưu tiến trình". Trang cúp trên header = **"Kỷ lục của bạn"** (kỷ lục từng game + "Đã mở n/15 game"). Dòng **"Chính sách quyền riêng tư"** mở trang `/privacy/` theo ngôn ngữ app.
- **Kiếm tiền chỉ bằng quảng cáo**, không In-App Purchase.
- **Cập nhật chỉ qua store**, không hot update. `StoreVersionService` hỏi `itunes.apple.com/lookup?bundleId=com.minhhuynh.xomgem` lúc splash (chỉ bản iPhone, không chặn app): cùng số đầu mà store mới hơn = cập nhật tùy chọn (mỗi phiên bản hỏi 1 lần), số đầu lớn hơn = bắt buộc; nút mở App Store.

## 3. Kiến trúc

```
XómGem — 1 project Cocos Creator 3.8.8 (TypeScript), thư mục app/
├── Core (assets/core): splash, con phố, header, tạm dừng, kỷ lục, cài đặt, thông báo, quảng cáo
│   ├── services: Storage, Progress, Player, Ads, AdMobProvider, StoreVersion, Notification, CoreSfx…
│   └── gamehost/GameHost.ts: file DUY NHẤT game được import từ Core
└── Mỗi game = 1 Asset Bundle (assets/games/game-XX): scene/script/asset/âm thanh riêng
```

- Game **chỉ** nói chuyện với Core qua GameHost (`GAMEHOST.md`): không gọi `sys.localStorage`, không import code/asset của Core hay game khác, không dùng chung asset. Đăng ký bằng `registerGame(bundleName, factory)`. Thêm/sửa/xóa một game không ảnh hưởng game khác. **Đổi lệnh GameHost phải hỏi người dùng.** Bản GameHost hiện có chưa được duyệt chính thức.
- Game tự lo hình ảnh, layer, âm thanh, màn bắt đầu, màn kết quả (theo bố cục chung `CORE-SCREENS.md` mục 2). Core chỉ đưa trạng thái bật/tắt nhạc nền / hiệu ứng.
- Danh mục game: `core/scripts/catalog/GameCatalog.ts` (id, tên VI/EN, màu, bundle, hướng màn hình, luật mở khóa, `icon`, `cover`). Icon: PNG trong suốt `assets/resources/catalog/<game-id>/icon.png`; ảnh bìa `cover.png` 3:2 (nội dung chính trong vùng giữa 2/3 rộng × 3/4 cao; `coverArt()` cắt vuông cho S5, 2:1 cho M4).
- Giao diện Core **vẽ bằng code** (Graphics + Label, `ui/UiKit.ts`), không prefab. `assets/core/Map.scene` do Claude tạo bằng file; `MapScreen` là điểm vào (splash → con phố → M1 lần đầu → hiệu ứng mở khóa). `assets/resources/` chỉ chứa tài nguyên chung của Core (font Baloo 2 ExtraBold + Nunito Bold, ảnh danh mục, âm thanh `audio/`).
- Âm thanh Core: `CoreSfxService` (`coreSfx.play(...)`, theo công tắc Hiệu ứng), tổng hợp bằng `art-src/core/sfx.py`. Core **chưa có nhạc nền**.
- Lưu trữ: `StorageService` bọc `sys.localStorage`, khóa tiền tố `mmg.`, giá trị JSON, mỗi game một vùng `mmg.game.<id>.`.

## 4. Trang chủ: con phố XómGem

- Đường thẳng là chính, cua nhẹ cố định ở gian 3, 6, 10, 12, 15 (`STREET_BENDS`, sâu 24px), đèn lồng chỉ ở đoạn thẳng. Gian game so le hai bên (6 kiểu gian, `ui/Stalls.ts`); gian đã mở có chi tiết nhỏ chuyển động (`tickStalls`: hàng hóa nảy, đèn lồng đung đưa, dù lắc, bóng đèn nhấp nháy, cờ bay, chậu cây đung đưa), gian khóa đứng yên; **cổng xóm** ở chân phố (`drawGate()`, cùng kiểu icon app). Logo header = cổng xóm (`drawGateLogo`), chữ 2 dòng "Xó"/"Ge" chung chữ M lớn (`drawStackedWordmark`).
- Header: trái logo + tên; phải **chuông thông báo · cúp (Kỷ lục của bạn) · cài đặt**. Hồ sơ mở bằng chạm avatar. Không có thanh điều hướng dưới.
- Hiện game đã mở + **3 game khóa kế tiếp** (rõ, có ổ khóa, chơi thử bằng QC); xa hơn phủ mây, mở khóa thì mây lùi/tan. **Tạm dừng ở game 20** (người dùng 2026-12-26): các gian **"Sắp ra mắt"** (`soon-XX`) sau game thật cuối đang **ẩn** (`COMING_SOON_COUNT = 0` trong `GameCatalog.ts`, đặt lại 4 để hiện); mây và nhãn "Còn nhiều game phía trên" vẫn giữ, nằm ngay trên game cuối.
- Chạm gian → người đi tới rồi vào game. Mở app: người xuất hiện ở cổng rồi đi tới gian cao nhất đã mở; bước chân `step_a`/`step_b`.
- Mở khóa gian mới: người đi tới gian, bong bóng vàng **"Mở cửa rồi, xin mời vào!"** + chuông cửa tiệm (`shopOpen`) ~2 s, rồi thẻ mở khóa.
- Bong bóng mời (`screens/StreetInvites.ts`), theo ưu tiên: "Mới mở nè, vào thử!" → "Mời vào chơi!" → "Lâu quá chưa ghé!" (3 ngày); 1 bong bóng mỗi lúc (~2,5 s, nghỉ 4–7 s), chỉ gian nằm trọn trên màn hình, tối đa 3 lần/gian/phiên, không hiện lúc splash/đi bộ/mở khóa/modal/cuộn, chỉ "Lâu quá chưa ghé!" có tiếng gọi khách (`call_a`/`call_b` thay phiên, theo công tắc Hiệu ứng), hai loại kia không âm thanh.
- **Thông báo**: `NotificationService` lưu trên máy (`progress.notifications`, tối đa 30); hiện chỉ có loại "Đã mở khóa {game}!" (thêm trong `ProgressService.addUnlocked`); chuông hiện số chưa đọc.
- Phong cách Core: viền đen đậm, màu phẳng tươi, nút/thẻ có cạnh dưới dày.

## 5. Splash, vào game, trong game

- Splash gốc hệ điều hành (ảnh tĩnh) → splash Cocos: tên app nảy từng chữ (mỗi chữ một tiếng `pop_1..8`), thanh tải đầy "ta-da" (`name_done`), mây tách (`cloud_open`). **Tối thiểu 3 giây** (`SPLASH_MIN_MS`); từ lần mở thứ 2 chạm để bỏ qua; không có bước "Chạm để bắt đầu" (trên trình duyệt chưa chạm thì im tiếng).
- Màn tải game S5: tên game hiện từng chữ (`type_a/b/c`), thanh tải, **tối thiểu 3 giây** (`LOAD_MIN_S` trong `GameFrame.ts`). Tài nguyên game chỉ tải khi vào game.
- Trong game: header Core ẩn; Core vẽ **nút tạm dừng góc trên trái** (đè lên game hoặc game chừa vùng riêng, ghi trong GAME-DESIGN; game để nút đè thì không đặt chữ/nút quan trọng dưới nó).
- **"Chạm để chơi"** (người dùng 2026-12-27): game nào tự chạy ngay khi vào ván thì hiện cảnh chơi đứng yên, chờ chạm mới bắt đầu, cả sau Chơi lại; cú chạm đó không tính là thao tác; `ctx.roundStarted()` gọi lúc chạm (`showWait` / `endWait` riêng trong từng game). Đã có: game 2, 4, 5, 6, 9, 10, 11, 14–17, 19, 21. Game mới có đồng hồ hoặc vật tự chạy cũng phải có.
- Bảng tạm dừng: Tiếp tục (đếm 3-2-1) / Chơi lại / Về bản đồ + bật/tắt âm thanh; Về bản đồ khi ván dở → hỏi "Ván này sẽ không được tính điểm". Nút Back Android / vuốt back iOS / app xuống nền → tạm dừng.
- Từ `roundEnded` tới `requestRestart` (màn kết quả): Core ẩn nút tạm dừng, Back / xuống nền không mở bảng tạm dừng.
- Nút **"Về bản đồ"** trong game và bảng tạm dừng giữ nguyên chữ + icon bản đồ gấp (dù trang chủ là con phố).

## 6. Mở khóa và quảng cáo

**Mở khóa**: `UNLOCK_PHASE = 'launch'` trong `GameCatalog.ts` — **chỉ mốc điểm** (kỷ lục ở game trước), `LEADERBOARD_ENABLED = false`. Game 1 luôn mở. Mốc hiện tại (sẽ chỉnh sau khi chơi thử):

| Vị trí | Game (mã) | Điểm cần đạt ở game này để mở game kế |
|---|---|---|
| 1 | Chim Đập Tường (`game-01`) | 25 |
| 2 | Đu Dây (`game-13`) | 12 |
| 3 | Rượt Đuổi (`game-15`) | 130 |
| 4 | Soi Màu (`game-02`) | 45 |
| 5 | Xạ Thủ (`game-19`) | 55 |
| 6 | Ghép Tranh (`game-07`) | 60 |
| 7 | Phi Thuyền (`game-10`) | 220 |
| 8 | Xe Đôi (`game-05`) | 65 |
| 9 | Tí Rơi Tháp (`game-04`) | 70 |
| 10 | Bóng Đổi Màu (`game-03`) | 40 |
| 11 | Dò Mìn (`game-20`) | 45 |
| 12 | Lăn Bi (`game-08`) | 60 |
| 13 | Đấu Trường (`game-17`) | 45 |
| 14 | Nối số (`game-21`) | 60 |
| 15 | Lái Xee (`game-11`) | 100 |
| 16 | Tăng Mê Cung (`game-16`) | 50 |
| 17 | Né Gai (`game-09`) | 40 |
| 18 | Đẩy Thùng (`game-18`) | 50 |
| 19 | Bóng Màu (`game-06`) | 40 |
| 20 | Môtô (`game-14`) | — (game cuối) |

**Làm Toán (`game-12`) đã rút khỏi phố** (người dùng 2026-12-27, thay bằng Nối số): code, bundle, hình vẫn giữ, mục danh mục nằm ở `RETIRED_GAMES` trong `GameCatalog.ts` (Core không dùng).

⚠️ **Vị trí trên phố khác mã game** (người dùng xếp lại 2026-12-26): thứ tự nằm ở `order` trong `GameCatalog.ts`; id, bundle, thư mục, khóa lưu trữ giữ số cũ, không đổi. "Game N" trong tài liệu = mã `game-N`. Đổi thứ tự thì sửa cả `order`, `fromGameId`, `minScore` của game đứng sau.

Pha `'dev'` (10 điểm mỗi game, `DEV_UNLOCK_SCORE`) và `'top'` (luật top %, cần backend) vẫn có trong code nhưng không dùng. Pha `'launch'` chỉ đọc `minScore`.

**Quảng cáo** (`core/scripts/services/AdsService.ts`, luồng chi tiết `CORE-FLOWS.md` mục 6–9):
- **QC xen giữa** (2026-12-15): đếm ván chơi xong (mọi game, không tính ván chơi thử), đủ **ngẫu nhiên 3–5 ván** (`ROUNDS_PER_AD_MIN/MAX`) thì hiện 1 QC khi rời màn kết quả (Chơi lại / Về bản đồ), rồi bốc số mới. Không hiện lúc vào game từ con phố, không giữa ván, không từ bảng tạm dừng; không tải được thì chơi tiếp và thử lại sau ván kế. Code: `AdsService.countRound/afterRound`, `GameFrame.leaveResult`.
- **QC có thưởng**: chơi thử 1 ván ở 3 game khóa kế tiếp (tối đa **5 lần/game/ngày**, đếm trên máy; ván chơi thử không tính điểm, không tính mở khóa) · "chơi thử thêm 1 ván" · ~~Cài đặt: xem 1 QC → 20 phút không QC xen giữa~~ (**tạm ẩn** 2026-12-15, `NO_ADS_ENABLED = false`, code còn giữ) · mở nhân vật trong game (lệnh `requestRewardedAd`, dùng chung đơn vị "choi-thu").
- **Nhân vật mở bằng QC**: màn bắt đầu có hàng nhân vật (vòng viền = nhân vật đang chọn, khóa = mờ + ổ khóa + "Xem QC"); **chạm nhân vật đã mở = chọn, áp dụng ngay cho ván này và giữ cho các ván sau** (người dùng 2026-12-25, không bốc ngẫu nhiên nữa); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = nhân vật đầu hàng; mở sẵn 2 cái đầu; lưu trong storage của game (khóa `selected`, game 17, 18 và 19 là `heroSel`). Màn kết quả có nút **"Đổi nhân vật"** cạnh "Về bản đồ" (2026-12-26; game 5, 14, 15, 16 "Đổi xe", game 10 "Đổi tàu", game 20 "Đổi bàn phím"): về màn bắt đầu của game, đi qua `requestRestart` + cờ `wantPick`, không hiện ở ván chơi thử; game 1 không cần. Game mới có hàng nhân vật phải có nút này. **Đã có** ở game 1, 5, 9, 10, 13, 14, 15, 16, 17, 18, 19, 20. **Game 21 không có** (người dùng: sàn bốc ngẫu nhiên, không cần xem QC). **Các game còn lại chờ người dùng duyệt ảnh màn chờ**.
- **AdMob** (cầu nối Objective-C tự viết, không plugin): `app/native/engine/ios/admob/` (`AdMobBridge.m`: cấu hình → (khi JS gọi) UMP → ATT → khởi động AdMob → tải sẵn QC; `AdAudio.mm` tắt tiếng Cocos khi QC chạy), gọi từ `AppDelegate.mm`, khai báo trong `CMakeLists.txt`. SDK **13.13.0 framework tĩnh** đặt tay ở `app/native/engine/ios/libs/` (chỉ link, không nhúng; `-force_load`; thiếu SDK vẫn build, chỉ không có QC). JS: `services/AdMobProvider.ts` qua `jsbBridgeWrapper` (sự kiện `admob.*`).
- Mã: `config/AdConfig.ts` — `ADS_USE_TEST_IDS = true` (**mã thử Google**, người dùng 2026-12-29; **phải đổi `false` trước khi nộp store**), `REAL_UNITS` đã điền (vao-game, choi-thu, kh-qc-20p). `Info.plist`: `GADApplicationIdentifier` mã thật `ca-app-pub-7529693328536425~6013587347`, `NSUserTrackingUsageDescription`, 50 `SKAdNetworkItems`.
- **Hỏi đồng ý quảng cáo / ATT** (chốt 2026-12-12): lần đầu, ngay sau M1 nhập tên, trước game đầu tiên: form UMP (chỉ EEA/Anh) → màn giải thích `AdConsentModal` (1 nút "Tiếp tục") → hộp ATT của iPhone → khởi động AdMob. Chỉ hỏi khi có mạng (`sys.getNetworkType()` + lỗi mạng của UMP); **không có mạng thì để dành** (khóa `ads.consentDone` chưa có) và hỏi lại khi mở app, từ game về con phố, hoặc app quay lại từ nền (`MapScreen.askAdConsent`, `AdsService.ensureConsent`). Trước khi hỏi xong không xin QC nào (QC vào game bỏ qua). Các lần mở sau: `admob.start` khởi động lặng lẽ. Sự kiện native mới: `admob.gatherConsent`, `admob.askAtt`, `admob.start`, `admob.consent`.
- Cài đặt có **"Quyền riêng tư quảng cáo"** (chỉ hiện khi Google báo ở EEA/Anh, mở lại form UMP).
- **Khai báo quyền riêng tư iOS** (2026-12-26): `app/native/engine/ios/PrivacyInfo.xcprivacy` (gộp 2 SDK Google + engine Cocos; nâng SDK thì gộp lại), câu ATT trong `vi.lproj` / `en.lproj/InfoPlist.strings`. App **chỉ iPhone** (`CMakeLists.txt`).
- Trên Preview dùng QC giả lập `MockAdModal` ("QUẢNG CÁO THỬ").

## 7. Công nghệ

| Phần | Công nghệ |
|---|---|
| Toàn bộ app | Cocos Creator **3.8.8**, TypeScript |
| Lưu dữ liệu | `sys.localStorage` qua `StorageService` (chỉ trên máy) |
| Dịch Việt – Anh | `I18nService` + `LocalizedLabel` tự viết |
| Quảng cáo | Google AdMob + UMP, cầu nối iOS tự viết |
| Font Core | Baloo 2 ExtraBold (tiêu đề, nút) + Nunito Bold (chữ thường), `app/assets/resources/fonts/` |
| Hình / âm thanh | Script Python trong `art-src/` (vẽ PNG, tổng hợp WAV) |
| Mã nguồn | Git, nhánh `main`, remote https://github.com/huynhquangminh/supper-game.git (**người dùng tự push**) |

Backend (Supabase), dashboard quản trị, Firebase: **không làm trong giai đoạn này**.

## 8. Cấu trúc thư mục

```
SupperGame/
├── CLAUDE.md · DECISIONS-LOG.md · CORE-FLOWS.md · CORE-SCREENS.md · GAMEHOST.md
├── GAME-DESIGN-TEMPLATE.md · BUILD-IOS.md · SETUP.md · RELEASE-CHECKLIST.md
├── app/                      # project Cocos (mở thư mục này)
│   ├── assets/core/          # Core: Map.scene, scripts/{catalog,config,dev,effects,gamehost,i18n,modals,screens,services,theme,ui}
│   ├── assets/games/game-XX/ # mỗi game 1 bundle + GAME-DESIGN.md + fonts/
│   ├── assets/resources/     # font, icon/ảnh bìa (catalog/), âm thanh Core
│   ├── native/engine/ios/    # Info.plist, icon, AdMob (giữ qua các lần build)
│   └── library/ temp/ build/ local/ profiles/   # Cocos tự sinh, không commit
├── art-src/<game-id>/        # nguồn hình + âm thanh
├── store-assets/             # icon store, ảnh chụp, script
└── tools/                    # build-ios.sh, ios-build.json, https-preview.sh (tools/bin/ không commit)
```

Đổi cấu trúc thư mục: hỏi người dùng trước.

## 9. Quy tắc code Cocos 3.x

```ts
import { _decorator, Component, Node, Vec3, tween, sys } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('Player')
export class Player extends Component {
    @property(Node) target: Node | null = null;
    start() { /* ... */ }
    update(dt: number) { /* ... */ }
}
```

- Import mọi thứ từ `'cc'`; không `cc.*`, `cc.Class`, `cc.find`, `cc.director`. Không `node.x/y` (dùng `setPosition`), `node.opacity` (dùng `UIOpacity`), `node.color` (màu của Sprite/Label), `runAction` (dùng `tween`).
- Vật lý 2D: `RigidBody2D`, `BoxCollider2D`, `Contact2DType` từ `'cc'`.
- ⚠️ **Bản native chạy V8 không có ICU**: cấm `\p{L}` / `\p{N}` (regex `/u` property escape), `String.normalize()`, `Intl.*`, `toLocaleString(...)`, `localeCompare`. Dùng khoảng ký tự cụ thể (`NAME_CHARS` trong `NameFilter.ts`), bảng bỏ dấu tự viết, `groupThousands()`. Preview trên trình duyệt **không** bắt được lỗi này → build iOS chạy thử.
- ⚠️ **Không ẩn/hiện node có `Graphics` bằng `node.active`** (bật lại có thể trống hình): dùng `UIOpacity` 0/255 hoặc vẽ lại ngay. `Graphics` **không nhận độ mờ trung gian** của `UIOpacity` (thấy trên Preview 2026-12-24): muốn mờ thì vẽ màu tối hơn, phủ lớp tối, hoặc thu nhỏ.
- ⚠️ **Một `Graphics` không chứa nổi quá nhiều đỉnh** (game 19, 2026-12-26: ~18.000 đỉnh là lỗi `Invalid typed array length`, màn hình trống): hoa văn lặp nhiều thì tô hình kín thay vì `stroke` cong, và chia ra nhiều node.
- ⚠️ Chữ font **Italic** bị cắt mép phải: thêm dấu cách hai đầu chuỗi.

## 10. Môi trường, build, thử

- Máy: MacBook Air M2 (arm64), 16GB, **macOS Tahoe 26.7.3 + Xcode 26.3** (không lên macOS 27; **Xcode 26.5+ lỗi** biên dịch Cocos 3.8.8 ở `enoki/half.h`). Terminal có thể chạy qua Rosetta: đừng dựa vào `uname -m`, luôn chọn bản arm64. Dùng `/usr/bin/git` và Node v18 từ nvm (bỏ Node v14 / git 2.15 ở `/usr/local/bin`). Cocos Dashboard 2.2.2, tài khoản Cocos `minh96`.
- ⚠️ **Font: mỗi file TTF phải có tên PostScript (name ID 6) riêng** (phát hiện 2026-12-25): font cắt từ variable font (vd Signika, Quicksand) hay giữ tên gốc `…-Light` → iOS từ chối file thứ hai, log `Failed to load font: (null)` / `Download Font [ X_LABEL ] failed`, chữ rơi về font hệ thống; Preview web không báo. Đã sửa game-08 Quicksand-Medium/Bold, game-18 Signika-Medium/SemiBold. Kiểm tra: fontTools `TTFont(p)['name'].getDebugName(6)` phải khác nhau giữa các độ đậm.
- **Build iOS**: `bash tools/build-ios.sh` (cấu hình `tools/ios-build.json`: Personal Team `472DH7APG8`, Bundle ID tạm `com.minhhuynh.xomgem.dev`; ID chính thức `com.minhhuynh.xomgem` cho tài khoản trả phí). Icon app: `art-src/core/app_icon.py` (cổng xóm "ngày hội", không kim cương). Log trên iPhone: `xcrun devicectl device process launch --console --terminate-existing com.minhhuynh.xomgem.dev --device <id>`. iPhone thử: "Ngưng sài chùa" (iPhone 15, iOS 26.4.2). Personal Team: app hết hạn sau 7 ngày, chưa dùng TestFlight (người dùng đang kiểm tra Membership). Chi tiết: `BUILD-IOS.md`.
- **Android hoãn**, đừng tự cài.
- **Thử trên điện thoại qua HTTPS**: `bash tools/https-preview.sh [cổng]` (Cloudflare Quick Tunnel, mặc định 7456; cần cho cảm biến nghiêng game 8).
- **Lệnh thử Core trên Preview**: `?reset`, `?devGame=N`, `?play=N` (mở tới vị trí N và vào thẳng game ở **vị trí** N trên phố, không phải mã game; `?devGame=N` cũng vậy), `?newPlayer`, `?update=optional|forced`, `?ads=fail|off|reset|privacy|consent`, `?figure=A|C|random`. Core giữ lại tham số riêng của game.
- **Chế độ nhà phát triển**: công tắc trong Cài đặt (`settings.devMode`), bật thì mọi game mở "ảo" (game vẫn thua như thường, 2026-12-15) (`progress.isUnlocked` vs `isUnlockedReal`). Công tắc tổng `DEV_TOOLS_ENABLED` (`config/AppConfig.ts`, hiện `true` từ 2026-12-29 để thử, công tắc hiện trong Cài đặt).
- ⏰ **Mỗi lần build app**: đọc `RELEASE-CHECKLIST.md` và nhắc các mục. **Khi release ra người dùng thật**: `DEV_TOOLS_ENABLED = false`, `ADS_USE_TEST_IDS = false` (**chưa**, cả hai đang `true` từ 2026-12-29 để thử), tăng `APP_VERSION` / `APP_BUILD` (hiện `1.0.0` / `1`, khớp `Info.plist`). (`UNLOCK_PHASE` đã là `'launch'`.)

## 11. Danh sách game

Cột # là **mã game**, không phải vị trí trên phố (thứ tự phố: mục 6).

Tất cả: dọc, đã code, danh mục trỏ bundle thật, có icon + ảnh bìa. Tên chốt 2026-12-15 (ảnh bìa có chữ tên VI: game 1, 2, 3, 6, 7, 8, 9, 10, 12, 14). Chi tiết, độ khó, lệnh thử: GAME-DESIGN của từng game.

| # | Tên VI · EN | Bundle · script | Font | Màu | Canvas thiết kế | Lệnh thử |
|---|---|---|---|---|---|---|
| 1 | Chim Đập Tường · Wall Bird | game-01 · `BirdJump.ts` | Baloo 2 ExtraBold | `#F0A955` | — | — |
| 2 | Soi Màu · Color Spot | game-02 · `ColorFind.ts` | Noto Serif JP 700/500, Noto Serif 700/600, Be Vietnam Pro 600/400 | `#C8372D` | LgPLhbesAcUMhWEkjeoHi8 | — |
| 3 | Bóng Đổi Màu · Color Bounce | game-03 · `BallJump.ts` | Fredoka SemiBold (số, tiêu đề EN "COLOR BOUNCE"; Fredoka thiếu Đ, Ổ) + M PLUS Rounded 1c Bold (chữ, tiêu đề VI "BÓNG ĐỔI MÀU") | `#3D7BFF` | EvtkR1LZMTij52L3mcPWWB | `?ballStart=` |
| 4 | Tí Rơi Tháp · Tower Drop | game-04 · `TowerDrop.ts` | Be Vietnam Pro 800/700/500 + Press Start 2P | `#2BA39A` | 7Urcb5Ko6ACcJvKcdmP6qk | `?td…` |
| 5 | Xe Đôi · Dual Drive | game-05 · `TwoCar.ts` | Chakra Petch | `#2BC4E8` | Eq51ZCryc1kythRyez3aPK | `?cc…` |
| 6 | Bóng Màu · Ball Color | game-06 · `BallColor.ts` | Lexend | `#FF4D8D` | AKHdnnaw1664tGfXwANWhE | `?bc…` |
| 7 | Ghép Tranh · Tile Slide | game-07 · `TileSlide.ts` | Be Vietnam Pro 800/600/500 | `#F7743B` | Y54v3rGqUcFRKXZdEXM5pn | `?ts…` |
| 8 | Lăn Bi · Tilt Maze | game-08 · `TiltMaze.ts` | Paytone One + Quicksand | `#FF7A59` | TPkjEeEwW1zjdSN46eFJW8 | `?lb…` |
| 9 | Né Gai · Spike Dodge | game-09 · `NeGai.ts` | Bungee + Montserrat 600/700 | `#E3262B` | RPTwqSwfEuvU3zrP1RvDMh | `?ng…` |
| 10 | Phi Thuyền · Star Blaster | game-10 · `GalaxyShooter.ts` | Tektur 900/800/700 + Exo 2 700/600/500 | `#7B5CFF` | TTFmQHxQd3kQb238hgPgbv | `?gs…` |
| 11 | Lái Xee · Back Roads | game-11 · `LaiXee.ts` | Dela Gothic One + Mali 600/700 | `#C4553A` | PxSRoVHHqqHqqg4qDKU6ob | `?lx…` |
| 12 | Làm Toán · Quick Math | game-12 · `LamToan.ts` + `MathGen.ts` | Sriracha + Patrick Hand | `#2F5BD3` | F1xNUjXvbzejckS6TVFGmx | `?lt…` |
| 13 | Đu Dây · Roof Swing | game-13 · `DuDay.ts` | Playfair Display 900/700 + Alegreya Sans 800/500 | `#D9922E` | YGYLG3CTgYTRGTNxhWSziF | `?dd…` |
| 14 | Môtô · Moto Hill | game-14 · `LeoNui.ts` | Barlow Condensed ExtraBold Italic + Barlow 700/600/500 | `#3FA34D` | Y8SQEPoYjU5c7imEWskNeQ | `?ln…` |
| 15 | Rượt Đuổi · Hot Pursuit | game-15 · `RuotDuoi.ts` | Anton + Saira 500/600/700 | `#FF9F1C` | FLgSeTSHyy5pB5f3HamS3g | `?rd…` |
| 16 | Tăng Mê Cung · Maze Tanks (tạm) | game-16 · `TangMeCung.ts` | Black Ops One + Bai Jamjuree 500/600/700 | `#6E8B3D` | Xs51Zd6GyFXLccExHayaLy | `?tm…` |

Canvas: `https://claude.ai/artifact/<mã>`. Canvas Core: trang chủ con phố `7YEaz8FrqaJbDaUf5Ld2SR`, nhân vật người chơi `Ryui4spwW7xhAu62kwPyeK`. Game mẫu GameHost: `game-00-demo` (không có trong danh mục).

**Game 16 Tăng Mê Cung / Maze Tanks (tên tạm): ĐANG LÀM** (người dùng 2026-12-17): xe tăng bắn đạn dội tường trong mê cung (tĩnh / tường gạch / tường động, có bóng đêm), cần lái ảo + nút bắn, đạn mình dội lại trúng mình cũng mất máu, thanh máu + vật phẩm, đạn địch không hại địch, không giới hạn thời gian. Thiết kế `app/assets/games/game-16/GAME-DESIGN.md`, canvas `Xs51Zd6GyFXLccExHayaLy`. **Bước 1 đã code 2026-12-17** (mê cung tĩnh, Xe Thường + Trinh Sát, máu, cổng, điểm, màn bắt đầu / cách chơi / kết quả), có icon + ảnh bìa, nhạc nền, tường gạch, vật phẩm, bóng đêm (từ mê cung 5), hàng xe mở bằng QC; Xe Giáp (từ mê cung 5); chưa có tường động, Xe Pháo, chi tiết riêng của bối cảnh.

**Game 17 Đấu Trường / Arena Brawl (tên tạm): ĐANG THIẾT KẾ** (người dùng 2026-12-19): đấu trường La Mã tròn, dọc; 4 cửa luôn mở, cứ 1,5–2,5 s một kẻ địch ra cửa ngẫu nhiên, không giới hạn số địch (giới hạn ẩn ~30); kéo tay để đi + tự quay mặt, chạm để chém (trúng phía trước); 8 kẻ địch cấp 1–3 (1/2/3 nhát), chém mỗi 2–4 s không báo trước, + Cung Thủ từ 40 điểm (bắn từ rìa, có dấu "!"); vào ván có 3 địch; 100 máu 1 thanh xanh → đỏ, bị chém −15/−25/−40 theo cấp; không đồng hồ, điểm +1/+2/+3; vật phẩm: Bình Máu (khi dưới 50 máu), Vùng Khiên (sau lưng, từ 5 điểm), Kiếm Dài (5 s, mỗi nhát trúng 4 địch, từ 10 điểm); chữ cổ vũ; địch hóa đen tan khói. Thiết kế `app/assets/games/game-17/GAME-DESIGN.md`, canvas `8pzJRwvMRGLZKqEGPJpQ5K`. **Bước 1 đã code 2026-12-19** (`DauTruong.ts`: sân + nền La Mã, Tân Binh, kéo/quay mặt/chém, 3 địch cấp 1, máu, điểm, vật phẩm, âm thanh, hàng 4 nhân vật (2 mở bằng QC), màn bắt đầu / cách chơi / kết quả; font Be Vietnam Pro 800/600/500), đã thêm vào `GameCatalog.ts`, có icon + ảnh bìa (`art-src/game-17/gen.py`). Lệnh thử `?daGod=1`, `?daScore=N`, `?daSword=1`.

**Game 18 Đẩy Thùng / Crate Push (EN tạm): BƯỚC 1 ĐÃ CODE 2026-12-24** (người dùng 2026-12-24): đi lên đường hầm tối, mỗi khu là câu đố cột đá + thùng gỗ + thùng TNT (chỉ khác hình) + 1–3 bom chắn lối tới cửa; vuốt để đi, đi vào thùng / bom là đẩy 1 ô (không kéo); vào khu là dây bom cháy, hết giây mà còn trong khu là thua; **điểm mỗi khu = số thùng + số giây còn lại**; map mới mỗi ván, luôn có lối ra, khu rộng dần (5×7 → 7×9) và nhiều thùng, cột đá hơn; giây 18 → 39 theo cấp; từ khu 11 phải lấy chìa khóa mới mở cổng; Lùi lại 3 lần mỗi ván, hết lượt thì có "Bỏ cuộc" / tự báo "BỊ KẸT RỒI!" + đếm 3-2-1 rồi nổ; 4 nhân vật (Thợ Mỏ, Thợ Điện mở sẵn; Lính Cứu Hỏa, Gỡ Bom mở bằng QC); 3 bối cảnh đi theo nhân vật (Hầm Mỏ, Trạm Điện, Nhà Kho Cháy). `DayThung.ts` + `RoomGen.ts` (sinh khu, chạy thử được bằng Node) + `Art.ts`, font Rowdies 700 + Signika 600/500, màu `#4A5A8C`, icon + ảnh bìa + âm thanh + nhạc nền trong `art-src/game-18/`. Thiết kế `app/assets/games/game-18/GAME-DESIGN.md`, canvas `NNLGTRqiEHPJte3KQx5LRv`. Lệnh thử `?dtGod=1`, `?dtRoom=N`, `?dtLight=1`, `?dtHero=…`, `?dtBg=mine|power|depot`.

**Game 19 Xạ Thủ / Sharpshooter: BƯỚC 1 ĐÃ CODE 2026-12-26** (người dùng 2026-12-26): leo cầu thang trái phải luân phiên, mỗi tầng một kẻ địch; tia ngắm (cung chia độ + một tia mỏng ngắn, không dấu +) tự quét từ dưới lên, **chạm = bắn, hết tầm thì tự bắn**; đạn có **quán tính**, bay cao hơn tia một chút; tia nhanh thêm 5% mỗi 10 điểm, tối đa 20%; trúng thân +1, trúng đầu +2 (liên tiếp tới +5) + chữ khen; **1 mạng, trượt là bị bắn lại, hết ván**. **3 thể loại người chơi tự chọn**: Hiện đại (5 loại súng), Cổ trang (cung, nỏ, lao), Nhật Bản (phi tiêu, kunai), mỗi thể loại có vũ khí ngẫu nhiên (người chơi giữ một món cả ván), kẻ địch, 3 trùm, bối cảnh, bộ âm thanh + nhạc nền riêng; Cổ trang và Nhật Bản mở bằng QC. Trùm sau 5–8 địch, trúng đạn thì chạy lên tầng trên cho người chơi đuổi theo (phát đầu làm trùm nhỏ đi 20%); ngã ba (hai địch hai bên) sau 4–8 địch; địch có chiều cao và màu ngẫu nhiên (bộ 12 màu). 6 nhân vật (Lưỡi Trai, Nón Cối mở sẵn; Nón Lá, Thợ Săn, Ninja, Băng Đô mở bằng QC). `XaThu.ts` + `Rules.ts` (luật, chạy thử được bằng Node) + `Art.ts`, font Unbounded 800 + Plus Jakarta Sans 700/600, màu `#8A3FA0`, icon + ảnh bìa + âm thanh trong `art-src/game-19/`. Thiết kế `app/assets/games/game-19/GAME-DESIGN.md`, canvas `GgdAWsVoMsweK4bveJygLV`. Lệnh thử `?xtGod=1`, `?xtFloor=N`, `?xtScore=N`, `?xtAt=boss|duo`, `?xtGen=gun|bow|nin`, `?xtHero=…`, `?xtArm=spear|shotgun|…`.

**Game 20 Dò Mìn / Bomb Sweep: BƯỚC 1 ĐÃ CODE 2026-12-26** (người dùng 2026-12-26): luật dò mìn trong quán net, bàn chơi là bàn phím cũ, "mìn" có 3 hình bom, mỗi ván bốc ngẫu nhiên một hình (hình gốc `art-src/game-20/virus.py`), điểm hiện trên màn hình CRT; sạch máy này sang máy kế có bàn phím lớn hơn và hình khác (tối đa 9 cột), chơi vô tận. Bàn nào cũng giải được bằng suy luận. Chạm = gõ, giữ 0,3 s = cắm cờ, đủ cờ thì chạm số để quét + combo; tiền giờ chạy lùi (75 s, sạch máy được cộng); phím đặc biệt F5 (soi 3×3); đồ ăn cộng giờ (trà đá 5 s, xúc xích 7 s, nước ngọt 10 s, mì tôm 15 s), mỗi màn (máy) tối đa 2 món và tổng 20 s; tạm dừng thì che bàn phím. Hàng mở bằng QC là 4 bộ bàn phím (2 mở sẵn). `DoMin.ts` + `BoardGen.ts` (sinh bàn, chạy thử được bằng Node) + `Art.ts`, font VT323, màu `#4FC47A`, icon + ảnh bìa + âm thanh + nhạc nền trong `art-src/game-20/`. Thiết kế `app/assets/games/game-20/GAME-DESIGN.md`, canvas `LuQGQrp95ecbgSN78A2RuS` (hướng B). Lệnh thử `?dmGod=1`, `?dmBoard=N`, `?dmShow=1`, `?dmTime=N`, `?dmGift=1`, `?dmSkin=…`, `?dmBug=virus|eye|red`. Không dùng tên "Minesweeper", không chép hình / âm thanh / bộ màu số của bản Windows.

**Game 21 Nối số / Number Path (EN tạm): BƯỚC 1 ĐÃ CODE 2026-12-27** (người dùng 2026-12-27): lưới ô có vài số hiện sẵn, chọn ô đầu tiên rồi vẽ một nét liền qua mọi ô, các ô tự đánh số 1, 2, 3… phải khớp số cho sẵn (không bao giờ hiện số 1 và số cuối). 4 loại sàn (gạch bông, bàn phím, băng, cờ vua) **bốc ngẫu nhiên mỗi ván, không xem QC** (ngoại lệ của quy ước 6: không có hàng nhân vật, không có nút "Đổi…"). Mở màn: ô khóa → bật mở → số chạy rồi dừng → tính giờ. Lưới 2×2 → 5×5 (3×3 2–3 ván, 3×4 3 ván, 4×4 và 4×5 4 ván, 5×5 tới khi thua; mỗi ván cùng cỡ bớt 2 giây), từ 4×4 có 1–2 ô vật cản; vẽ nhanh có chữ khen; **mỗi sàn có đồng hồ riêng, không cộng dồn**; **cả ván chơi chỉ thu hồi nét 1 lần**, hết lượt mà kẹt thì vẽ lại, giờ vẫn chạy; từ 4×5 một nửa số cho sẵn là phép tính (`9−2`); điểm theo số ô và thời gian. `NoiSo.ts` + `Rules.ts` (luật, chạy thử được bằng Node) + `TileArt.ts` (sinh từ `art-src/game-21/tiles.js` bằng `export-art.js`). Font Phudu 900 + Mulish 800/700, màu `#F2C230`. Đã có icon, ảnh bìa, âm thanh, nhạc nền (`art-src/game-21/`). Lệnh thử `?nsGod=1`, `?nsSize=1..7`, `?nsFloor=tile|key|ice|chess`, `?nsTime=N`. Thiết kế `app/assets/games/game-21/GAME-DESIGN.md`, canvas `YJPCUZxcXEkBJ8H7sTkRvh`.

## 12. Chờ người dùng quyết

- Game 21 Nối số: chơi thử bước 1 rồi duyệt các dòng [Đề xuất] trong GAME-DESIGN (công thức điểm, độ khó và thời gian từ 4×4, ngưỡng khen, tên EN; mốc 60 và âm thanh đã duyệt); có thêm combo không. Trang web: sửa ở `~/Projects/xom-game` (nhánh `main`, nối với trang thật); thư mục và repo `landing-page-supper-game` bỏ (người dùng 2026-12-28). Ảnh chụp Nối số để ở `store-assets/screenshots/raw/number-path-{vi,en}.png`, không dùng trong bộ 10 ảnh (người dùng 2026-12-27).
- Game 19 Xạ Thủ: chơi thử bước 1 rồi duyệt các dòng [Đề xuất] trong GAME-DESIGN (độ trôi của đạn, điểm, số máu trùm, màu).
- Game 20 Dò Mìn: chơi thử bước 1 rồi duyệt các dòng [Đề xuất] trong GAME-DESIGN (màu, số giây, cách tính điểm, tỉ lệ phím đặc biệt, bảng độ khó).
- Game 18 Đẩy Thùng: chơi thử bước 1 rồi duyệt các dòng [Đề xuất] trong GAME-DESIGN (tên EN, màu, số giây, độ tối, số lần lùi).
- Game 17 Đấu Trường: duyệt các dòng [Đề xuất] trong GAME-DESIGN (tên, màu, font, số liệu bảng độ khó, tầm chém, Gã Khổng Lồ mất 2 ô).
- Game 16 Tăng Mê Cung: duyệt các dòng [Đề xuất] trong GAME-DESIGN (tên, đạn sơn, sát thương, luật bắn của địch, bảng độ khó); chơi thử bước 1.
- Nhân vật mở bằng QC cho game 2, 3, 4, 6, 7, 8, 11 (duyệt ảnh màn chờ).
- Mốc mở khóa: người dùng chốt cả bảng 2026-12-26, chỉnh lại sau khi chơi thử (để ý Lăn Bi 60).
- Duyệt chính thức bản GameHost hiện tại.
- Tài liệu còn cũ chưa sửa: `RELEASE-CHECKLIST.md` mục 2 (vẫn ghi đổi `UNLOCK_PHASE` khỏi `'dev'`), `GAMEHOST.md` mục 6 + ghi chú QC khi Chơi lại, `CORE-SCREENS.md` (bản đồ, Lưu tiến trình, Supabase).

## 13. Việc hoãn — ⏰ nhắc lại người dùng

Người dùng yêu cầu 2026-12-12: giữ lại, nhắc khi quay lại phần Core / chuẩn bị phát hành.

- **Nhạc nền Core** (yêu cầu 2026-11-22): kiểu nhạc, phát ở splash + con phố (dừng khi vào game), nguồn/giấy phép.
- **Cải tiến đề xuất 2026-12-12**:
  1. Rủi ro mất dữ liệu (chỉ lưu trên máy, xóa app / đổi máy là mất): cân nhắc sao lưu qua iCloud (quyết định kiến trúc).
  2. Chưa có báo lỗi / số liệu chơi để biết app crash và game nào quá khó (Firebase Crashlytics/Analytics = thêm SDK, cần người dùng quyết; tối thiểu xem crash log TestFlight).
  3. Tự kiểm tra trước build: lệnh tìm API cấm trên native (`\p{`, `normalize`, `Intl`, `toLocaleString`, `localeCompare`) trong `build-ios.sh`; rà 25 chỗ `.active =` trong code game xem có node Graphics không.
  4. Thời gian vào game dài (QC xen giữa + màn tải 3 s + splash 3 s, không miễn người mới): theo dõi tỉ lệ bỏ app, cân nhắc rút màn tải sau QC.
  5. Còn lại cho bản phát hành: Bundle ID chính thức + team trả phí, nhãn tuổi 13+, tạo app trên App Store Connect (người dùng tự làm). Đã xong 2026-12-26: `PrivacyInfo.xcprivacy`, chỉ iPhone, câu ATT Việt / Anh, ảnh chụp, nội dung trang store.
- **Android** (sau iOS).
- **Backend / bảng xếp hạng / top % / đồng bộ** (Supabase): để sau, không làm khi chưa được yêu cầu.
