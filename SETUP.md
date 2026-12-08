# SETUP — Lấy code XómGem từ GitHub về và build ra game

Hướng dẫn cho người mới clone repo: cài công cụ, mở project, chạy thử trên trình duyệt, rồi build ra iPhone.

> Repo: https://github.com/huynhquangminh/supper-game
> App: **XómGem** — một app Cocos Creator chứa nhiều mini game (mỗi game là một Asset Bundle).
> Thư mục và project vẫn tên `SupperGame` / `app`, đừng đổi.

---

## 1. Cần chuẩn bị gì

| Thứ cần có | Phiên bản | Ghi chú |
|---|---|---|
| Máy Mac | Apple Silicon (M1/M2…) hoặc Intel | Chỉ cần Mac nếu build iOS. Chạy thử trên trình duyệt thì Windows cũng được. |
| **Cocos Dashboard** | bản mới nhất | https://www.cocos.com/en/creator-download |
| **Cocos Creator** | **đúng 3.8.8** | Cài qua Cocos Dashboard. Bản khác (3.8.x khác, 3.9…) có thể làm hỏng file `.meta` / scene. |
| Git | bất kỳ | Trên Mac nên dùng `/usr/bin/git`. |
| **Xcode** | **đúng 26.3** | Chỉ để build iOS. Xcode **26.5 trở lên lỗi biên dịch** engine Cocos 3.8.8 (`enoki/half.h`). Cần macOS Sequoia 15.6+ hoặc Tahoe 26. |
| Tài khoản Apple | Apple ID miễn phí là chạy được trên máy mình (app hết hạn sau 7 ngày) | TestFlight / App Store cần tài khoản Apple Developer trả phí. |
| Python 3 (không bắt buộc) | 3.9+ | Chỉ cần khi muốn vẽ lại hình / tổng hợp lại âm thanh trong `art-src/`. |

Không cần Node, npm hay `npm install`: project không có thư viện ngoài, Cocos Creator tự biên dịch TypeScript.

---

## 2. Lấy code về

```bash
git clone https://github.com/huynhquangminh/supper-game.git SupperGame
cd SupperGame
```

Lần clone đầu hơi lâu (~40 MB SDK quảng cáo Google nằm trong `app/native/engine/ios/libs/`).

Cấu trúc chính:

```
SupperGame/
├── app/                      # Project Cocos Creator 3.8.8 (mở thư mục này)
│   ├── assets/core/          # Khung app: splash, con phố, cài đặt, quảng cáo, GameHost…
│   ├── assets/games/game-XX/ # Mỗi game một Asset Bundle (+ GAME-DESIGN.md)
│   ├── assets/resources/     # Font, icon, ảnh bìa, âm thanh dùng chung của Core
│   ├── native/engine/ios/    # Cấu hình iOS giữ qua các lần build (Info.plist, icon, AdMob)
│   └── settings/             # Cài đặt project (có commit)
├── art-src/                  # File gốc hình + âm thanh (script Python sinh ra PNG/WAV)
├── tools/                    # build-ios.sh, ios-build.json, https-preview.sh
├── CLAUDE.md                 # Tài liệu tổng hợp mọi quyết định của dự án
├── BUILD-IOS.md              # Chi tiết build iPhone + TestFlight
└── RELEASE-CHECKLIST.md      # Việc phải làm trước mỗi lần build / phát hành
```

Các thư mục `app/library/`, `app/temp/`, `app/build/`, `app/profiles/`, `app/local/` **không có trong git**: Cocos tự tạo lại khi mở project.

---

## 3. Mở project lần đầu

1. Mở **Cocos Dashboard** → đăng nhập tài khoản Cocos (miễn phí).
2. Tab **Installs**: cài **Cocos Creator 3.8.8**.
3. Tab **Projects** → **Add** (hoặc Import) → chọn thư mục **`SupperGame/app`** (không phải `SupperGame`).
4. Mở project. Lần đầu Cocos nhập lại toàn bộ tài nguyên (vài phút, tạo `app/library/`). Chờ thanh tiến độ góc dưới chạy xong.
5. Nếu Cocos hỏi nâng cấp project sang bản khác: **chọn không**, quay lại dùng 3.8.8.

Scene khởi động: **`assets/core/Map.scene`** (mở bằng cách nhấp đúp trong cửa sổ Assets).

---

## 4. Chạy thử trên trình duyệt (Preview)

