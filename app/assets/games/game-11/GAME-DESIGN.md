# GAME-DESIGN — game-11 · Lái Xee
> **Tên chốt (người dùng 2026-12-15): Lái Xee · Back Roads**. Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-26 (ý tưởng và luật của người dùng, thiết kế người dùng **duyệt 2026-11-26**).
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất (người dùng đồng ý bản thiết kế 2026-11-26, số liệu chỉnh khi chơi thử).
> Thiết kế hình: canvas "XómGem — Xe công nông hoạt hình" (https://claude.ai/artifact/PxSRoVHHqqHqqg4qDKU6ob), trang **"Game · Nhìn từ trên xuống"**: A · Công nông nhìn từ trên xuống, B · Các loại đường, C · Màn hình game, D · Các loại xe, E · Bản đồ đường mẫu. (Trang "Bản 1 · Nhìn ngang" là bản cũ, không dùng cho game.)

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-11` |
| Vị trí trên bản đồ | **Thứ 15 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-11`) |
| Tên game (VI / EN) | **Lái Xee** (2 chữ e) **[ND]** — EN giữ nguyên "Lái Xee" **[Đề xuất]** |
| Trạng thái | **Bước 1 + bước 2 đã code 2026-11-26** (`scripts/LaiXee.ts`, bundle `game-11`) |

## A. Ý tưởng

1. **Ý tưởng** → Lái xe quê Việt Nam (công nông, ba gác máy, xe lôi) nhìn từ trên xuống, trên những con đường quen thuộc; chạm trái/phải để lái, giữ xe trên đường càng xa càng tốt. **[ND]**
2. **Thể loại** → Endless, phản xạ, lái theo quán tính.
3. **Tham khảo** → Ảnh người dùng gửi (xe chạy trên đường cong nhìn từ trên). Chỉ lấy ý lái xe trên đường cong; **không** dùng hình, tên, âm thanh của game đó.
4. **Điểm đặc biệt** → Xe có **khớp nối**: đầu xe đổi hướng trước, thùng phía sau bị kéo theo, quét đuôi khi cua **[ND]**. Bối cảnh Việt Nam: đất đỏ, quốc lộ, đường làng, ruộng lúa **[ND]**.

## B. Phong cách

7. **Xe** (vẽ bằng Graphics, đúng hình canvas bảng A và D):
   - **Công nông** (bước 1): đầu máy đỏ `#E8453C` (thùng nước, nắp tròn, đèn pha, ống xả, bánh đà), 2 bánh dẫn động gai to, tay lái dài nối về bác tài đội nón lá; thùng gỗ xanh `#2F7DD1` chở 2 bao gạo + 2 quả dưa hấu. Khớp nối ở cuối càng. **[ND]**
   - **Ba gác máy** (bước 2): thân liền xanh `#2F6FE0`, 1 bánh trước, tài xế đội mũ bảo hiểm vàng, thùng có khung chắn trước, chở thùng carton + bình nước. Không vẽ chữ/logo hãng. **[ND: theo ảnh]**
   - **Xe lôi** (bước 2): xe máy đỏ kéo thùng chở khách mái sọc xanh lá, khớp sau yên. **[Đề xuất, ND đồng ý]**
8. **Bối cảnh** — mỗi ván bốc ngẫu nhiên **1 đường + 1 xe + sáng hoặc tối** **[ND]**:
   | Đường | Hình | Bước |
   |---|---|---|
   | Đất đỏ | đất `#C4553A`, vệt bánh xe `#A84630`, cỏ `#7DB356`, đồi cà phê (bụi tròn `#3E7A35`), cua tròn | 1 |
   | Quốc lộ | nhựa `#4A4E57`, vạch trắng 2 mép, vạch vàng đứt giữa, lề đất `#C9B994`, hàng cây; cuối ván thành đèo | 2 |
   | Đường làng | bê tông `#DAD4C6` có khe nối, ruộng `#A6D96A`, ao, lũy tre; **cua vuông** theo bờ ruộng | 2 |
   | Ruộng lúa | đường đất `#D9B48A` lề cỏ `#5E9E2E`, hai bên lúa `#8CCB4E` + mương nước, cò trắng | 2 |
   | Trời tối | phủ xanh đen, xe bật đèn pha, đèn đường hắt quầng vàng | 2 |
   ~~Mưa~~ — người dùng bỏ (2026-11-26).
