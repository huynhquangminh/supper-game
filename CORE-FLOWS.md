# Kịch bản thao tác của Core (MixMapG)

> Kịch bản từng thao tác trong phần khung app (Core), viết trước khi làm từng game.
> Ký hiệu: **[Người dùng]** = người dùng đã mô tả · **[Đề xuất]** = Claude đề xuất, chờ xác nhận · **[Hỏi]** = câu hỏi còn mở.
> Cập nhật: 2026-11-15 (thêm và chốt mục 6–9).

## 1. Mở app lần đầu

1. **[Người dùng]** Mở app → màn hình khởi động (splash) → tải xong → vào bản đồ game.
   - Splash theo mục "Màn hình mở app" trong `CLAUDE.md` (splash hệ điều hành → splash có hiệu ứng → mây tách ra lộ bản đồ).
   - **[Đề xuất]** Splash ngầm tạo **tài khoản ẩn danh** trên Supabase (nếu chưa có). Mất mạng thì vẫn vào được bản đồ, tài khoản tạo sau khi có mạng.
2. **[Người dùng]** Trên bản đồ hiện **modal nhập tên người chơi + chọn giới tính** → bấm **Lưu** → đóng modal, bản đồ hiện đầy đủ.
   - **[Người dùng, chốt 2026-11-14]** **Bỏ câu hỏi tuổi**, thay bằng **giới tính**, chỉ để lấy thông tin thống kê (không dùng cho quảng cáo).
   - **[Đề xuất]** Giới tính **không bắt buộc**: Nam / Nữ / Khác / Không muốn nói (store không cho bắt buộc nhập thông tin cá nhân không cần cho chức năng chính). Phải khai báo trong mục quyền riêng tư trên store.
   - **[Đề xuất]** Modal này **không đóng được** khi chưa nhập tên (lần đầu). Chỉ hiện 1 lần.
   - **[Đề xuất]** Tên: 2–16 ký tự, lọc từ ngữ xấu, hệ thống tự gắn mã 4 số (vd `Minh#4821`) để không trùng.

## 2. Màn hình bản đồ (screen 1)

- **[Người dùng]** Header có 3 icon: **thông báo · xếp hạng · cài đặt**.
- **[Đề xuất]** Icon thông báo có **chấm đỏ + số** thông báo chưa đọc.
- **[Đề xuất]** Chạm **game đã mở** → vào game. Chạm **game đang khóa** → modal: điều kiện mở khóa + nút "Xem quảng cáo để chơi thử 1 ván".
- **[Đề xuất]** Chạm **avatar** → trang hồ sơ (tên, đổi tên, điểm cao nhất từng game).

## 3. Thông báo

- **[Người dùng]** Bấm icon thông báo → modal hiện **10 thông báo gần nhất** + nút **"Đã xem tất cả"**.
- **[Đề xuất]** Loại thông báo: đồng bộ điểm xong, mở khóa game mới, thay đổi hạng (lọt/rớt khỏi top 10%), bảng xếp hạng sắp reset, game mới ra mắt.
- **[Đề xuất]** Thông báo chưa đọc in đậm; chạm một thông báo → đi tới chỗ liên quan (vd chạm "Mở khóa game 3" → bản đồ cuộn tới game 3).
- **[Đề xuất]** Khi offline vẫn xem được thông báo đã lưu trên máy.

## 4. Xếp hạng

- **[Người dùng]** Bấm icon xếp hạng → **chuyển sang trang xếp hạng** (không phải modal).
- **[Người dùng]** Danh sách các game **xếp dọc**; bấm vào một game → hiện **top người chơi kèm điểm**, cuộn để xem thêm, tối đa **500** người (người dùng chốt 2026-11-14: không cho xem nhiều hơn). Bấm game khác → hiện tương tự.
- **[Đề xuất]** Tải theo trang 50 người mỗi lần khi cuộn (nhẹ máy, nhẹ server).
- **[Đề xuất]** **Dòng "Hạng của bạn" luôn ghim** ở cuối màn hình, kể cả khi bạn ngoài top 500.
- **[Đề xuất]** Hiện **đồng hồ đếm ngược tới lúc reset** (chu kỳ 3 ngày) và **vạch "Top 10%"** trong danh sách để người chơi biết cần lên hạng nào để mở game sau.
- **[Người dùng, chốt 2026-11-14]** Trang xếp hạng hiện **tất cả game như nhau**, kể cả game người chơi chưa mở khóa (không làm mờ, không ẩn). **Chỉ làm mờ game chưa mở trên bản đồ.**

