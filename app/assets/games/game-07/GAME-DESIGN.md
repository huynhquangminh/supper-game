# GAME-DESIGN — game-07 · Trượt Tranh
> **Tên chốt (người dùng 2026-12-15): Ghép Tranh · Tile Slide** (trước là "Trượt Tranh"). Nơi khác trong file có thể còn tên cũ.
> **Thời gian (người dùng 2026-12-27)**: từ lưới 3×3 trở đi mỗi cấp thêm 20 giây nữa (tổng **+26 s** so với bảng gốc; trước là +6 s: +2 s ngày 04/12, +4 s ngày 15/12). Code: `EXTRA_FROM_3X3 = 26` trong `TileSlide.ts`.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-24 (ý tưởng + thiết kế màn hình). **Bản 2: 2026-11-24** (người dùng chốt: bắt đầu 2×2, mỗi bậc lặp 2 lần, điểm = số mảnh + giây còn lại, trộn ngẫu nhiên; danh sách nhóm tranh). **Chưa code**.
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất, chờ duyệt · `?` = chưa trả lời.
> Thiết kế hình: canvas "Game 7 — Trượt Tranh: thiết kế màn chơi" (https://claude.ai/artifact/Y54v3rGqUcFRKXZdEXM5pn) — 1 · Màn bắt đầu, 2 · Cách chơi, 3 · Giới thiệu cấp, 4 · Màn chơi (bản thử bấm được), 5 · Giữ xem tranh + sắp hết giờ, 6 · Ghép xong cấp, 7 · Hết giờ, 8 · Kết quả, 9 · Icon + ảnh bìa, 10 · Bảng cấp độ, 11 · Bộ tranh gốc, 12–13 · Bố cục kiểu đồ chơi ngày xưa (A khung vàng, B khay dọc), 14 · Gợi ý hình ảnh.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-07` |
| Vị trí trên bản đồ | **Thứ 6 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-07`) |
| Tên game (VI / EN) | **Trượt Tranh** / **Tile Slide** — tên tạm **[Đề xuất]** |
| Trạng thái | **Bước 1 đã code 2026-11-24** (`scripts/TileSlide.ts`, bundle `game-07`): đủ màn bắt đầu, cách chơi, giới thiệu cấp (3-2-1), chơi (khung A/B, trộn ngẫu nhiên, giờ, giữ xem tranh), ghép xong, hết giờ, kết quả; 10 tranh vòng 1; âm thanh; icon + ảnh bìa. Chờ chơi thử trên Preview |

## A. Ý tưởng

1. **Ý tưởng** → Xếp hình trượt (kiểu đồ chơi "15 ô"): bức tranh bị cắt thành lưới ô vuông, bỏ một ô thành ô trống, xáo lên; người chơi trượt các mảnh để ghép lại tranh trước khi hết giờ. **[ND]**
2. **Thể loại** → Puzzle nhanh có giới hạn thời gian, chơi liên tiếp nhiều cấp.
3. **Cảm xúc** → "Suýt nữa": hết giờ khi chỉ còn vài mảnh sai chỗ (màn Hết giờ đếm số mảnh sai để người chơi muốn thử lại).
4. **Tham khảo** → Đồ chơi xếp hình trượt bằng nhựa. **Không dùng nhân vật có bản quyền** (Doraemon, Pikachu...): toàn bộ tranh tự vẽ.

## B. Phong cách

10. Phẳng, viền nâu đậm, cạnh dưới dày như khối nhựa; nền kem chấm bi; khay cam giống khung đồ chơi. **[Đề xuất]**
11. Bảng màu: mực `#2A1E17`, nền kem `#FFF3DF`, cam (khay, nút chính) `#F7743B`, nâu khe `#9C4520`, vàng `#FFC845`, xanh ngọc (đồng hồ) `#1FA88E`, xanh trời (nút xem tranh) `#6EC6F0`, đỏ (sắp hết giờ) `#E8463A` / chữ `#C8321F`. **Màu chính: `#F7743B`**.
12. **Font: Be Vietnam Pro** (Google Fonts, SIL OFL, thiết kế cho tiếng Việt) — **đã đặt trong bundle 2026-11-24**: `fonts/BeVietnamPro-ExtraBold.ttf`, `-SemiBold.ttf`, `-Medium.ttf` (bản tĩnh cắt còn Latin + tiếng Việt) + `OFL-BeVietnamPro.txt`, nạp bằng `bundle.load(..., TTFFont)`:
    - **ExtraBold 800**: chữ tiêu đề "TRANH" (66), ô chữ "TRƯỢT" (28), điểm trong ván (28), số bước (24), nhãn cấp "CẤP 6" (16), thời gian (18), nút chính (Chơi 24, Chơi lại 22, Hiểu rồi 21), điểm kết quả (96), "Ghép xong!" (28), "HẾT GIỜ!" (36), tiêu đề khung "TRƯỢT / TRANH" (30), tiêu đề thẻ (15–26).
    - **SemiBold 600**: nút phụ (Cách chơi, Về bản đồ 17), nhãn "ĐIỂM"/"BƯỚC" (11), "HẾT VÁN" (16), nhãn dòng kết quả (15), dòng "Số n · tên tranh" (12), chip (14).
    - **Medium 500**: chữ giải thích (13–15).
    - Nút có icon: Chơi = tam giác, Chơi lại = mũi tên vòng, Về bản đồ = bản đồ gấp, Cách chơi = dấu hỏi, Xem tranh = con mắt.

## C. Lối chơi

13. **Vòng chơi**: mỗi ván chơi từ cấp 1; mỗi cấp một tranh: xem tranh gốc 3 giây (đếm 3-2-1) → tranh bị xáo → trượt mảnh → ghép xong thì cộng điểm, sang cấp sau. **[ND: lưới tăng theo cấp, mỗi cấp có thời gian riêng]**
14. **Điều khiển**: chạm ô cùng hàng/cột với ô trống → cả dãy trượt về phía ô trống (một chạm). Vuốt cũng được. **[Đề xuất]**
    - **Giữ nút con mắt**: hiện tranh gốc đè lên khay; trong lúc giữ đồng hồ chạy **×2**. **[Đề xuất]**
    - Ảnh tranh gốc nhỏ luôn hiện dưới khay.
15. Dọc. **[Đề xuất]**
16. Bắt đầu: màn bắt đầu (Chơi / Cách chơi); lần đầu bấm Chơi thì hiện "Cách chơi" trước.
17. **Kết thúc**: hết giờ ở cấp nào thì hết ván ở cấp đó (1 mạng). Không có thắng, chơi vô tận (từ cấp 11 lặp lưới 5×5 khó dần).
19. **Điểm** **[ND 2026-11-24]**: mỗi cấp ghép xong được **số mảnh của lưới + số giây còn lại** (vd 4×4 còn 27 giây = 16 + 27 = 43). Điểm ván = tổng các cấp. (Bỏ "Gọn gàng" và thưởng theo 5 giây của bản 1.)
21. **Trộn ngẫu nhiên** **[ND 2026-11-24]** (thay cho "xáo cố định theo cấp" của bản 1). Thuật toán:
    1. Xáo toàn bộ ô (cả ô trống) bằng Fisher–Yates.
    2. Kiểm tra giải được: đếm số cặp đảo ngược (bỏ ô trống). Lưới rộng lẻ → giải được khi số đảo chẵn. Lưới rộng chẵn → giải được khi (số đảo + hàng của ô trống đếm từ dưới lên, bắt đầu 1) lẻ.
    3. Không giải được → đổi chỗ 2 mảnh đầu tiên (khác ô trống), đổi tính chẵn lẻ là giải được.
    4. Ít hơn 70% mảnh sai chỗ (2×2: ít hơn 2 mảnh) → xáo lại.
    - Code mẫu (JS) đã chạy trong bản thử trên canvas (`Play`, `RetroA`, `RetroB`).
    - Lưu ý: mỗi ván một bàn khác nhau nên bảng xếp hạng có yếu tố may rủi; bước 4 giữ mức trộn tối thiểu. Có thể gửi seed của ván kèm điểm để server kiểm tra lại.

### Ô trống kiểu đồ chơi [ND 2026-11-24]
Lưới luôn có **đủ tất cả các mảnh** (không ẩn mảnh nào). Có thêm **một ô trống nằm ngoài lưới, ngay phía trên ô góc trái** (như cửa sổ nhỏ trên tấm đồ chơi). Mảnh chỉ vào/ra ô này từ ô góc trái hoặc cả cột trái trượt lên/xuống. Ghép xong = mọi mảnh đúng chỗ trong lưới (ô phụ trống lại).
- Trộn (thay thuật toán Fisher–Yates + chẵn lẻ): ô trống đi ngẫu nhiên 40 bước/mảnh từ tranh đúng (luôn giải được), sau đó đi ngược lên/sang trái về ô phụ để lúc bắt đầu lưới đầy mảnh; ít hơn 70% mảnh sai chỗ thì trộn lại.
- Tranh mẫu nhỏ đặt ở bên phải, cùng hàng với ô phụ.

## D. Độ khó (bản 3, người dùng chốt 2026-11-24; thời gian là số dự kiến, chỉnh sau khi chơi thử)

**[ND]** Bắt đầu từ 2×2, **mỗi bậc lặp lại 2 lần**, **có lưới 3×4 và 4×5 xen giữa**, **lưới lớn nhất là 4×5** (không có 5×5).

| Cấp | Lưới | Số mảnh | Thời gian | Điểm tối đa/cấp |
|---|---|---|---|---|
| 1–2 | 2×2 | 4 | 20 s | 24 |
| 3–4 | 3×3 | 9 | 60 s | 69 |
| 5–6 | 3×4 | 12 | 100 s | 112 |
| 7–8 | 4×4 | 16 | 180 s | 196 |
| 9–10 | 4×5 | 20 | 270 s | 290 |
| 11+ | 4×5 | 20 | 240 s, −20 s mỗi cấp (sàn 150 s) | 260 → 170 |

- Điểm chủ yếu đến từ thời gian còn lại; mốc mở khóa game 8 cần đặt theo thang điểm này.
- Tranh phải đúng tỉ lệ lưới: vuông (2×2, 3×3, 4×4), 3:4 (3×4), 4:5 (4×5).
- Còn ≤ 20% thời gian: thanh giờ + viền khay đỏ, nhấp nháy nhẹ, tiếng tích tắc.
- Để sau (gợi ý, chưa chốt): ô khóa, ô đá đứng im, ô bị xoay, ô tối.

## E. Nhận diện

Icon: khay cam 3×3 ô màu, một ô đang trượt sang ô trống. Ảnh bìa: chữ "TRƯỢT / TRANH" + khay tranh ruộng bậc thang, một mảnh rơi ra. Đã xuất `resources/catalog/game-07/icon.png` (256) + `cover.png` (1350×900), nguồn `art-src/game-07/gen.py` (khung A, ảnh bìa dùng tranh Trung thu).

## F. Tranh — nhóm hình người dùng chọn [ND 2026-11-24]

Tất cả **tự vẽ** (SVG, nguồn `art-src/game-07/pics/`), xuất PNG 1024 (lưới vuông) hoặc theo tỉ lệ lưới (3×4, 4×5).
1. **Truyện cổ tích, truyền thuyết Việt Nam** (Chú Cuội, Thánh Gióng, Tấm Cám, Sơn Tinh Thủy Tinh...): truyện gốc hết bản quyền; nhân vật tự thiết kế.
2. **Tuổi thơ Việt Nam** (Trung thu, thả diều, bắn bi, quà vặt cổng trường...).
3. **Tranh dân gian Đông Hồ** vẽ lại phong cách mới (Lợn đàn, Đám cưới chuột...).
4. **Kiểu bìa sách giáo khoa ngày xưa** — ⚠️ **không dùng bìa sách thật** (Tiếng Việt, Toán 1–5 là tác phẩm có bản quyền của nhà xuất bản): tự vẽ bìa mang không khí đó (chữ "TOÁN 1" tự đặt, hình que tính, bảng đen, cặp sách), không chép hình, logo, bố cục bìa thật.
5. **Tây Du Ký kiểu hoạt hình**: tiểu thuyết gốc hết bản quyền; tự thiết kế Tôn Ngộ Không, Đường Tăng, Trư Bát Giới, Sa Tăng, **không giống phim 1986 hay phim hoạt hình có sẵn**.
6. ⚠️ **"Hộp sữa Cô Gái Hà Lan"**: là nhãn hiệu của FrieslandCampina → **không dùng** logo, tên, bao bì. Thay bằng hộp sữa / đồ uống tuổi thơ chung chung, nhãn tự đặt.
7. **Robot và tranh tự thiết kế** (nhóm nhân vật riêng: robot Bù Loong, khủng long Rô, mèo phi công...).
**Khung theo lưới [ND 2026-11-24]**: lưới vuông (2×2, 3×3, 4×4) dùng **khung A** (nhựa vàng, kiểu tấm Doraemon/Flintstones); lưới dọc (3×4, 4×5) dùng **khung B** (nhựa kem, kiểu tấm Ultraman/lính).

**Bộ tranh vòng 1 [ND duyệt danh sách 2026-11-24]** (SVG ở `art-src/game-07/pics/round1/`):
| Cấp | Lưới | Tranh | Nhóm | Khung |
|---|---|---|---|---|
| 1 | 2×2 | Robot Bù Loong | Nhân vật riêng | A |
| 2 | 2×2 | Hộp sữa tuổi thơ (nhãn "SỮA TƯƠI" tự đặt) | Tuổi thơ | A |
| 3 | 3×3 | Rước đèn Trung thu | Tuổi thơ | A |
| 4 | 3×3 | Lợn đàn | Đông Hồ | A |
| 5 | 3×4 | Bìa "TOÁN 1 · Lớp Một" kiểu xưa (tự vẽ) | Sách xưa | B |
| 6 | 3×4 | Chú Cuội cung trăng | Cổ tích | B |
| 7 | 4×4 | Thánh Gióng cưỡi ngựa sắt | Truyền thuyết | A |
| 8 | 4×4 | Đám cưới chuột | Đông Hồ | A |
| 9 | 4×5 | Thầy trò thỉnh kinh | Tây Du Ký | B |
| 10 | 4×5 | Thả diều trên đê | Tuổi thơ | B |
Từ cấp 11 (4×5 lặp lại): rút tranh 4:5 từ kho (cần vẽ thêm).

**Kho tranh, bốc ngẫu nhiên [ND 2026-11-24]** (thay cho "tranh cố định theo cấp"): mỗi cấp bốc ngẫu nhiên 1 tranh trong kho đúng tỉ lệ lưới; trong một ván, tranh của một kho ra hết lượt rồi mới lặp, không ra 2 lần liên tiếp.
| Kho | Lưới | Tranh |
|---|---|---|
| Vuông (6) | 2×2, 3×3, 4×4 | Robot Bù Loong, Hộp sữa, Trung thu, Lợn đàn, Thánh Gióng, Đám cưới chuột |
| 3:4 (5) | 3×4 | Toán 1 ngày xưa, Chú Cuội, Phi hành gia và cún, Sơn Tinh – Thủy Tinh, Tiếng Việt 1 ngày xưa |
| 4:5 (5) | 4×5 | Thầy trò thỉnh kinh, Thả diều, Ngộ Không cưỡi mây, Em bé ôm gà (Đông Hồ), Cắm trại dưới sao (robot + khủng long) |
Tranh mới (pic11–16) ở `art-src/game-07/pics/round2/`.
**Vào cấp [ND 2026-11-24]**: tranh đã trộn sẵn ngay khi hiện ra, chỉ đếm ngược 3-2-1 ("Sẵn sàng!") rồi chơi (bỏ bước xem tranh nguyên vẹn).

Quy tắc tranh: mỗi vùng khác nhau, không có mảng lớn một màu trơn. Bộ tranh cũ (chợ nổi, phố đèn lồng, ruộng bậc thang, vịnh đá) giữ làm nhóm phong cảnh dự phòng.

## G. Âm thanh

Tự tổng hợp (`art-src/game-07/sfx.py` → `sounds/`): `slide` (tiếng "cạch" mảnh nhựa), `shuffle` (lách cách khi trộn), `clear` (chuông ghép xong), `tick` (đếm 3-2-1 và mỗi giây khi còn ≤ 20% giờ), `timeup`, `start`, `button`. Chưa có nhạc nền.

## H. Màn hình

Màn bắt đầu → (Cách chơi lần đầu) → [Giới thiệu cấp → Chơi → Ghép xong cấp]… → Hết giờ (~1,5 s) → Kết quả (HẾT VÁN, điểm, Kỷ lục mới!, các tranh đã ghép, Dừng ở cấp, Kỷ lục, tiến độ mở khóa, hạng tạm thời, Chơi lại / Về bản đồ). Nút tạm dừng của Core **đè lên góc trên trái** (game không đặt gì quan trọng ở đó).

## I. Gắn với Core

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **55 điểm Xạ Thủ** (2026-12-27, trước 50); đạt **60 điểm** ở game này → mở Phi Thuyền.
39. Gửi kèm điểm: thời gian chơi, số lần chạm (`actions`), cấp cao nhất, tổng số bước, số giây giữ xem tranh, seed trộn của từng cấp.
40. Lưu trên máy: `tutorialSeen`.

## Câu hỏi chờ người dùng

1. Tên tạm "Trượt Tranh / Tile Slide" được không?
2. Thời gian từng bậc (bảng mục D) có ổn để chơi thử không?
3. Giữ nút giữ xem tranh (đồng hồ ×2) không?

## Lệnh thử trên Preview

`?play=6` (vào thẳng game này), `?tsLevel=7` (bắt đầu từ cấp 7), `?tsTime=0.3` (nhân thời gian mọi cấp, để thử hết giờ).

**Tranh thêm 2026-11-25 [ND yêu cầu, nhóm Tuổi thơ VN]** (SVG ở `art-src/game-07/pics/round3/`, tự vẽ, không dùng nhãn hiệu thật):
| Ảnh | Tranh | Kho |
|---|---|---|
| pic17 | Chăn trâu thổi sáo (cậu bé ngồi lưng trâu thổi sáo, hoàng hôn, lũy tre, ruộng lúa) | 4:5 |
| pic18 | Thả diều đồng lúa chín (diều bướm có sáo, diều quả trám, 2 bạn nhỏ + chó, đống rơm) | vuông |
| pic19 | Nhà ngoại (nhà mái ngói, sân gạch, giếng, chum, cây cau, bà ngoại quạt nan + cháu, gà mẹ gà con) | 3:4 |
Kho sau khi thêm: vuông 7, 3:4 6, 4:5 6. Người dùng muốn thêm hộp Dầu Sao Vàng → **không dùng** (nhãn hiệu thật), thay bằng tranh tự vẽ ở trên.

**Tranh thêm 2026-11-25 (lần 2, người dùng duyệt)** (SVG ở `art-src/game-07/pics/round3/`):
| Ảnh | Tranh | Kho |
|---|---|---|
| pic20 | Cổng trường (trường tiểu học, cây phượng, học sinh khăn quàng đỏ, xe kem) | vuông |
| pic21 | Bộ đội giúp dân gặt lúa (mũ cối, bó lúa, em bé tặng hoa; **không có vũ khí**) | vuông |
| pic22 | Ô ăn quan dưới gốc đa | vuông |
| pic23 | Kéo co ngày hội (sân đình, cờ đuôi nheo) | vuông |
| pic24 | Bản đồ Việt Nam có **Quần đảo Hoàng Sa** và **Quần đảo Trường Sa** (bờ biển từ Natural Earth 1:50m, đảo theo tọa độ thật; tạo bằng `gen_map.py`, chữ Be Vietnam Pro) | 4:5 |

**Tranh thêm 2026-12-27 (người dùng gửi ảnh, chọn "dùng thẳng ảnh"; người dùng xác nhận có quyền dùng)** (ảnh gốc + `prep.py` ở `art-src/game-07/pics/round4/`: nắn phối cảnh từ 4 góc tấm tranh, cắt 3,5 % mép, phóng lên 720×720). ⚠️ Ảnh gốc nhỏ (phần tranh ~170–380 px) nên tranh hơi mờ; có file gốc nét hơn thì thay `new1..5.png` rồi chạy lại `prep.py`.
| Ảnh | Tranh | Kho |
|---|---|---|
| pic25 | Hà Nội – Hồ Gươm (Tháp Rùa, cành lá đỏ) | vuông |
| pic26 | Ngọa Hổ Tàng Long (hổ + rồng, núi mây thủy mặc) | vuông |
| pic27 | Sài Gòn (chữ SAIGON, chợ Bến Thành, xích lô) | vuông |
| pic28 | Lăng Chủ tịch Hồ Chí Minh (ảnh gốc bị cắt đáy: lấy hình vuông giữa) | vuông |
| pic29 | Mục đồng Đông Hồ (em bé thổi sáo trên lưng trâu, nền giấy dó) | vuông |
Kho hiện tại: **vuông 16, 3:4 6, 4:5 7** (tổng 29 tranh).

**Lối vẽ chì màu cho 24 tranh cũ (người dùng 2026-12-27: "chỉnh các tranh trước đó theo lối vẽ này")**: Claude không vẽ lại chi tiết như tranh round 4 được (tranh vẽ bằng code), nên chạy một lớp xử lý phong cách lên PNG: nét mực run nhẹ như vẽ tay, vân chì màu tô chéo (giấy lộ qua khe), đổ bóng nhẹ gần nét, màu ấm hơn, viền tối nhẹ kiểu tấm gạch in. Script `art-src/game-07/stylize.py` (chạy trên bản phẳng ở `art-src/game-07/pics/flat/`, ghi vào `textures/`). Muốn quay lại bản phẳng: chép `pics/flat/*.png` về `textures/`. SVG gốc không đổi.

**Vẽ lại 24 tranh theo nét họa sĩ (người dùng 2026-12-27, chọn "vẽ lại luôn cả 24 tranh")**: cùng nội dung tranh cũ, vẽ lại bằng code (`art-src/game-07/redraw/`: `lib.py` bộ công cụ vẽ, `scenes.py` 23 tranh, `render.py` xuất PNG + lớp vân chì nhẹ; SVG ở `redraw/svg/`). Bầu trời chuyển màu, đồi núi nhiều lớp, cây có sáng tối, người đúng tỉ lệ. Lợn đàn, Đám cưới chuột, Em bé ôm gà vẽ theo lối khắc gỗ Đông Hồ trên nền giấy điệp (như tranh Mục đồng). Tranh 24 Bản đồ giữ hình cũ (bờ biển thật + Hoàng Sa, Trường Sa) chỉ thêm vân chì. ⚠️ Vẫn là tranh vẽ bằng code: chi tiết chưa bằng 5 tranh round 4. Bản cũ: `pics/flat/` (phẳng). **Người dùng duyệt 2026-12-27** (cả 29 tranh).

**Điều khiển bằng vuốt (người dùng 2026-12-27: "chạm rồi vuốt vào hướng mình muốn, giống ngoài đời")**: thay cho chạm để trượt. Đặt ngón vào mảnh cùng hàng/cột với ô trống rồi kéo về phía ô trống: mảnh (và cả dãy giữa nó với ô trống) đi theo ngón tay, chỉ theo đúng hướng đó. Thả tay khi đã kéo được ≥ 35 % một ô, hoặc vuốt nhanh, thì trượt hẳn vào; kéo ít thì bật về chỗ cũ; kéo ngược hướng hoặc kéo ngang không có tác dụng; chạm không kéo không làm gì. **[Đề xuất]** ngưỡng 35 % (`DRAG_COMMIT`), vuốt nhanh = > 0,6 px/ms. Trang cách chơi đã đổi chữ ("Vuốt để trượt", "Đẩy cả dãy").