10. Phẳng, viền đen đậm `#1E1E1E`, màu tươi, bóng đổ phẳng.
11. Bảng màu: đất đỏ `#C4553A` (**màu chính**), cỏ `#7DB356`, vàng `#FFC93C`, kem `#FFF6E3`, mực `#1E1E1E`, đỏ máy `#E8453C`.
12. **Font** (Google Fonts, SIL OFL, có tiếng Việt; bản đã cắt còn Latin + tiếng Việt ở `fonts/` + file giấy phép):
    - **Dela Gothic One** (400): tên game "Lái Xee" (58), số km trong HUD (32), "TĂNG TỐC!" (46), "Cách chơi" (30), "Ra khỏi đường!" (40), số km ở kết quả (64), nút Chơi (30) / Chơi lại (22).
    - **Mali Bold 700**: nút phụ (Cách chơi, Về bản đồ 18–20), "km" / "km/h" trong HUD (15–16), bong bóng lời khen (18), "+5 km/h" (16), Trái / Phải (18), kỷ lục (18), nhãn "Ván này bốc được" (15), giá trị chip (14).
    - **Mali SemiBold 600**: chữ hướng dẫn và dòng phụ (14–15), nhãn chip (11), tagline (15).

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (cú chạm bắt đầu không bẻ lái). Code: `showWait` / `endWait`.

13. Giữ xe trên đường đang cuộn lên, xe nhanh dần.
14. **Điều khiển** **[ND]**: **chạm giữ nửa trái** màn hình → rẽ trái; **nửa phải** → rẽ phải; **không chạm** → đi thẳng. Giữ cả hai bên = đi thẳng **[Đề xuất]**. Máy tính: ←/→ hoặc A/D.
    - **Không có nút Trái / Phải trên màn hình** (ND bỏ 2026-11-28): vùng chạm là cả nửa màn hình.
15. Dọc. **[ND]**
16. Bắt đầu: màn bắt đầu (Chơi / Cách chơi); **mỗi lần bấm Chơi đều hiện bảng "Cách chơi" trước** (ND 2026-11-28), chạm để bắt đầu. "Chơi lại" ở màn kết quả vào thẳng ván mới (theo GameHost).
17. **Thua** **[ND 2026-11-26: mức "khó"]**: bất kỳ bánh nào trong 4 bánh (2 bánh đầu xe, 2 bánh thùng) có **hơn 50% bề ngang bánh ra ngoài mép đường** (tâm bánh vượt mép) → "Ra khỏi đường!" → hết ván. 1 mạng.
19. **Điểm: 1 điểm cho mỗi 100 m đường** **[ND 2026-12-04: hạ hệ số điểm; trước là 1 điểm / 10 m ≈ 800 điểm/phút]**. Quãng đường vẫn "tua nhanh ×10", điểm = số km × 10, làm tròn xuống: chạy 1 phút ≈ 8 km ≈ 80 điểm (ngang Né Gai, Rượt Đuổi). Kỷ lục cũ lưu trên máy vẫn theo thang cũ. HUD hiện điểm + tốc độ; màn kết quả hiện điểm lớn và số km nhỏ bên dưới.
21. Ngẫu nhiên: đường tự sinh mỗi ván (đoạn thẳng + cung tròn), luôn nằm trong bề ngang màn hình, không tự cắt nhau.
22. **Vật lý** **[ND: "xe di chuyển đúng quán tính, đầu xe kéo theo phần phía sau"]**:
    - Đầu xe: tốc độ quay tăng/giảm từ từ (quán tính lái), bán kính quay nhỏ nhất 70 (màn 390) ở mọi tốc độ; hướng chạy trễ theo hướng đầu xe một chút (hơi trượt khi cua).
    - Thùng xe: nối ở khớp, luôn bị kéo về phía khớp (kiểu kéo rơ-moóc) → đuôi quét vào trong khi cua, thả tay thì từ từ về thẳng.