## 5. Cài đặt

- **[Người dùng]** Bấm icon cài đặt → **modal cài đặt** gồm:
  - Chọn **ngôn ngữ** (Tiếng Việt / English).
  - **Bật/tắt âm thanh**.
  - **Xem quảng cáo để không bị hiện quảng cáo khi đang chơi** trong **20 phút** (người dùng chốt 2026-11-15): xem hết 1 quảng cáo có thưởng → tắt quảng cáo xen giữa trong 20 phút. Quảng cáo có thưởng (chơi thử) vẫn dùng được bình thường.
- **[Đề xuất]** Tách âm thanh thành **Nhạc nền** và **Hiệu ứng** (2 công tắc).
- **[Đề xuất]** Hiện thời gian còn lại của chế độ không quảng cáo (vd "Còn 12:30").
- **[Bắt buộc theo quy định store]** Thêm:
  - **Lưu tiến trình**: liên kết tài khoản **Apple** và **Google** (có Google thì bắt buộc có Sign in with Apple).
  - **Xóa tài khoản** (bắt buộc với app cho tạo tài khoản).
  - Link **Chính sách quyền riêng tư**.
- **[Đề xuất]** Hiện phiên bản app ở cuối modal.

## Lưu ý về tuổi / giới tính

- Đã chốt **bỏ câu hỏi tuổi** (tránh trường hợp biết người chơi dưới 13 tuổi thì phải áp dụng quy định cho trẻ em).
- Giới tính là dữ liệu cá nhân: không bắt buộc, có lựa chọn "Không muốn nói", khai báo trong chính sách quyền riêng tư; xóa cùng tài khoản.

## 6. Vào game và thoát game

> Mục 6–9 do Claude đề xuất (2026-11-15). **Mục 6 và 7: người dùng đã đồng ý (2026-11-15)**, kể cả các đề xuất của Claude trong đó (quảng cáo xen giữa 3 ván/lần, mở khóa top 10% xét ngay khi nộp điểm). **Mục 8 và 9: người dùng đã chốt (2026-11-15).** Toàn bộ mục 1–9 đã duyệt.

**Vào game**
1. Chạm một game đã mở trên bản đồ → hiệu ứng phóng to vào điểm game đó.
2. **Màn tải game**: ảnh bìa + tên game + thanh tải, dùng màu riêng của game. Lần đầu tải lâu hơn, các lần sau gần như tức thì.
3. Game chơi **màn hình ngang** → hiện biểu tượng "Xoay ngang điện thoại" khoảng 1 giây rồi chuyển hướng.
4. **Màn bắt đầu của game** (game tự làm): tên game, điểm cao nhất của bạn, nút **Chơi**. Lần chơi đầu tiên có **1 màn hướng dẫn ngắn**, chạm để bỏ qua.

**Trong ván**
- Nút tạm dừng ở góc trên bên trái (của Core). Bảng tạm dừng:
  - **Tiếp tục** → đếm ngược 3-2-1 rồi mới chơi tiếp (để người chơi kịp chuẩn bị).
  - **Chơi lại** → nếu ván đang dở thì hỏi xác nhận "Ván này sẽ không được tính điểm".
  - **Về bản đồ** → hỏi xác nhận tương tự.
  - Công tắc âm thanh.
- Nút Back Android / vuốt quay lại iOS → mở bảng tạm dừng.
- App xuống nền, có cuộc gọi → tự tạm dừng. Quay lại app thì **vẫn đứng ở bảng tạm dừng**, không tự chạy tiếp.

