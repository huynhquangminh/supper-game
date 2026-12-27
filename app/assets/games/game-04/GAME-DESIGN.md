# GAME-DESIGN — game-04 · Tí Rơi Tháp
> **Tên chốt (người dùng 2026-12-15): Tí Rơi Tháp · Tower Drop**. Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-22 · Bản 2–3: 2026-11-22 (hồi sinh, trái tim, độ dài thanh, thanh gai, độ khó, cây bẫy ruồi).
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất, chờ duyệt · `?` = chưa trả lời.
> Thiết kế hình: canvas "Tí Rơi Tháp — Bộ đối tượng pixel art" (https://claude.ai/artifact/7Urcb5Ko6ACcJvKcdmP6qk). File vẽ gốc: `art-src/game-04/` (`sprites.py`, `build.py`, `build2.py`).
> ⚠️ **Không dùng nhân vật, hình, tên của game khác** (người dùng từng làm bản demo với nhân vật Mario; game này chỉ giữ lối chơi, toàn bộ hình ảnh là của riêng MixMapG).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| ⭐ Mã game | `game-04` |
| ⭐ Vị trí trên bản đồ | **Thứ 9 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-04`) |
| ⭐ Tên game — Tiếng Việt | Tí Rơi Tháp **[ND]** |
| ⭐ Tên game — English | Tower Drop **[ND]** |
| Tên tạm hay chính thức? | ? |
| Trạng thái | Đang làm — bước 1 đã code (đủ lối chơi, độ khó cố định để chơi thử); đã có font riêng Be Vietnam Pro + Press Start 2P (câu 12); nền chưa đổi theo bối cảnh mượt hơn |

## A. Ý tưởng & thể loại

1. ⭐ **Ý tưởng một câu** → Các thanh liên tục trôi từ dưới lên; kéo ngón tay để Tí Bánh Răng đi qua lại, rơi xuống thanh bên dưới để không bị đẩy vào hàng cọc ở mép trên. **[ND]**
2. ⭐ **Thể loại** → Phản xạ, né tránh, "rơi xuống tháp" vô tận. **[ND]**
3. **Cảm xúc** → Căng dần khi thanh trôi nhanh; 3 mạng để không nản quá sớm. **[ND]**
4. **Game tham khảo** → Kiểu game "thanh trôi lên, nhân vật rơi xuống" (bản demo cũ của người dùng). Chỉ giữ lối chơi; nhân vật, hình, âm thanh tự làm.
5. **Điểm đặc biệt** → Lối chơi kéo tay duy nhất trong MixMapG (các game trước chỉ chạm); 3 mạng; 3 bối cảnh đổi theo điểm.

## B. Bối cảnh & phong cách hình ảnh

6. **Bối cảnh** → Bên trong một tòa tháp đồng hồ, Tí rơi dần từ xưởng xuống hầm. **[Đề xuất]**
7. **Nhân vật** → **Tí Phù Thủy** **[ND duyệt 2026-11-23, thay Tí Bánh Răng]**: cậu phù thủy tập sự tự thiết kế (không dựa trên nhân vật game khác): nón phù thủy nhọn tím có dải vàng, **khăn dài xanh bạc hà bay bay** (đứng: buông sau lưng; chạy: 2 khung sóng ngược nhau; rơi: bay vút lên), áo chẽn cam thắt lưng nâu, quần xám tím, ủng nâu. Sprite 24×22 (`art-src/game-04/wizard.py`), hộp va chạm chỉ tính thân. **Vẽ nhỏ đi 10%** (ND 2026-11-24, `TI_SCALE = 0.9`), hộp va chạm cũng nhỏ đi 10%, chân vẫn đứng đúng mặt thanh.
8. **Nhiều bối cảnh** → 3 nền **[ND đồng ý]**, đổi bằng chuyển mờ ~0,5s **[Đề xuất]**:
   | Bối cảnh | Xuất hiện khi | Khác gì |
   |---|---|---|
   | Xưởng đồng hồ | 0–55 điểm | tường gạch nâu ấm, bánh răng lớn, kệ đồng hồ, đèn vàng |
   | Lòng tháp lúc hoàng hôn | 56–219 | tường đá tím, cửa sổ tròn trời cam, con lắc vàng |
   | Hầm hơi nước | từ 220 | nền tối, ống đồng, van đỏ, đèn xanh ngọc, hơi nước |
   Mốc đổi nền: **[Đề xuất]**. Mỗi nền vẽ **nối liền theo chiều dọc** để cuộn vô tận.
9. **Cốt truyện** → Không cần.
10. ⭐ **Phong cách** → **Pixel art retro** kiểu 8-bit, viền đậm `#1A1423`, nhân vật/khối 16×16. **[ND]**
11. ⭐ **Bảng màu** → Hoodie `#2BA39A`, khăn `#FF8A3D`, gạch xưởng `#7A3F28`, tím tháp `#4E4268`, nền hầm `#15222E`. **Màu chính: `#2BA39A`** (xanh ngọc của Tí). **[Đề xuất]**
12. **Phông chữ** → **Theo bản thiết kế** (đã đưa vào code 2026-11-22): **Be Vietnam Pro** ExtraBold 800 (tiêu đề 52, nút 16–22, đầu mục 16), Bold 700 (nhãn ô, dòng kết quả 12–15), Medium 500 (đoạn giải thích 13); **Press Start 2P** cho số điểm (30 trong ván, 54 ở màn kết quả) và chữ "+1/+2". Bản sao trong `fonts/` (SIL OFL).

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (thanh chưa trôi). Code: `showWait` / `endWait`.

13. ⭐ **Vòng chơi cốt lõi** → Thanh trôi lên; Tí đứng trên thanh trôi theo. Kéo tay để đi ra khỏi thanh → Tí rơi (trọng lực) xuống thanh thấp hơn. Né kẻ địch, nhặt xu và ngọc. **[ND]**
14. ⭐ **Điều khiển** → Chạm và kéo ngang ở bất kỳ đâu: Tí di chuyển **đúng bằng quãng ngón tay kéo** (kéo tương đối), một tay. **[ND]** Không có nút nhảy.
15. ⭐ **Hướng màn hình** → Dọc. **[ND]**
16. ⭐ **Bắt đầu ván** → Tí đứng trên một thanh rộng giữa màn hình; chạm lần đầu thì thanh bắt đầu trôi. **[Đề xuất]**
17. ⭐ **Kết thúc ván** → **3 mạng, reset mỗi ván** **[ND]**. Mất 1 mạng khi **[ND]**:
    - bị đẩy lên chạm hàng **cọc tre** ở mép trên;
    - rơi khỏi đáy màn hình (không có thanh đỡ);
    - rơi trúng **thanh gai**;
    - chạm **kẻ địch đi** (bọ giáp tím, sâu xanh lá), từ hướng nào cũng tính;
    - **rơi xuống trúng cây bẫy ruồi**. Đi ngang qua cây (đang đứng trên thanh) thì **không** tính. **[ND 2026-11-22]**
    - **rơi xuống trúng cây xương rồng** (thêm 2026-11-23 **[ND]**): giống cây bẫy ruồi, chỉ tính khi rơi trúng, đi ngang qua thì không sao **[Đề xuất: cùng luật với cây bẫy ruồi, −1 mạng]**. Xương rồng chia **một nửa** số cây (cột "cây bẫy ruồi" trong bảng độ khó = tổng cây), xuất hiện **từ 15 điểm** **[Đề xuất]**.
    Hết 3 mạng → hết ván. Hai mép trái phải là **tường chặn**. **[ND]**
    Sau khi mất mạng: Tí xuất hiện lại trên **thanh ở mép dưới cùng**, **nhấp nháy 2 giây**, trong lúc đó không bị mất mạng thêm. **[ND 2026-11-22]**
18. ⭐ **Thời lượng** → Người mới ~30–60 giây, người giỏi vài phút. **[Đề xuất]**
19. ⭐ **Tính điểm** → **[ND]**
    | Hành động | Điểm |
    |---|---|
    | Mỗi thanh trôi chạm mép trên | +1 |
    | Nhặt đồng xu vàng | +1 |
    | Nhặt ngọc trai | +2 |
    | Nhặt trái tim | +1 mạng (tối đa 3), không cộng điểm |
    Điểm hiện to giữa màn hình, ngay dưới hàng cọc. Mạng: 3 tim góc trên phải. **[Đề xuất, theo màn chơi mẫu]**
20. **Vật phẩm** → Đồng xu vàng (xu lỗ vuông) +1 điểm, ngọc trai +2 điểm, **trái tim +1 mạng, tối đa vẫn 3 mạng** **[ND 2026-11-22]**. Nằm trên thanh.
    Trái tim: chỉ xuất hiện khi đang thiếu mạng (dưới 3) **[ND]**; cứ **ngẫu nhiên 20–30 thanh** thì có 1 tim **[ND]**; **không** đặt trên thanh có bọ/sâu (vì chúng bò qua lại), **được** đặt trên thanh có cây bẫy ruồi **[ND]**. Không giới hạn số tim cùng lúc trên màn hình **[ND]**. Ô mạng luôn hiện tối đa 3 tim, mất mạng thì giảm dần **[ND]**.
21. **Ngẫu nhiên** → Vị trí, độ dài, loại thanh; kẻ địch, vật phẩm. **Mỗi thanh tối đa 1 kẻ địch** **[ND]**.
    **Độ dài thanh** (1 ô = 16 px, màn hình rộng ~8 ô; được dùng nửa ô) **[ND 2026-11-22, chốt]**:
    | Loại thanh | Ngắn nhất | Dài nhất |
    |---|---|---|
    | Thanh thường | 1 ô | 3,5 ô |
    | Thanh có bọ/sâu | 2,5 ô | 3,5 ô |
    | Thanh gai | 1 ô | 3 ô (chỉ ô nguyên) |
    | Thanh xuất phát | 4 ô | 4 ô |
    **Từ 50 điểm (người dùng 2026-12-27)**: phải qua **12–20 thanh ngắn/vừa** mới có **1 thanh dài**. **[Đề xuất]** thanh dài = từ 3 ô trở lên; ngắn/vừa = tối đa 2,5 ô (thanh gai tối đa 2 ô); thanh gai cũng tính vào số thanh ngắn/vừa, thanh dài không bao giờ là thanh gai. Code: `T.longFrom`, `T.longMin`, `T.longEvery` trong `TowerDrop.ts`.
    **Luật "luôn có đường xuống"** **[ND, chốt]**: mỗi thanh mới thò ra ngoài thanh ngay trên nó **ít nhất 1 ô (16 px)** ở ít nhất một bên còn chỗ (không bị tường chặn).
    **Khoảng cách dọc** giữa hai thanh: ngẫu nhiên **40–52 px** **[ND, chốt]**.
22. **Vật lý** → Tự viết đơn giản (trọng lực + va chạm hộp), không dùng engine vật lý của Cocos. **[Đề xuất]**

## D. Độ khó

23. ⭐ **Tăng theo** → **Tốc độ thanh trôi lên** và **số lượng kẻ địch**, theo điểm. **[ND 2026-11-22]**
24. ⭐ **Bảng độ khó** (bản chơi thử, **[ND 2026-11-22]**; "tốc độ" = số giây một thanh đi hết màn hình):
    | Điểm | Tốc độ | Thanh có bọ/sâu | Thanh có cây bẫy ruồi |
    |---|---|---|---|
    | 0–14 | 7 s | 10% | 5% |
    | 15–35 | 6,5 s | 20% | 10% |
    | 36–55 | 5,4 s | 15% | 20% |
    | 56–85 (nền 2) | 5,0 s | 20% | 12% |
    | 86–219 | 4,8 s | 25% | 12% |
    | 220+ (nền 3) | 4,5 s, nhanh thêm 0,1 s mỗi 20 điểm tới 3,5 s | 30% → 35% (+1% mỗi 20 điểm) | 15% |
    **Tăng tốc 2 lần × 10% mọi bậc** (người dùng 2026-11-24, yêu cầu 2 lần trong ngày): thời gian thực = số trong bảng ÷ 1,21 (`SPEED_BOOST` trong `TowerDrop.ts`) → 7→5,79 s · 6,5→5,37 s · 5,4→4,46 s · 5→4,13 s · 4,8→3,97 s · 4,5→3,72 s · tối đa 3,5→2,89 s.
    Luôn áp dụng: 5 thanh đầu không bẫy; mỗi thanh tối đa 1 kẻ địch; thanh gai 15% từ 10 điểm, không 2 thanh gai liền nhau. Lên bậc hiện chữ "Nhanh hơn!". Đổi nền: **56** và **220** điểm (theo bảng trên; câu 8 cập nhật theo).
    Cách nhảy bậc từ 220 trở lên ("nhanh dần tới 3,5 s", "30–35%"): **[Đề xuất]**.
25. **Đường cong** → Tăng theo bậc, có trần (3 s/màn hình). Đổi nền là dấu hiệu "khó hơn". **[Đề xuất]**
26. **Mục tiêu cân bằng** → Người mới đạt mốc khó (mục 38) sau khoảng 15–25 ván; người chơi bình thường ~50–80 điểm. ?
27. **Cảm giác "suýt nữa"** → Va chạm hơi "rộng lượng" với Tí (hộp va chạm nhỏ hơn hình 2px mỗi bên); kẻ địch có hộp nhỏ hơn hình. **[Đề xuất]**
28. **Hướng dẫn** → **Một màn hướng dẫn** **[ND 2026-11-22]**, hiện lần chơi đầu và mở lại được bằng nút "Cách chơi" ở màn bắt đầu. Nội dung (bản thiết kế: artboard "2 · Hướng dẫn"):
    1. Kéo ngón tay để Tí đi qua lại (hình Tí trên thanh + mũi tên hai chiều); thanh trôi lên, đi ra khỏi thanh để rơi, hai bên là tường.
    2. Mất 1 mạng khi: chạm cọc mép trên · rơi trúng thanh gai · rơi khỏi đáy · chạm bọ · chạm sâu · rơi trúng cây bẫy ruồi.
    3. Nhặt: xu +1 điểm · ngọc +2 điểm · tim +1 mạng (tối đa 3).
    Dòng cuối: "Mỗi ván có 3 mạng · Mỗi thanh chạm mép trên +1 điểm" + nút "Chạm để bắt đầu".

## E. Hình ảnh nhận diện (Core)

| # | Hình ảnh | Trạng thái |
|---|---|---|
| E1 | Màu chính `#2BA39A` | **[Đề xuất]** |
| E2 | Icon 256×256: mặt Tí + kính bảo hộ | chưa vẽ |
| E3 | Ảnh bìa 3:2: Tí rơi giữa các thanh, nền xưởng đồng hồ | chưa vẽ |
| E4 | Trang trí vùng bản đồ: bánh răng nhỏ, đồng hồ | chưa vẽ |
29. Icon, ảnh bìa → giữ phong cách pixel của game. **[Đề xuất]**

## F. Hình ảnh trong game

| # | Nhóm | Hình ảnh | Trạng thái |
|---|---|---|---|
| F1 | Nhân vật | Tí: đứng, chạy (2 khung), rơi, mất mạng (nháy đỏ) | nháp đã vẽ |
| F2 | Kẻ địch | Bọ giáp tím, sâu xanh lá, cây bẫy ruồi, cây xương rồng (chậu đất, hoa hồng) | đã vẽ |
| F2 | Bẫy | Thanh gai, hàng cọc tre mép trên | nháp đã vẽ |
| F3 | Vật phẩm | Đồng xu vàng, ngọc trai | nháp đã vẽ |
| F4 | Thanh | Thanh đá, thanh đất cỏ (ghép từ ô 16×6) | nháp đã vẽ |
| F4 | Nền | 3 nền ở câu 8 (phác 90×160; bản thật nối liền dọc) | phác |
| F5 | Hiệu ứng | "+1"/"+2" bay lên, bụi khi đáp, chớp khi mất mạng | chưa |
| F6 | Giao diện | 3 tim mạng, số điểm, nút Chơi / Chơi lại / Về bản đồ | tim đã vẽ |
30. **Ai làm ảnh** → Claude vẽ bằng code (pixel), tự thiết kế.
31. **Hình động** → Đổi khung (sprite), tween cho hiệu ứng.

ℹ️ **Nút tạm dừng của Core**: nằm đè lên khung game (góc trên trái, trên hàng cọc). Điểm và tim không đặt dưới nút. **[Đề xuất]**

## G. Âm thanh

32. **Nhạc nền** → Một bài chiptune lặp, nhịp nhanh dần theo nền. ?
33. **Hiệu ứng** → bước chân, đáp xuống thanh, nhặt xu, nhặt ngọc, mất mạng, hết ván, kỷ lục mới, bấm nút. Tự tạo bằng `sfx.py` như game 1. **[Đề xuất]**
34. **Rung máy** → Khi mất mạng (nếu sau này có lệnh rung). ?

## H. Màn hình & chữ

35. ⭐ **Màn hình** → Bắt đầu → Hướng dẫn (lần đầu, hoặc bấm "Cách chơi") → Chơi → Kết quả → Chơi lại / Về bản đồ. Thiết kế đủ 6 màn: canvas, hàng "Tí Rơi Tháp — luồng màn hình" (Bắt đầu · Hướng dẫn · Chơi ở Xưởng · Mất mạng/hồi sinh · Chơi ở Hầm · Kết quả).
36. | Màn | Thành phần |
    |---|---|
    | Bắt đầu | tên game (VI to + EN nhỏ), Tí đứng trên thanh, kỷ lục, nút Chơi, nút Cách chơi |
    | Trong ván | hàng cọc trên, điểm giữa, 3 tim góc phải |
    | Kết quả | bố cục chung của Core |
37. ⭐ **Bảng chữ** (bổ sung khi code):
    | Khóa | Tiếng Việt | English |
    |---|---|---|
    | `title` | Tí Rơi Tháp | Tower Drop |
    | `start.play` | Chơi | Play |
    | `tutorial.drag` | Kéo để di chuyển, đừng chạm cọc! | Drag to move, avoid the spikes! |

## I. Gắn với MixMapG

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **65 điểm Xe Đôi** (2026-12-27, trước 60); đạt **70 điểm** ở game này → mở Bóng Đổi Màu.
39. **Chống gian lận** → `durationMs`, số thanh đã vượt, số xu/ngọc nhặt, số mạng mất. Điểm tối đa hợp lý ~1,5 điểm/giây ở tốc độ trần. **[Đề xuất]**
40. **Lưu trên máy** → đã xem hướng dẫn chưa.
41. **Lệnh GameHost mới** → Không cần cho MVP.

## J. Phạm vi

42. ⭐ **MVP** → Thanh trôi + Tí kéo tay + rơi + cọc mép trên + 3 mạng (hồi sinh ở thanh dưới cùng, nháy 2s) + điểm thanh; hình khối đơn giản.
43. **Để sau** → Kẻ địch, vật phẩm, thanh gai, 3 nền, hình pixel thật, âm thanh, khả năng chong chóng của Tí.
44. **Kỹ thuật** → Tái sử dụng thanh (object pool); nền cuộn bằng 2 ảnh nối tiếp.

## K. Kiểm thử

45. Theo danh sách chung trong template, thêm: kéo tay đúng tỉ lệ 1:1 trên nhiều cỡ màn hình; mất mạng không bị trừ 2 lần liền.
46. **Người chơi thử** → ?


## Cập nhật 2026-12-06 (người dùng)
- Đầu ván thanh trôi chậm → **2 bậc đầu (0–35 điểm) nhanh thêm 20%**: thời gian thanh đi hết màn 7,0 → ~4,8 s (bậc 1) và 6,5 → ~4,5 s (bậc 2); từ 36 điểm giữ như cũ (đường độ khó vẫn tăng dần). Hằng `START_BOOST` trong `TowerDrop.ts`.

## Chỉnh 2026-12-15 (người dùng)

- **Thanh di động từ 50 điểm**: khoảng 45% thanh mới sinh ra trượt qua lại nhẹ (biên độ 8–14 px ảnh, chu kỳ 3,2–4,6 s, không ra khỏi khung). Tí đứng trên thanh thì được chở theo. Áp cho cả thanh gai, thanh có kẻ địch / cây bẫy. Tham số `moveFrom`, `moveP`, `moveAmp`, `movePeriod` trong `T` (`TowerDrop.ts`).

## Chỉnh 2026-12-24 (người dùng)

- Màn bắt đầu: dòng tên phụ ("TÍ RƠI THÁP" / "TOWER DROP") đặt trên viên nền tối, thấp hơn 12 đơn vị, để không lẫn vào đồng hồ của nền (`showStart` trong `TowerDrop.ts`).

## Cập nhật 2026-12-27 (người dùng)
- **Nhạc nền nhẹ** (người dùng báo thiếu): tự tổng hợp `art-src/game-04/music.py` → `sounds/music.wav`, kiểu chiptune nhẹ hợp hình pixel (Fa trưởng, 100 nhịp/phút, vòng lặp 38,4 s: bass tam giác, hộp nhạc rải hợp âm, giai điệu nhẹ ở nửa sau, trống nhỏ). Phát ở màn bắt đầu, cách chơi và trong ván; ngưng khi tạm dừng, tắt ở màn kết quả; theo công tắc Nhạc nền của Core. Âm lượng `MUSIC_VOL = 0.13` (nhỏ hơn các game khác một chút). Kiểu nhạc Claude chọn, chờ người dùng nghe.
- **Từ 50 điểm nhanh thêm 10 %** (người dùng): thời gian thanh trôi hết màn chia thêm 1,1 (`MID_BOOST`).
- **Từ 90 điểm thanh di chuyển nhiều hơn** (người dùng): **[Đề xuất]** 70 % thanh trượt qua lại (trước 45 %), biên độ 12–20 px (trước 8–14 px), chu kỳ giữ nguyên (`T.moveMoreFrom/P/Amp`).