## D. Độ khó **[ND: càng về sau càng nhiều góc cua; tốc độ tăng nhẹ theo thời gian]**

| Thông số | Lúc đầu | Mỗi lần tăng | Tối đa | Tăng khi |
|---|---|---|---|---|
| Tốc độ | 36 km/h (giảm 10%, ND 2026-11-26) | +5 km/h, hiện chữ "TĂNG TỐC! +5 km/h" ~1 s | 120 km/h | mỗi 15 giây |
| Bề rộng đường | 101 px (màn 390; tăng 10%, ND 2026-11-26) | — | — | — |
| Tốc độ trên màn hình | 36 km/h = 162 px/s (màn 390) | tỉ lệ thuận | 540 px/s | theo tốc độ |
| Độ cong đường (k = 0 → 1 theo quãng đường đã sinh, đạt 1 sau ~24.000 px) | đoạn thẳng 255–385, lệch 15–30° so với hướng thẳng, bán kính 130 | tăng đều | đoạn thẳng 30–70, đổi hướng 75–90°, cua kẹp tóc 180°, bán kính 85 | liên tục |
Tất cả là **[Đề xuất]**, chỉnh sau khi chơi thử.

Lời khen **[ND]**: mỗi 15–30 giây ngẫu nhiên hiện 1,5 giây trên xe: *Trời đẹp quá! · Lái giỏi quá! · Chạy tốt lắm! · Vững tay lái! · Cua đẹp đó! · Êm ru! · Bon bon!* (EN: *Lovely day! · Great driving! · Nice run! · Steady hands! · Sweet turn! · Smooth! · Zooming!*).

## E. Nhận diện game

| # | | |
|---|---|---|
| E1 | Màu chính | `#C4553A` (đất đỏ) |
| E2 | Icon | `resources/catalog/game-11/icon.png` 256×256 nền trong: công nông đang cua trên khúc đường đất đỏ, khói phụt |
| E3 | Ảnh bìa | `resources/catalog/game-11/cover.png` 1350×900: đồi cà phê, đường đất đỏ uốn chữ S, công nông giữa khúc cua, bảng tên "Lái Xee" |
| | Nguồn | `art-src/game-11/gen.py` (cần `rsvg-convert` + font Dela Gothic One đã cài) |

## G. Âm thanh (tự tổng hợp, `art-src/game-11/sfx.py`)

| Tên | Khi nào |
|---|---|
| `engine` | lặp khi đang chạy: tiếng máy nổ "tạch tạch" kiểu công nông |
| `boost` | tăng tốc |
| `praise` | lời khen hiện lên |
| `crash` | ra khỏi đường |
| `button` | bấm nút |

## H. Màn hình (canvas bảng C)

1. **Bắt đầu**: đường mờ tối, bảng tên "Lái Xee" (Xee đỏ đất), tagline, xe lớn, thẻ "Ván này bốc được" (Xe · Đường · Trời), nút Chơi (tam giác), Cách chơi (dấu hỏi), Kỷ lục: X km.
2. **Cách chơi**: hai nửa màn hình tô màu, chữ "Chạm giữ nửa trái: rẽ trái" / "nửa phải: rẽ phải", thẻ luật, "CHẠM ĐỂ BẮT ĐẦU".
3. **Trong ván**: góc trên phải thẻ km (Dela Gothic 32) + tốc độ (đồng hồ nhỏ); góc trên trái để trống cho nút tạm dừng của Core; không có nút Trái / Phải; bong bóng lời khen; chữ TĂNG TỐC!.
4. **Kết quả** (bố cục chung của Core): HẾT VÁN, số km lớn, Kỷ lục mới!, Kỷ lục của bạn, dòng mở khóa, hạng, Chơi lại (mũi tên vòng), Về bản đồ (bản đồ gấp).