**Kết thúc ván**
- Màn kết quả (game tự làm, theo mẫu chung): **điểm ván này**, **"Kỷ lục mới!"** nếu có, **tiến độ tới mốc mở khóa** (vd "Còn 12 điểm để mở Game 2"), hạng tạm thời nếu đang có mạng.
- Nút: **Chơi lại** / **Đổi nhân vật** (game có hàng nhân vật, trừ game 1; về màn bắt đầu của game) / **Về bản đồ**.
- Điểm được **lưu vào máy ngay** khi hết ván, rồi đồng bộ ngầm (xem mục 9).
- ⚠️ **Đã đổi 2026-12-15**: QC xen giữa sau mỗi 3–5 ván (ngẫu nhiên), hiện khi rời màn kết quả; không còn QC lúc vào game; thẻ "20 phút không QC" tạm ẩn. Luật đang đúng: `CLAUDE.md` mục 6. Đoạn dưới là luật cũ.
- **Quảng cáo xen giữa** (toàn màn hình, bỏ qua được) — **đổi luật (người dùng 2026-12-05)**: hiện **mỗi lần vào game từ trang chủ (con phố)**: chạm gian → quảng cáo → tắt quảng cáo → vào game. **Chơi lại / Về bản đồ không hiện quảng cáo**, không bao giờ giữa ván. Người dùng đồng ý 2026-12-05: ~~miễn 2 lần vào game đầu tiên của người mới~~ (bỏ 2026-12-05: lần vào đầu tiên cũng có quảng cáo), không hiện trong thời gian "không quảng cáo", không hiện khi vào ván chơi thử (đã xem quảng cáo có thưởng), không tải được quảng cáo thì vào game luôn. Code: `services/AdsService.ts` (`ads.beforeGame`), gọi từ `MapScreen.enterGame`.
  - ~~Tần suất: 3 ván hiện 1 quảng cáo, chỉ sau khi bấm Chơi lại / Về bản đồ~~ (luật cũ 2026-11-15, bỏ 2026-12-05).
- Về bản đồ → hiệu ứng thu nhỏ, avatar đứng ở game vừa chơi. Nếu vừa mở khóa game mới → chạy tiếp mục 7.

## 7. Mở khóa game mới

**Khi nào mở**
- **Theo mốc điểm** (game 2, 3 và mốc điểm khó từ game 4): máy tự xét **ngay khi hết ván** nếu đang có mạng; server xác nhận lại khi đồng bộ.
  - **[Người dùng, chốt 2026-12-15] Mở khóa cần có mạng.** Đạt mốc khi offline → kỷ lục vẫn lưu, game kế tiếp **được giữ** (chưa mở); màn kết quả ghi "Đạt mốc! Kết nối mạng để mở khóa {game}". Có mạng lại (hoặc lần mở app sau có mạng) → tự mở và phát hiệu ứng mở khóa như bình thường.
- **Theo top 10%** (từ game 4): chỉ server xét được.
  - Xét **ngay khi nộp điểm**: lúc đó đang trong top 10% là mở luôn, game đã mở thì giữ mãi (đã đồng ý). Lưu ý: đầu chu kỳ ít người chơi nên dễ lọt top hơn — theo dõi trên dashboard.

**Khi mở khóa xảy ra**
1. Màn kết quả hiện ngay **"Đã mở khóa Game X!"** (nếu mở trong lúc chơi).
2. Về bản đồ: bản đồ cuộn tới game mới → **mây tan, ổ khóa vỡ, pháo giấy** → avatar **chạy dọc đường** từ game cũ sang game mới → hiện nút **"Chơi ngay"**.
3. Thêm 1 thông báo vào chuông.
4. Nếu mở khóa xảy ra lúc **người chơi không mở app** (server xét): lần mở app sau, ngay sau splash sẽ phát hiệu ứng mở khóa trên bản đồ. Thêm **thông báo đẩy** ra màn hình điện thoại nếu người chơi cho phép.
5. Mở nhiều game cùng lúc → phát hiệu ứng **lần lượt từng game**.
6. Hiệu ứng mỗi game **chỉ phát 1 lần** (máy nhớ đã phát).

## 8. Xem quảng cáo để chơi thử game đang khóa

1. **[Người dùng, chốt 2026-11-15]** Trên bản đồ, **2 game tiếp theo** sau game cao nhất đã mở hiện **rõ, có ổ khóa, không bị mây che**. Ví dụ đang ở game 3 → thấy game 4 và game 5 bị khóa; từ game 6 trở đi mới phủ mây.
2. Chạm một trong 2 game đang khóa đó → modal: ảnh bìa, tên game, **điều kiện mở khóa + tiến độ hiện tại** (vd "Top 10% game 3 hoặc 200 điểm — bạn: 154"; game thứ 2 thì ghi "Mở Game 4 trước"), nút **"Xem quảng cáo để chơi thử 1 ván"**, nút đóng.
   - **[Người dùng, chốt 2026-11-15]** Cả **2 game** đang khóa đều chơi thử được. Game phủ mây chạm vào chỉ hiện "Sắp mở khóa".
