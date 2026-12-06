# Mẫu thiết kế một game (MixMapG)

> Dùng khi bắt đầu một game mới. Sao chép file này thành `app/assets/games/game-XX/GAME-DESIGN.md` rồi trả lời từng câu.
> Cập nhật: 2026-11-21 (bản 2: tách hình ảnh nhận diện và hình ảnh trong game; thêm âm thanh, độ khó, bối cảnh, chữ song ngữ, kiểm thử).
>
> **Cách trả lời**
> - Ghi câu trả lời ngay dưới mỗi câu, sau dấu `→`. Chưa biết thì ghi `?` để Claude hỏi lại hoặc đề xuất.
> - Câu có dấu ⭐ là **bắt buộc trước khi code** (đủ để làm bản chơi được đầu tiên). Các câu khác trả lời dần.
> - Thứ tự nên làm: **A → B → C** trước, rồi **D–F**, cuối cùng **G–K**.
> - Dòng `ℹ️` là quy định chung đã chốt của MixMapG (không cần trả lời, chỉ để nhớ).

---

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| ⭐ Mã game (id = tên bundle = namespace dịch) | `game-XX` |
| ⭐ Vị trí trên bản đồ (game thứ mấy) | |
| ⭐ Tên game — Tiếng Việt | |
| ⭐ Tên game — English | |
| Tên tạm hay tên chính thức? | |
| Ngày bắt đầu / người phụ trách | |
| Trạng thái | Ý tưởng / Đang làm / Chơi thử / Xong |

---

## A. Ý tưởng & thể loại

1. ⭐ **Ý tưởng một câu**: người chơi làm gì, để đạt gì? (vd "Chạm đúng lúc để chú chim bay qua khe cột")
   →
2. ⭐ **Thể loại**: phản xạ / canh thời điểm / né tránh / endless runner / thả rơi – xếp chồng / puzzle nhanh / nhịp điệu / vật lý / khác...
   →
3. **Cảm xúc muốn tạo ra**: "cay cú muốn chơi lại", căng thẳng, thư giãn rồi dồn dập, buồn cười khi thua...
   →
4. **Game tham khảo**: "giống game X ở điểm..., nhưng khác ở điểm Y". (Chỉ tham khảo lối chơi, **không** lấy tên, nhân vật, hình ảnh của game khác.)
   →
5. **Điểm đặc biệt** của game này so với các game khác trong MixMapG?
   →

ℹ️ Người chơi từ 13 tuổi · không bạo lực · độ khó trung bình · chạm/phản xạ, kiểu thử thách "ức chế, cay cú".

---

## B. Bối cảnh & phong cách hình ảnh

6. **Thế giới / bối cảnh**: diễn ra ở đâu, lúc nào? (vd thành phố đêm, đáy biển, nhà bếp, vũ trụ...)
   →
7. **Nhân vật chính** (nếu có): là ai/cái gì, tính cách, hình dáng.
   →
8. **Có nhiều bối cảnh trong một game không?** (vd đổi nền theo điểm: 0–50 ban ngày, 50–100 hoàng hôn, 100+ ban đêm). Liệt kê từng bối cảnh và lúc chuyển:
   | Bối cảnh | Xuất hiện khi | Khác gì (màu, nền, vật cản...) |
   |---|---|---|
   | | | |
9. **Cốt truyện** (nếu có, 1–3 câu; game ngắn có thể không cần):
   →
10. ⭐ **Phong cách hình ảnh**: phẳng / pixel art / vẽ tay / 3D giả / tối giản hình khối / khác.
    →
11. ⭐ **Bảng màu chủ đạo** (3–5 màu, mã hex). **Màu chính** cũng là màu vùng của game trên bản đồ và màn tải.
    →
12. ⭐ **Phông chữ trong game** (phải có đủ dấu tiếng Việt): ghi **tên font + độ đậm + cỡ** cho từng loại chữ (tiêu đề, nút, chữ thường, số điểm). Bản thiết kế và code **phải dùng cùng font này** (xem CLAUDE.md quy ước 5); file font bản sao nằm trong `games/<id>/fonts/`.
    →

ℹ️ Mỗi game có phong cách riêng, không bắt buộc giống Core. Không dùng chung ảnh/âm thanh với game khác hay với Core. Không được trông như dành cho trẻ nhỏ.