## I. Gắn với Core

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **60 điểm Nối số** (2026-12-27, trước là 90 điểm Làm Toán); đạt **100 điểm** ở game này → mở Tăng Mê Cung.
- Nút tạm dừng của Core **nằm đè lên góc trên trái** (đã chừa trống).
- **Chế độ nhà phát triển** (`ctx.info.devMode`): không thua — xe ra khỏi đường thì được kéo về tim đường gần nhất.
- Lệnh thử trên Preview: `?lxSpeed=` (giữ cố định km/h), `?lxK=` (độ cong đường 0–1 ngay từ đầu), `?lxGod=1` (không thua), `?lxCar=goc|dua|bat|rom`, `?lxRoad=dat|ql|lang|lua|cat|tuyet`, `?lxNight=0|1` (chọn cố định thay vì bốc ngẫu nhiên).

## J. Phạm vi

- **Bước 1 (2026-11-26)**: xe công nông, đường đất đỏ, trời sáng; lái trái/phải có quán tính + thùng kéo theo; đường tự sinh cong dần; tốc độ tăng + chữ TĂNG TỐC!; km + tốc độ; lời khen; khói ống xả; ra khỏi đường = hết ván; màn bắt đầu / cách chơi / kết quả; âm thanh.
- **Bước 2 (2026-11-26, đã code)**: ba gác máy (thân liền, trượt nhiều hơn: grip 6) + xe lôi (khớp sau yên, grip 10); quốc lộ (lề đất, vạch trắng 2 mép, vạch vàng đứt, hàng cây), đường làng (bê tông có khe nối, **cua vuông 90° bán kính 62**, cuối ván cua kẹp tóc; ruộng, ao, bụi tre), ruộng lúa (đường đất lề cỏ, hàng lúa, mương nước, cò trắng); trời tối (phủ xanh đen, đèn pha, đèn đường mỗi ~240 px). Mỗi ván (kể cả Chơi lại) bốc ngẫu nhiên xe (1/3 mỗi loại), đường (1/4), trời tối 35% **[Đề xuất]**; thẻ "Ván này bốc được" hiện đúng kết quả. Luật thua theo tâm bánh của từng xe (ba gác, xe lôi: 1 bánh trước + 2 bánh sau).
- **Thêm 2026-11-28 (ND)**: 2 loại đường mới — **sa mạc** (nền cát `#F2D29B` gợn sóng, đường nhựa sẫm `#6B5E55` lề cát `#E8C27A`, vạch trắng đứt; xương rồng, đá) và **tuyết** (nền `#EAF2F8`, đường xám xanh `#9AA7B8` có vệt bánh `#7D8B9E`, bờ tuyết trắng hai bên; thông phủ tuyết, đống tuyết). Giờ bốc ngẫu nhiên 1 trong 6 đường. Lệnh thử `?lxRoad=cat|tuyet`.
- **Đổi 2026-11-26 (ND)**: **bỏ ba gác máy và xe lôi**; thay bằng **4 mẫu công nông** bốc ngẫu nhiên (cùng hình dáng, khớp, cách lái; khác màu, hàng, đồ trang trí — canvas bảng D "Các mẫu công nông"): **gốc** (máy đỏ `#E8453C`, thùng xanh `#2F7DD1`, gạo + dưa hấu, nón lá) · **chở dừa** (máy xanh lá `#3FAE5A`, thùng vàng `#FFC93C`, đầy dừa xanh, dù sọc đỏ trắng che bác tài) · **mui bạt** (máy cam `#F28C28`, thùng xanh ngọc `#22A6A0`, bạt xanh dương chằng dây vàng, thêm 2 đèn pha phụ) · **chở rơm** (máy xanh dương `#2F7DD1`, thùng đỏ `#E8453C`, đống rơm vàng + cờ đỏ) **[Đề xuất]**. Lệnh thử `?lxCar=goc|dua|bat|rom`.