3. **Cần có mạng**. Offline → nút mờ, ghi "Cần kết nối mạng".
4. Xem **hết** quảng cáo có thưởng → vào game, góc màn hình có nhãn **"Chơi thử"**. Bỏ ngang quảng cáo → không được chơi, báo nhẹ.
5. Không tải được quảng cáo → báo "Chưa có quảng cáo, thử lại sau".
6. Hết ván chơi thử → màn kết quả có **"Xem quảng cáo chơi thử thêm 1 ván"** và **"Về bản đồ"** (không có "Chơi lại" miễn phí).
7. **[Người dùng, chốt 2026-11-15]** **Ván chơi thử không lên bảng xếp hạng và không tính mở khóa**, chỉ để trải nghiệm game. Vẫn hiện điểm để người chơi biết trình độ.
8. Thời gian "không quảng cáo" **không chặn** quảng cáo có thưởng, vì người chơi chủ động bấm xem.
9. **[Người dùng, chốt 2026-11-15]** Giới hạn **5 lần chơi thử / game / ngày**. Hết lượt → nút đổi thành "Hết lượt chơi thử hôm nay" (kèm giờ làm mới). Lượt **làm mới lúc 00:00 giờ VN**; **server đếm lượt** (không chỉ đếm trên máy) để tránh gian lận bằng cách chỉnh giờ điện thoại (người dùng đồng ý 2026-11-15).

## 9. Mất mạng và có mạng trở lại

**Khi offline vẫn làm được**
- Chơi mọi game đã mở; xem điểm cao nhất của mình.
- ~~Mở khóa bằng mốc điểm~~ → **đổi 2026-12-15**: đạt mốc khi offline chỉ được **giữ**, có mạng mới mở (mục 7).
- Xem thông báo đã lưu; đổi cài đặt (ngôn ngữ, âm thanh).

**Khi offline không làm được**
- Bảng xếp hạng: hiện **bản đã lưu gần nhất** kèm dòng "Dữ liệu lúc 14:32 — đang offline".
- Xem quảng cáo (chơi thử, mua thời gian không quảng cáo), liên kết tài khoản, đổi tên, xóa tài khoản.
- Đúng như đã chốt: **không hiện trạng thái mạng/đồng bộ thường trực**. Chỉ khi người chơi bấm vào tính năng cần mạng mới báo nhẹ "Cần kết nối mạng".
- **[Người dùng, chốt 2026-12-15] Modal M13 "Bạn đang offline"**: **1 lần mỗi lần mở app**, lần đầu con phố rảnh mà máy offline (sau splash / từ game về / app quay lại): vẫn chơi được game đã mở; cần mạng để mở khóa game mới; đạt mốc khi offline được giữ lại. Code: `NetworkService` (kiểm tra mạng 2 s/lần, báo khi có mạng lại), `modals/OfflineModal.ts`, `progress.recordScore(..., canUnlock)` / `unlockHeld()`. Thử trên Preview: `?offline` (cả phiên) hoặc `?offline=30` (30 giây đầu).

**Đồng bộ**
1. Mỗi ván kết thúc được ghi vào **hàng đợi trên máy**: mã ván (duy nhất), game, điểm, thời gian chơi, thời điểm chơi.
2. Gửi lên server **theo lô** khi: mở app, kết thúc ván, có mạng trở lại.
3. Gửi thành công → xóa khỏi hàng đợi. Nhờ mã ván, gửi trùng cũng không bị tính 2 lần.
4. Đồng bộ xong → **chuông thông báo**: "Đã đồng bộ 5 ván", kèm kết quả nếu có (lên hạng, mở khóa).
5. **Ván chơi offline nhưng gửi lên sau khi bảng xếp hạng đã reset** → vẫn tính cho kỷ lục cá nhân và mốc điểm mở khóa, **không** vào bảng xếp hạng của chu kỳ cũ hay chu kỳ mới.
6. Server là **nguồn đúng** cho mở khóa và xếp hạng; máy là nguồn đúng cho cài đặt.
7. Mở khóa bằng mốc điểm offline mà server phát hiện **điểm bất thường** (vd điểm quá cao so với thời gian chơi) → khóa lại game đó + thông báo. Hiếm khi xảy ra với người chơi thật.
8. **Lần đầu cài app mà không có mạng**: vẫn nhập tên và chơi; tài khoản ẩn danh được tạo ngay khi có mạng, rồi gửi tên + các ván đã chơi lên.
