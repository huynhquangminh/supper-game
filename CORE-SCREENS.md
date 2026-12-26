# Phác thảo tổng thể khung app (Core) — MixMapG

> Danh sách **màn hình** và **tính năng chung** của Core, không liên quan tới game cụ thể nào.
> Tổng hợp từ `CLAUDE.md` và `CORE-FLOWS.md` (mục 1–9 đã duyệt). Viết 2026-11-15.
> Ký hiệu: **[Đã chốt]** · **[Đề xuất]** = Claude đề xuất, chờ xác nhận · **[Hỏi]** = câu hỏi còn mở.
> Mã màn hình (S…, M…, O…) dùng để gọi tắt khi trao đổi và khi đặt tên scene/prefab.
> **Bản thiết kế giao diện (layout) đã được người dùng duyệt 2026-11-15**: canvas "MixMapG — Màn hình & modal của Core" (https://claude.ai/artifact/TNGsCFn5z33e1qVScpYDiu). Icon game và tên chính thức của app: người dùng công bố sau.

---

## 1. Sơ đồ đi giữa các màn hình

```
[S0 Splash hệ điều hành]
        ↓
[S1 Splash hiệu ứng] ──(mây tách)──→ [S2 BẢN ĐỒ]  ← trang chủ
                                       │
   ├─ lần đầu ────────────────────────→ M1 Nhập tên + giới tính
   ├─ chuông ─────────────────────────→ M2 Thông báo
   ├─ cúp ────────────────────────────→ S3 Xếp hạng (trang)
   ├─ bánh răng ──────────────────────→ M3 Cài đặt ─→ M8 Liên kết TK / M9 Xóa TK
   ├─ chạm avatar ────────────────────→ M11 Hồ sơ ─→ M10 Đổi tên
   ├─ chạm game đang khóa (2 game kế) → M4 Game đang khóa ─(xem QC)─┐
   ├─ chạm game phủ mây ──────────────→ O4 Toast "Sắp mở khóa"      │
   └─ chạm game đã mở ────────────────→ S5 Màn tải game ←───────────┘
                                          ↓ (O1 Xoay máy nếu game ngang)
                                       [S6 Khung chơi game]
                                          ├─ nút tạm dừng / Back / xuống nền → M5 Bảng tạm dừng
                                          │                                    └─ M6 Xác nhận bỏ ván
                                          └─ hết ván → màn kết quả (game làm) → [QC xen giữa?] → S2 / chơi lại
```

---

## 2. Màn hình chính (scene / trang toàn màn hình)

| Mã | Màn hình | Nội dung chính | Hướng |
|---|---|---|---|
| **S0** | Splash hệ điều hành | Ảnh tĩnh nền kem, logo giữa, < 1s. Cấu hình trong bản build native, không phải scene Cocos. **[Đã chốt]** | Dọc |
| **S1** | Splash hiệu ứng | Tên app nảy từng chữ (mỗi chữ một màu, viền đậm), dòng phụ "Bản đồ trò chơi", thanh tải viền đậm. Tối thiểu ~1,5s + chờ sẵn sàng; từ lần 2 ~1s, chạm để bỏ qua. Ngầm: kiểm tra cập nhật (mục 9), tạo tài khoản ẩn danh, đọc dữ liệu máy, gửi hàng đợi điểm. Chuyển cảnh: logo phóng to rồi mờ → mây tách → avatar rơi xuống. **[Đã chốt]** | Dọc |
| **S2** | Bản đồ (trang chủ) | Header (logo + tên · chuông · xếp hạng · cài đặt). Đường đi uốn lượn từ dưới lên, mỗi game một điểm, vùng quanh mang màu riêng game. Trạng thái mỗi điểm: đã mở (hiện hạng chu kỳ 3 ngày) / 2 game khóa kế tiếp (ổ khóa + điều kiện) / phủ mây. Avatar ở game hiện tại. Không có thanh điều hướng dưới. **[Đã chốt]** | Dọc |
| **S3** | Xếp hạng | Danh sách game xếp dọc (hiện tất cả, kể cả chưa mở). Chạm một game → top người chơi + điểm, tối đa 500, tải 50/lần. **[Đã chốt]** · Dòng "Hạng của bạn" ghim cuối, đồng hồ đếm ngược reset, vạch "Top 10%". **[Đề xuất]** · Offline: hiện bản lưu gần nhất + giờ dữ liệu. | Dọc |
| **S5** | Màn tải game | Ảnh bìa + tên game + thanh tải, dùng màu riêng của game (lấy từ danh mục game). Lần đầu lâu hơn, lần sau gần như tức thì. **[Đã chốt]** | Dọc |
| **S6** | Khung chơi game | Vùng chứa game (Asset Bundle) chạy toàn màn hình, header Core ẩn. Core vẽ đè: **nút tạm dừng góc trên trái**, nhãn **"Chơi thử"** khi là ván chơi thử. **[Đã chốt]** | Theo game |

> **[Đã chốt 2026-11-15] Màn kết quả** (cả ván thường lẫn ván chơi thử) do **từng game tự vẽ theo phong cách của game**, nhưng **nội dung và bố cục giống nhau ở mọi game**. Core định nghĩa một **"khung bố cục kết quả"** (danh sách khối thông tin, thứ tự, nút) và đưa dữ liệu qua GameHost; game không dùng chung asset hay prefab với Core.
>
> Khung bố cục kết quả (bản nháp, **[Đề xuất]**), từ trên xuống:
> 1. Điểm ván này (to nhất) + nhãn **"Kỷ lục mới!"** nếu có
> 2. Điểm cao nhất của bạn
> 3. Tiến độ mở khóa: "Còn 12 điểm để mở Game 2" / **"Đã mở khóa Game X!"** (ẩn với ván chơi thử)
> 4. Hạng tạm thời (chỉ khi có mạng, ẩn với ván chơi thử)
> 5. Nút: **Chơi lại** + **Về bản đồ** — ván chơi thử: **Xem QC chơi thử thêm 1 ván** + **Về bản đồ**
>    - Game có hàng nhân vật (người dùng duyệt 2026-12-26): **Chơi lại** (cả hàng, vào ván mới ngay), dưới là 2 nút nửa hàng **Đổi nhân vật** (về màn bắt đầu của game; chữ theo game: Đổi xe, Đổi tàu, Đổi bàn phím) + **Về bản đồ**. Ván chơi thử không có nút này. Game 1 không cần: "Chơi lại" đã về màn chờ có hàng nhân vật.
> 6. Chừa trống góc trên trái (nút tạm dừng của Core)

---

## 3. Modal / bảng nổi (hiện đè lên màn hình)

| Mã | Modal | Nội dung | Đóng được? |
|---|---|---|---|
| **M1** | Nhập tên + giới tính (lần đầu) | Tên 2–16 ký tự, lọc từ xấu, tự gắn mã 4 số. Giới tính không bắt buộc: Nam / Nữ / Khác / Không muốn nói. Nút Lưu. Chạy được cả offline. | Không (lần đầu) |
| **M2** | Thông báo | 10 thông báo gần nhất, chưa đọc in đậm, nút "Đã xem tất cả". Chạm → đi tới chỗ liên quan. Offline xem bản lưu. | Có |
| **M3** | Cài đặt | Ngôn ngữ (VI/EN) · Nhạc nền · Hiệu ứng · Xem QC → 20 phút không QC xen giữa (hiện thời gian còn lại) · Lưu tiến trình (liên kết Apple/Google) · Xóa tài khoản · Chính sách quyền riêng tư · Phiên bản app. | Có |
| **M4** | Game đang khóa | Ảnh bìa, tên, điều kiện + tiến độ ("Top 10% game 3 hoặc 200 điểm — bạn: 154" / "Mở Game 4 trước"), nút "Xem QC để chơi thử 1 ván" với 4 trạng thái: sẵn sàng · cần mạng · hết lượt hôm nay (kèm giờ làm mới) · chưa có QC. | Có |
| **M5** | Bảng tạm dừng | Tiếp tục (→ đếm ngược 3-2-1) · Chơi lại · Về bản đồ · công tắc âm thanh. Quay lại từ nền vẫn đứng ở đây. | Bằng "Tiếp tục" |
| **M6** | Xác nhận chung | Hộp hỏi Có/Không dùng lại nhiều chỗ: "Ván này sẽ không được tính điểm", xác nhận xóa tài khoản... | Có |
| ~~M7~~ | ~~Kết quả ván chơi thử~~ | **Bỏ khỏi Core** (chốt 2026-11-15): game tự vẽ theo khung bố cục kết quả, dựa trên cờ "chơi thử" GameHost đưa. | — |
| **M8** | Liên kết tài khoản | Nút Sign in with Apple, Google; trạng thái đã liên kết. | Có |
| **M9** | Xóa tài khoản | Giải thích mất dữ liệu → xác nhận 2 bước → xóa server + máy → quay về như mới cài. | Có |
| **M10** | Đổi tên | Như M1 nhưng chỉ phần tên, cần mạng. | Có |
| **M11** | Hồ sơ | **Modal** (chốt 2026-11-15), mở khi chạm avatar: avatar, tên `Minh#4821`, nút đổi tên, điểm cao nhất từng game, (sau này) huy hiệu. | Có |
| **M12** | Cập nhật app (từ store) | 2 kiểu: **bắt buộc** (app cũ hơn bản tối thiểu) và **khuyến khích** (có bản mới, có nút "Để sau"). Nút "Cập nhật" mở App Store / Google Play. Xem mục 9. | Bắt buộc: không · Khuyến khích: có |

---

## 4. Lớp phủ / hiệu ứng ngắn (không chặn thao tác lâu)

| Mã | Lớp phủ | Khi nào |
|---|---|---|
| **O1** | "Xoay ngang điện thoại" (~1s) | Vào game chơi ngang, và lúc về bản đồ (xoay lại dọc) |
| **O2** | Đếm ngược 3-2-1 | Sau "Tiếp tục" ở M5 |
| **O3** | Hiệu ứng mở khóa trên bản đồ | Mây tan, ổ khóa vỡ, pháo giấy, avatar chạy dọc đường, nút "Chơi ngay". Nhiều game → lần lượt. Mỗi game chỉ phát 1 lần. |
| **O4** | Toast nhẹ | "Cần kết nối mạng", "Chưa có quảng cáo, thử lại sau", "Sắp mở khóa", bỏ ngang QC... |
| **O5** | Chuyển cảnh | Mây tách (S1→S2), phóng to vào điểm game (S2→S5), thu nhỏ về bản đồ (S6→S2) |
| **O6** | Quảng cáo toàn màn hình | Do SDK quảng cáo vẽ (xen giữa / có thưởng), Core chỉ gọi và nhận kết quả |
| **O7** | Hộp thoại hệ thống | **Thông báo đẩy**: hỏi ngay sau khi người chơi bấm Lưu ở M1 (chốt 2026-11-15). **ATT (iOS)**: hệ thống chỉ hiện 1 lần — thời điểm xem mục 8. Hộp đồng ý quảng cáo (UMP, khu vực châu Âu): kiểm tra khi tích hợp SDK. |

---

## 5. Bộ thành phần giao diện dùng chung của Core (UI kit)

Chỉ dùng trong Core, **game không dùng** (mỗi game có phong cách riêng). Phong cách: viền đen đậm, màu phẳng tươi, cạnh dưới dày như nút nổi.

- Nút nổi (3 cỡ; trạng thái thường / nhấn / mờ / đang tải)
- Nút icon tròn (header, nút tạm dừng) + **chấm đỏ có số**
- Khung modal (tiêu đề, nút đóng, nền tối phía sau, hiệu ứng nảy vào)
- Thẻ (card) viền đậm — dùng cho dòng xếp hạng, thông báo, game trong danh sách
- Công tắc bật/tắt, nút chọn (radio) cho ngôn ngữ / giới tính
- Ô nhập chữ (tên)
- Thanh tải viền đậm (splash, màn tải game)
- Danh sách cuộn có tải thêm theo trang
- Toast
- Avatar người chơi, ổ khóa, đám mây, điểm game trên bản đồ
- Bộ font + bảng màu Core **[Hỏi khi làm]**: font cần có đủ dấu tiếng Việt

---

## 6. Tính năng chung chạy ngầm (Services của Core, không có màn hình riêng)

| Service | Việc làm | Ghi chú |
|---|---|---|
| **Account** | Tạo tài khoản ẩn danh Supabase, tên + mã 4 số, giới tính, liên kết Apple/Google, xóa tài khoản | Tạo được sau nếu lần đầu offline |
| **Storage** | Bọc `sys.localStorage`: điểm cao, cài đặt, thông báo, trạng thái mở khóa, hiệu ứng đã phát, bản xếp hạng lưu | Game không gọi trực tiếp |
| **Sync** | Hàng đợi ván chơi (mã ván duy nhất), gửi theo lô khi mở app / hết ván / có mạng lại; xử lý ván gửi sau khi reset chu kỳ | Không hiện trạng thái thường trực |
| **Unlock** | Xét mốc điểm trên máy (offline), nhận kết quả server (top 10%, xác nhận / khóa lại nếu bất thường) | Server là nguồn đúng |
| **Leaderboard** | Lấy bảng theo game (trang 50), hạng của mình, thời điểm reset chu kỳ 3 ngày (00:00 giờ VN) | Giờ lấy theo server |
| **Notification** | Thông báo trong app (chuông) + thông báo đẩy | Thông báo đẩy: công nghệ chưa chốt (FCM đề xuất) |
| **Ads** | QC xen giữa (3 ván/lần, miễn 2 ván đầu, tôn trọng 20 phút không QC), QC có thưởng (chơi thử 5 lần/game/ngày do server đếm; mua 20 phút không QC) | SDK chưa chốt |
| **Audio** | Âm thanh **của Core** (bản đồ, menu) + lưu cài đặt Nhạc nền / Hiệu ứng. **Game tự phát âm thanh của mình** (phương án A, chốt 2026-11-15), chỉ đọc trạng thái bật/tắt qua GameHost và nhận báo khi người chơi đổi công tắc. | Module game tự quản lý hình ảnh, layer, âm thanh của nó |
| **I18n** | Khóa dịch VI/EN cho mọi chữ, mặc định theo ngôn ngữ máy, đổi trong Cài đặt; mỗi game có bảng dịch riêng trong bundle của nó **[Đề xuất]** | Thư viện/extension: **[Hỏi]** |
| **Game Catalog** | Danh mục game: id, tên (2 thứ tiếng), ảnh bìa, màu vùng, tên bundle, hướng màn hình, điều kiện mở khóa, mốc điểm | Format: **[Hỏi]** |
| **GameHost** | Nạp / chạy / tạm dừng / tiếp tục / thoát game; nhận điểm, lưu tiến độ, xin QC, báo "đang giữa ván hay không", cờ "chơi thử" | Thiết kế lệnh: **[Hỏi]** |
| **Network** | Biết đang có mạng hay không để bật/tắt nút cần mạng | |
| **App lifecycle** | Xuống nền / cuộc gọi → tạm dừng; nút Back Android / vuốt back iOS → M5 | |
| **Orientation** | Đổi dọc ↔ ngang khi vào/thoát game | ⚠️ Cần thử sớm trên native |
| **Analytics / Crash** | Firebase Analytics / Crashlytics | Đề xuất, chưa chốt |

---

## 7. Thứ tự làm (người dùng duyệt 2026-11-21)

Thứ tự: **A → B (game 1) → C → D → E**. Mỗi việc chạy được trên Preview rồi mới làm tiếp.

**Đã xong trước nhóm A**: bước 1 (Storage, I18n, danh mục game, theme), bước 2 (S2 bản đồ vẽ bằng code, logo "Bản đồ gấp", tự co theo chiều cao màn hình).

**Nhóm A – Khung chạy một game** (người dùng duyệt làm hết, 2026-11-21) — **đã code xong 2026-11-21**
- A1 Thiết kế GameHost → `GAMEHOST.md` + `core/scripts/gamehost/GameHost.ts` (**bản đầu, chờ người dùng duyệt chi tiết**).
- A2 S6 khung chơi game + nút tạm dừng, M5 bảng tạm dừng, M6 xác nhận bỏ ván, O2 đếm ngược 3-2-1 (`screens/GameFrame.ts`).
- A3 Game giả `games/game-00-demo` (Asset Bundle, "Chạm nhanh" 20 giây).
- A4 Bản đồ → vào game → nộp điểm → mở khóa → về bản đồ (game 1–5 tạm dùng bundle demo).
- A5 Tự tạm dừng khi app xuống nền, nút Back Android (Esc khi thử trên máy tính).

**Nhóm B – Game 1 thật**: điền GAME-DESIGN.md (người dùng đưa ý tưởng), làm theo từng bước, chỉnh GameHost theo nhu cầu thật.

**Nhóm C – Core offline** (đã code xong 2026-11-21, chờ thử trên Preview): C1 bộ modal chung + toast · C2 M1 nhập tên, M11 hồ sơ, M10 đổi tên · C3 M3 cài đặt (thay nút bánh răng đổi ngôn ngữ tạm) · C4 M4 game đang khóa · C5 O3 hiệu ứng mở khóa · C6 S1 splash, S5 màn tải game, O1 xoay máy.

**Nhóm D – Làm đẹp** (đã code xong 2026-11-21, chờ thử trên Preview): D1 font thật Baloo 2 / Nunito · D2 vùng an toàn (tai thỏ, thanh home) · D3 bản đồ cuộn khi > 5 game.

**Ghi chú khi làm C/D**: các mục cần backend/quảng cáo (chơi thử bằng QC, 20 phút không QC, liên kết tài khoản, chính sách, xóa tài khoản, thông báo, xếp hạng) hiện toast "Tính năng này sẽ có sau". Mã 4 số tạo trên máy, server xác nhận sau. O1 chỉ hiện màn "Xoay ngang"; xoay màn hình thật trên iOS/Android làm ở bước build native. Đổi tên (M10) tạm chạy offline.

**Làm thêm 2026-11-21 (người dùng yêu cầu)**: M2 Thông báo và S3 Xếp hạng (danh sách game + bảng từng game) dựng **đúng layout với dữ liệu mẫu** (`core/scripts/dev/FakeData.ts`, ghi rõ "Dữ liệu mẫu"; riêng "Hạng của bạn" ước tính từ điểm thật). Thay bằng dữ liệu Supabase ở nhóm E. M3 Cài đặt: thêm dòng **Hồ sơ** (trên Lưu tiến trình, mở M11); **Nhạc nền + Hiệu ứng chung 1 hàng** (chỉ icon + công tắc). Thêm game giả 6–8 và hiệu ứng **mây tan** khi lộ game mới. Lệnh thử trên Preview: `?reset`, `?devGame=N`, `?newPlayer`.

**Nhóm E – Để sau**: Supabase (tài khoản, đồng bộ, xếp hạng S3, thông báo M2), quảng cáo + ATT, M8/M9, thông báo đẩy, M12 cập nhật, build iOS.

---

## 8. Câu hỏi khi phác thảo

**Đã chốt 2026-11-15**
- Hồ sơ → **modal** (M11).
- Màn kết quả (kể cả chơi thử) → **game tự vẽ theo phong cách game, bố cục chung** do Core định nghĩa (mục 2).
- Xin quyền **thông báo đẩy** → ngay sau khi nhập tên ở M1.
- Cập nhật app → **chỉ cập nhật từ store**, **không dùng cập nhật nóng** (mục 9).
- Âm thanh → **phương án A**: module game tự quản lý hình ảnh, layer, âm thanh của game đó; Core chỉ đưa trạng thái bật/tắt.
- **ATT (iOS)** (chốt lại 2026-12-12, thay "trước quảng cáo đầu tiên"): lần mở app đầu tiên, **ngay sau khi nhập tên ở M1**, trước khi vào game đầu tiên: form đồng ý của Google (UMP, chỉ EEA/Anh) → màn giải thích của XómGem (`modals/AdConsentModal.ts`, 1 nút "Tiếp tục", không hứa thưởng) → hộp hỏi của iPhone → khởi động AdMob. **Không có mạng thì để dành**, hỏi lại ở lần sau có mạng (mở app, từ game về con phố, app quay lại từ nền); trước đó không xin quảng cáo nào. Thử trên Preview: `?ads=consent`.

**Còn mở**
1. **Trạng thái "đang tải/lỗi" khi server không phản hồi** (khác với offline): dùng chung toast O4 là đủ?
2. Các mục đã nằm sẵn trong danh sách mở của CLAUDE.md: thiết kế GameHost, format danh mục game, thư viện dịch, SDK quảng cáo.

---

## 9. Cập nhật app (chốt 2026-11-15: chỉ qua store)

- **Chỉ cập nhật bằng bản mới trên App Store / Google Play.** **Không dùng cập nhật nóng** (hot update) — tránh rủi ro quy định 4.7/2.5.2 của Apple và không cần server chứa file cập nhật.
- iOS không cho tải bản app mới bên trong app, nên **không có thanh tiến độ trong app**; tiến độ tải nằm trên store.
- Sửa lỗi, chỉnh độ khó, đổi chữ/ảnh, thêm game mới → đều ra bằng bản cập nhật trên store.

**Luồng trong S1 Splash** **[Đề xuất]**
1. Hỏi server (bảng cấu hình trên Supabase): **phiên bản tối thiểu** và **phiên bản mới nhất**.
2. App cũ hơn **bản tối thiểu** → **M12 bắt buộc**: "Cần cập nhật để tiếp tục chơi" + nút Cập nhật (mở store), không đóng được. Chỉ dùng khi bản cũ không còn chạy đúng với server (vd đổi luật, đổi dữ liệu).
3. App cũ hơn **bản mới nhất** nhưng vẫn ≥ bản tối thiểu → **M12 khuyến khích**: "Có bản mới" + Cập nhật / Để sau. Hiện tối đa 1 lần mỗi ngày, sau khi vào bản đồ (không chặn splash).
4. Offline / lỗi mạng → bỏ qua, vào bản đồ bình thường (vẫn chơi được game đã mở).