---

## C. Lối chơi (gameplay)

13. ⭐ **Vòng chơi cốt lõi**: hành động lặp đi lặp lại trong vài giây là gì?
    →
14. ⭐ **Điều khiển**: chạm / giữ / vuốt / kéo / nghiêng máy... Một tay hay hai tay? Chạm ở đâu trên màn hình?
    →
15. ⭐ **Hướng màn hình**: dọc hay ngang?
    →
16. ⭐ **Bắt đầu ván**: ván bắt đầu thế nào (chạm để bắt đầu, đếm ngược...)?
    →
17. ⭐ **Kết thúc ván**: thua khi nào? Có thắng không hay chơi vô tận? Có mạng/máu không?
    →
18. ⭐ **Thời lượng một ván**: người mới ~? giây, người giỏi ~? giây.
    →
19. ⭐ **Tính điểm**: điểm đến từ đâu? Có combo, hệ số nhân, điểm thưởng không?
    | Hành động | Điểm |
    |---|---|
    | | |
20. **Vật phẩm / sức mạnh** (nếu có): tên, tác dụng, thời gian, tần suất xuất hiện.
    →
21. **Yếu tố ngẫu nhiên**: phần nào ngẫu nhiên? Có cần đảm bảo "luôn có đường đi được" (công bằng) không?
    →
22. **Vật lý**: trọng lực, va chạm, nảy... hay chỉ di chuyển đơn giản?
    →

---

## D. Độ khó

23. ⭐ **Độ khó tăng theo gì**: thời gian / điểm / số vật đã vượt / theo đợt (level)?
    →
24. ⭐ **Những thông số thay đổi** khi khó dần (tốc độ, khoảng cách, số lượng vật cản, thời gian phản ứng...):
    | Thông số | Lúc đầu | Mỗi lần tăng | Giới hạn tối đa | Tăng khi |
    |---|---|---|---|---|
    | | | | | |
25. **Đường cong độ khó**: tăng đều / tăng theo bậc / có "nghỉ thở" xen giữa / có giới hạn trần?
    →
26. **Mục tiêu cân bằng** (dùng để chỉnh số liệu khi chơi thử):
    - Người mới đạt mốc mở khóa (50 điểm, hoặc mốc khó) sau khoảng **? ván**.
    - Điểm trung bình người chơi bình thường: ~?
    - Điểm của người giỏi: ~?
    →
27. **Cảm giác "suýt nữa"**: game làm gì để người chơi thấy mình thua do lỗi của mình chứ không phải do game ăn gian?
    →
28. **Hướng dẫn lần đầu**: dạy người chơi bằng gì (1 màn ảnh động, chữ ngắn, ván tập)? Chạm để bỏ qua.
    →

---

## E. Hình ảnh — loại 1: **Nhận diện game** (dùng ở các màn hình của Core)

> Những ảnh này Core cần **trước khi nạp game** (bản đồ, modal, xếp hạng...), nên được khai báo trong danh mục game (`GameCatalog.ts`), không nằm trong bundle game.

| # | Hình ảnh | Hiện ở đâu | Kích thước gợi ý | Mô tả / ghi chú |
|---|---|---|---|---|
| E1 | ⭐ **Màu chính** của game (hex) | Vùng trên bản đồ (S2), màn tải (S5), modal M4 | — | |
| E2 | **Biểu tượng game (icon)** | Điểm game trên bản đồ S2, danh sách xếp hạng S3, hồ sơ M11, thông báo M2 | vuông, 256×256 | Hình đơn giản, nhìn rõ ở cỡ nhỏ |
| E3 | **Ảnh bìa (cover)** | Màn tải game S5, modal game đang khóa M4 | ngang 3:2, ~900×600 | Nhân vật + bối cảnh, có thể kèm tên game |
| E4 | **Trang trí vùng bản đồ** | Quanh điểm game trên S2 | tùy | Vài vật nhỏ đặc trưng bối cảnh (vd cây, sóng, sao) |
| E5 | **Tên game dạng logo chữ** (tùy chọn) | Màn tải S5, màn bắt đầu | | Có bản VI và EN nếu chữ khác nhau |
| E6 | Ảnh / video chụp game cho store (để sau) | App Store, Google Play | theo store | Dùng khi cập nhật app có game mới |