1. Mở `assets/core/Map.scene`.
2. Thanh trên cùng: chọn **Browser** → bấm **▶ Preview**. Trình duyệt mở `http://localhost:7456`.
3. Nên bật chế độ giả lập điện thoại dọc trong DevTools (app chỉ chạy dọc).

### Lệnh thử thêm vào địa chỉ

| Lệnh | Tác dụng |
|---|---|
| `?reset` | Xóa sạch dữ liệu lưu trên máy (như người chơi mới) |
| `?devGame=N` | Mở khóa tới game N |
| `?play=N` | Mở khóa tới game N và vào thẳng game đó sau splash |
| `?newPlayer` | Hỏi lại tên người chơi |
| `?ads=fail\|off\|reset\|privacy` | Thử các trường hợp quảng cáo |
| `?update=optional\|forced` | Thử hộp thoại cập nhật |
| `?figure=A\|C\|random` | Đổi nhân vật trên con phố |

Ví dụ: `http://localhost:7456/?play=5`. Mỗi game còn có lệnh riêng (ghi trong `CLAUDE.md` và `GAME-DESIGN.md` của game).

Trong app: **Cài đặt → Chế độ nhà phát triển** bật lên thì mọi game đều mở và không thua (để thử các cấp khó).

### Thử trên điện thoại qua HTTPS (không bắt buộc)

Game 8 (Lăn Bi) cần cảm biến nghiêng, mà iPhone chỉ cho đọc cảm biến qua HTTPS:

```bash
bash tools/https-preview.sh        # cổng Preview mặc định 7456
```

Script tự tải `cloudflared` (bản Mac arm64) vào `tools/bin/` và in ra địa chỉ `https://….trycloudflare.com` để mở trên điện thoại. Ctrl+C để tắt.

---

## 5. Build ra iPhone

> Chi tiết hơn (TestFlight, lỗi hay gặp): xem `BUILD-IOS.md`.

### 5.1 Chuẩn bị một lần