Câu hỏi thêm:
29. Icon và ảnh bìa có giữ phong cách của game hay theo phong cách viền đậm của Core?
    →

---

## F. Hình ảnh — loại 2: **Trong game** (nằm trong bundle của game)

> Liệt kê từng ảnh. Bản chơi được đầu tiên dùng **hình khối đơn giản**, ảnh thật làm sau.

| # | Nhóm | Hình ảnh | Số khung hình động (nếu có) | Kích thước | Nguồn (tự vẽ / AI / mua / miễn phí) | Ghi chú |
|---|---|---|---|---|---|---|
| F1 | Nhân vật | vd: nhân vật đứng, chạy, nhảy, thua | | | | |
| F2 | Vật cản / kẻ thù | | | | | |
| F3 | Vật phẩm / điểm thưởng | | | | | |
| F4 | Nền (có thể nhiều lớp chạy chậm/nhanh khác nhau) | theo từng bối cảnh ở câu 8 | | | | |
| F5 | Hiệu ứng | nổ hạt, lóe sáng, rung, chữ "+10"... | | | | |
| F6 | Giao diện game | nút Chơi, Chơi lại, Về bản đồ, ô điểm, thanh máu/thời gian | | | | |
| F7 | Màn bắt đầu | | | | | |
| F8 | Màn hướng dẫn | | | | | |
| F9 | Màn kết quả | | | | | |

Câu hỏi thêm:
30. Ai làm ảnh? Nếu mua/tải: giấy phép có cho dùng thương mại không? (ghi link nguồn)
    →
31. Hình động làm bằng gì: dãy ảnh (sprite sheet), tween di chuyển/xoay/co giãn, hay xương (Spine/DragonBones)?
    →

ℹ️ **Nút tạm dừng của Core** (góc trên bên trái): tùy game, có thể nằm đè lên khung game (vd Bird Jump, Ball Jump) hoặc game chừa vùng riêng — ghi rõ lựa chọn; không đặt chữ/nút quan trọng dưới nút. Luôn chừa **vùng an toàn** (tai thỏ, thanh home).

---

## G. Âm thanh

32. **Nhạc nền**: một bài lặp hay đổi theo bối cảnh / độ khó? Tâm trạng (vui, dồn dập, bí ẩn...)?
    | Bài | Dùng khi | Lặp? | Tâm trạng | Nguồn / giấy phép |
    |---|---|---|---|---|
    | | màn bắt đầu | | | |
    | | trong ván | | | |
    | | màn kết quả (tùy chọn) | | | |
33. **Hiệu ứng âm thanh**:
    | Âm thanh | Phát khi | Nguồn / giấy phép |
    |---|---|---|
    | | chạm / nhảy | |
    | | ghi điểm | |
    | | combo / lên độ khó | |
    | | thua | |
    | | kỷ lục mới | |
    | | bấm nút | |
34. **Rung máy** khi nào (nếu có)?
    →

ℹ️ Game tự phát âm thanh của mình; chỉ đọc trạng thái **Nhạc nền / Hiệu ứng** qua GameHost và phải tắt ngay khi Core báo đổi công tắc. Tạm dừng thì dừng âm thanh.

---

## H. Màn hình & chữ hiển thị

35. ⭐ **Danh sách màn hình của game** (Core đã lo bảng tạm dừng, xác nhận bỏ ván, đếm ngược):
    Màn bắt đầu → (Hướng dẫn lần đầu) → Chơi → Màn kết quả → Chơi lại / Về bản đồ
    → Thêm màn nào khác?
36. **Trên mỗi màn có gì** (điểm, kỷ lục, thời gian, máu, nút...):
    | Màn | Thành phần |
    |---|---|
    | Bắt đầu | tên game, kỷ lục của bạn, nút Chơi |
    | Trong ván | |
    | Kết quả | theo bố cục chung: điểm ván, "Kỷ lục mới!", kỷ lục, tiến độ mở khóa, hạng tạm thời, Chơi lại / Về bản đồ |
37. ⭐ **Bảng chữ song ngữ** — mọi chữ hiện trên màn hình:
    | Khóa | Tiếng Việt | English |
    |---|---|---|
    | `start.play` | Chơi | Play |
    | | | |

ℹ️ Ván **chơi thử** (xem quảng cáo): màn kết quả thay "Chơi lại" bằng "Xem QC chơi thử thêm 1 ván", ẩn tiến độ mở khóa và hạng.

---

## I. Gắn với MixMapG (Core / GameHost)

38. ⭐ **Mốc điểm mở khóa game tiếp theo**: game 1→2 và 2→3 là **50 điểm**; từ game 3 trở đi cần **mốc điểm khó** (vd 200) song song với top 10%. Mốc của game này:
    →
39. **Dữ liệu gửi kèm điểm để chống gian lận**: thời gian chơi (bắt buộc), số lần chạm, số vật đã vượt, độ khó cao nhất đạt được...
    → Điểm tối đa hợp lý mỗi giây khoảng bao nhiêu? (server dùng để phát hiện điểm bất thường)
40. **Lưu trên máy** (qua `ctx.storage`): đã xem hướng dẫn chưa, thống kê, tùy chọn riêng của game...
    →
41. **Game cần thêm lệnh GameHost nào** chưa có? (vd rung máy, chia sẻ điểm, hồi sinh bằng quảng cáo...) — thêm lệnh phải hỏi và duyệt trước.
    →

---

## J. Phạm vi

42. ⭐ **MVP** — tối thiểu để chơi được một ván:
    →
43. **Để sau** — ý hay nhưng chưa làm:
    →
44. **Giới hạn kỹ thuật** cần chú ý (nhiều vật cùng lúc, vật lý nặng, dung lượng ảnh/âm thanh...):
    →

---

## K. Kiểm thử & hoàn thành

45. **Danh sách kiểm tra trước khi coi là xong**:
    - [ ] Chơi được trên Preview cả dọc/ngang đúng hướng đã chọn
    - [ ] Tạm dừng / tiếp tục / chơi lại / về bản đồ đúng (kể cả khi app xuống nền)
    - [ ] Không có chữ/nút quan trọng của game nằm dưới nút tạm dừng góc trên trái, không có gì ngoài vùng an toàn
    - [ ] **Font, cỡ chữ, màu, bố cục giống bản thiết kế** (so ảnh chụp Preview với canvas); không còn chữ nào dùng font hệ thống
    - [ ] Mọi nút (Chơi, Chơi lại, Về bản đồ, Xem QC chơi thử, Cách chơi) **có icon** như thiết kế
    - [ ] Đổi ngôn ngữ VI/EN: mọi chữ đổi theo, không viết cứng
    - [ ] Tắt nhạc nền / hiệu ứng: im lặng đúng
    - [ ] Nộp điểm, kỷ lục mới, mở khóa game kế tiếp đúng mốc
    - [ ] Ván chơi thử: không tính hạng, không mở khóa
    - [ ] Người mới đạt mốc mở khóa sau số ván như mục tiêu ở câu 26
    - [ ] **Icon (`icon.png`, 256 trong suốt) + ảnh bìa (`cover.png`, 3:2) đã có** ở `assets/resources/catalog/<game-id>/`, đã khai báo `icon`, `cover`, `color` trong `GameCatalog.ts` (bỏ `placeholder`)
46. **Người chơi thử** là ai, ghi nhận xét ở đâu?
    →

---

## Thứ tự triển khai (sau khi điền xong các câu ⭐)

1. Chốt file này (ít nhất các câu ⭐).
2. Bản chơi được nhỏ nhất: một scene, vòng chơi cốt lõi, hình khối đơn giản.
3. Điểm, thua/thắng, chơi lại.
4. Màn bắt đầu, hướng dẫn, màn kết quả.
5. Độ khó (theo bảng ở mục D), chơi thử và chỉnh số liệu.
6. Hình ảnh thật (mục E, F), âm thanh (mục G).
7. Nộp điểm, lưu trữ, mở khóa qua GameHost; điền mục nhận diện vào `GameCatalog.ts`.
8. Chạy danh sách kiểm tra mục K.

Mỗi bước phải chạy được trên Preview rồi mới làm bước tiếp.