1. Cài **Xcode 26.3** (tải `.xip` ở https://developer.apple.com/download/all), mở một lần, cài iOS platform.
2. Terminal: `sudo xcode-select -s /Applications/Xcode.app`
3. Xcode → Settings → **Accounts** → thêm Apple ID của bạn.
4. iPhone: cắm cáp → **Tin cậy** → Cài đặt → Quyền riêng tư & Bảo mật → bật **Chế độ nhà phát triển**.

### 5.2 Đổi sang Team và Bundle ID của bạn

File `tools/ios-build.json` đang chứa Team và Bundle ID của chủ repo, **người khác ký không được**. Sửa 2 dòng:

```json
"packageName": "com.<ten-ban>.xomgem.dev",
"developerTeam": "<TEAM_ID_CUA_BAN>"
```

- Team ID: Xcode → Settings → Accounts → chọn tài khoản → xem cột Team; hoặc https://developer.apple.com/account → Membership.
- Bundle ID phải là duy nhất trên toàn Apple, nên đặt theo tên bạn.
- Đừng commit 2 thay đổi này ngược lên repo chung (hoặc thống nhất với chủ repo trước).

### 5.3 Tạo project Xcode từ Cocos

**Cách 1 — dòng lệnh (khuyên dùng):**

```bash
bash tools/build-ios.sh
```

Script gọi Cocos Creator ở `/Applications/Cocos/Creator/3.8.8/CocosCreator.app` (nếu bạn cài chỗ khác thì sửa đường dẫn trong script). Thấy `✅ Build OK` là xong; kết quả ở `app/build/ios/proj/XomGem.xcodeproj`.

**Cách 2 — trong Cocos Creator:** menu **Project → Build** (⇧⌘B) → New Build Task → Platform **iOS**, Start Scene `db://assets/core/Map.scene`, Orientation chỉ **Portrait**, Target iOS **15.0**, Render Backend **Metal**, Bundle ID + Team như mục 5.2 → **Build**.

### 5.4 Chạy trên iPhone

1. Mở `app/build/ios/proj/XomGem.xcodeproj` bằng Xcode.
2. Target app → **Signing & Capabilities** → bật *Automatically manage signing* → chọn Team của bạn.
3. Thanh trên cùng chọn iPhone của bạn → **▶ Run** (⌘R). Lần đầu biên dịch engine mất 5–10 phút.
4. Ký bằng Apple ID miễn phí: trên iPhone vào Cài đặt → Cài đặt chung → **Quản lý VPN & thiết bị** → tin cậy tài khoản của bạn. App tự hết hạn sau 7 ngày, chỉ cần Run lại.

Xem log app khi chạy trên máy thật:

```bash
xcrun devicectl list devices
xcrun devicectl device process launch --console --terminate-existing <bundle-id> --device <device-id>
```

### 5.5 Lưu ý về quảng cáo (AdMob)

- SDK Google Mobile Ads 13.13.0 đã nằm sẵn trong `app/native/engine/ios/libs/`, không cần tải thêm. Nếu thư mục này thiếu, app vẫn build được, chỉ không có quảng cáo.
- Bản dev dùng **mã quảng cáo thử của Google** (`ADS_USE_TEST_IDS = true` trong `app/assets/core/scripts/config/AdConfig.ts`), quảng cáo hiện nhãn "Test Ad". **Đừng đổi sang mã thật** khi build để thử, và không bấm vào quảng cáo thật của chính app.
- `Info.plist` chứa mã app AdMob thật của XómGem; muốn tách riêng thì đổi `GADApplicationIdentifier` sang mã app thử của Google `ca-app-pub-3940256099942544~1458002511`.

---

## 6. Làm việc với code

- **Cocos Creator 3.x**: import mọi thứ từ `'cc'`, không dùng API 2.x (`cc.*`, `node.x`, `node.opacity`, `runAction`…).
- Giao diện Core và phần lớn game **vẽ bằng code** (`Graphics` + `Label`), gần như không có prefab.
- Mỗi game chỉ nói chuyện với Core qua `app/assets/core/scripts/gamehost/GameHost.ts` (xem `GAMEHOST.md`). Game không import code/asset của game khác.
- Mọi chữ hiển thị đi qua khóa dịch Việt – Anh (`I18nService`), không viết cứng.
- ⚠️ Bản iPhone chạy V8 **không có dữ liệu Unicode/ICU**: cấm `\p{L}` trong regex, `String.normalize()`, `Intl.*`, `toLocaleString`, `localeCompare`. Preview trên trình duyệt không phát hiện được lỗi này → sửa code xong nên build iOS chạy thử.
- Đọc `CLAUDE.md` để biết toàn bộ quy ước và quyết định đã chốt; `GAME-DESIGN-TEMPLATE.md` khi làm game mới.

### Sinh lại hình / âm thanh (không bắt buộc)

PNG, WAV trong `app/assets/` đã được commit sẵn. Chỉ khi sửa file gốc trong `art-src/` mới cần chạy lại script:

```bash
python3 -m pip install pillow cairosvg fonttools
python3 art-src/game-05/gen.py     # ví dụ: icon + ảnh bìa game 5
python3 art-src/game-05/sfx.py     # ví dụ: âm thanh game 5
```

(`cairosvg` cần thư viện Cairo: `brew install cairo` trên Mac.)

---

## 7. Lỗi hay gặp

| Lỗi | Cách xử lý |
|---|---|
| Cocos báo project tạo bằng bản khác / đòi nâng cấp | Mở bằng đúng **Cocos Creator 3.8.8**. |
| Mở project thấy thiếu asset, scene trống | Chờ Cocos nhập xong tài nguyên lần đầu; nếu vẫn lỗi, tắt Cocos, xóa `app/library/` và `app/temp/` rồi mở lại. |
| `tools/build-ios.sh` báo không tìm thấy CocosCreator | Sửa đường dẫn Cocos Creator trong script cho đúng chỗ bạn cài. |
| `enoki/half.h ... cannot be specialized` | Xcode quá mới → dùng **Xcode 26.3** (`sudo xcode-select -s …`). |
| `No account for team "472DH7APG8"` / lỗi Signing | Chưa đổi Team + Bundle ID (mục 5.2) hoặc chưa chọn Team trong Xcode. |
| Màn hình đen sau logo Cocos trên iPhone | Thường do code dùng API Unicode/Intl (mục 6). Xem log bằng `xcrun devicectl …`. |
| iPhone báo "Untrusted Developer" | Cài đặt → Cài đặt chung → Quản lý VPN & thiết bị → tin cậy. |
| Không thấy "Chế độ nhà phát triển" trên iPhone | Cắm máy và mở Xcode một lần, mục này mới hiện. |
| Lăn Bi không nghiêng được trên điện thoại | Preview phải chạy qua HTTPS (`tools/https-preview.sh`); bản build native thì không cần. |

---

## 8. Android

Chưa làm. Dự án ra iOS trước; Android sẽ có hướng dẫn riêng sau.
