# GAME-DESIGN — game-03 · Ball Jump
> **Tên chốt (người dùng 2026-12-15): Bóng Đổi Màu · Color Bounce** (trước là "Ball Jump"). Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-22.
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất, chờ duyệt · `?` = chưa trả lời.
> Thiết kế: canvas "Ball Jump — Thiết kế game 3" (https://claude.ai/artifact/EvtkR1LZMTij52L3mcPWWB) — người dùng thích bản này (2026-11-22).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| ⭐ Mã game | `game-03` |
| ⭐ Vị trí trên bản đồ | **Thứ 10 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-03`) |
| ⭐ Tên game — Tiếng Việt | Ball Jump **[ND]** |
| ⭐ Tên game — English | Ball Jump **[ND]** |
| Tên tạm hay chính thức? | ? |
| Trạng thái | Đang làm — **bước 1 đã code (2026-11-22)**: cả cấp độ 1 và 2, hướng dẫn lần đầu, màn kết quả, âm thanh; chờ chơi thử trên Preview. Đã có icon + ảnh bìa (`resources/catalog/game-03/`). Đã có font riêng (câu 12) |

## A. Ý tưởng & thể loại

1. ⭐ **Ý tưởng một câu** → Chạm để quả bóng nảy và bay qua lại giữa bốn cạnh màn hình, mỗi cạnh chia thành các đoạn màu; bóng phải chạm đúng đoạn **cùng màu với bóng**, chạm đúng thì bóng đổi màu. **[ND]**
2. ⭐ **Thể loại** → Chạm điều khiển, phản xạ + nhận màu. **[ND]**
3. **Cảm xúc** → "Cay cú": thua vì canh sai hoặc nhìn nhầm màu. **[Đề xuất]**
4. **Game tham khảo** → Lối chơi giống Bird Jump (game 1) nhưng thay gai bằng đoạn màu. **Không có gai, không có sâu, không có vật thể rơi.** **[ND]** Code bay/nảy chép từ game 1 sang bundle `game-03` rồi sửa, không dùng chung file.
5. **Điểm đặc biệt** → Bốn cạnh đều là đoạn màu; bóng đổi màu sau mỗi lần chạm đúng.

## B. Bối cảnh & phong cách hình ảnh

6. **Bối cảnh** → Một "sân" khung dọc, nền xanh đêm, bốn cạnh là các thanh màu bo góc. **[Đề xuất, ND thích]**
7. **Nhân vật** → Quả bóng tròn viền trắng, có bóng đổ trong. **[ND]**
8. **Nhiều bối cảnh** → Chưa có.
9. **Cốt truyện** → Không cần.
10. ⭐ **Phong cách** → Phẳng, nền tối, màu tươi. **[Đề xuất, ND thích]**
11. ⭐ **Bảng màu** **[Đề xuất, ND thích]**
    | Vai trò | Mã |
    |---|---|
    | Nền ngoài | `#15172B` |
    | Vùng chơi | `#1E2140` |
    | Vòng điểm | `#23264A` |
    | Góc (trung tính) | `#3A3F6E` |
    | Màu đoạn / bóng: Đỏ | `#F0384B` |
    | Vàng | `#FFD23F` |
    | Xanh ngọc | `#22C9B5` |
    | Xanh dương | `#3D7BFF` |
    | Tím | `#B26BFF` |
    Màu chính (vùng bản đồ, màn tải): ? (đề xuất `#3D7BFF`).
12. **Phông chữ** → đang dùng trong code: **Fredoka SemiBold** cho số điểm, chữ "+1/+2" và chữ "BALL JUMP" (giống canvas) + **M PLUS Rounded 1c Bold** cho mọi câu chữ đã dịch (tiêu đề, nút, hướng dẫn, màn kết quả), vì Fredoka **không có dấu tiếng Việt**. Bản sao trong `fonts/` kèm `OFL-Fredoka.txt`, `OFL-MPLUSRounded1c.txt` (SIL OFL). **[ND duyệt 2026-12-12]**; canvas đã cập nhật cùng ngày (chữ: M PLUS Rounded 1c Bold, số + "BALL JUMP": Fredoka SemiBold). **2026-12-28**: tiêu đề VI đổi thành "BÓNG ĐỔI MÀU", dùng M PLUS Rounded 1c Bold (Fredoka thiếu Đ, Ổ); tiêu đề EN "COLOR BOUNCE" giữ Fredoka SemiBold. Canvas chưa cập nhật tiêu đề mới.

## C. Lối chơi

13. ⭐ **Vòng chơi cốt lõi** → Bóng bay ngang tốc độ đều, chạm màn hình → nảy lên rồi rơi (trọng lực), như Bird Jump. Chạm đúng đoạn cùng màu → +1, bật đi tiếp, **0,2 giây sau bóng đổi sang màu mới**. **[ND]**
14. ⭐ **Điều khiển** → Chạm bất kỳ đâu, một tay. **[ND]**
15. ⭐ **Hướng màn hình** → Dọc.
16. ⭐ **Bắt đầu ván** → Bóng nhấp nhô giữa màn hình, "Chạm để bắt đầu". **[Đề xuất]**
17. ⭐ **Kết thúc ván** → Thua khi chạm **đoạn khác màu bóng** ở bất kỳ cạnh nào. 1 mạng, chơi vô tận. **[ND]**
18. ⭐ **Thời lượng** → Tới khi thua.
19. ⭐ **Tính điểm** **[ND]**
    | Hành động | Điểm |
    |---|---|
    | Chạm đúng màu ở tường trái/phải | +1 |
    | Chạm đúng màu ở mép trên/dưới | +1 |
    | Chạm góc | 0 (chỉ nảy) |
    | Chạm **ngôi sao may mắn** cùng màu bóng | +2 |
20. **Vật phẩm** → **Ngôi sao may mắn** **[ND 2026-11-24]**: cứ đủ **10 điểm** (chạm cạnh) thì một ngôi sao **một màu** hiện ở chỗ ngẫu nhiên trong sân (cách cạnh ≥ 60, cách bóng ≥ 130, không đè số điểm), tồn tại **6 giây** (1,5 giây cuối nhấp nháy). Bóng **cùng màu** chạm vào → **+2**; bóng **khác màu** chạm vào → **thua** (như chạm sai đoạn). Chỉ có 1 ngôi sao mỗi lúc; **sao biến mất (bị ăn hoặc hết giờ) mới đếm tiếp 10 điểm** cho ngôi sao sau. Thời gian sống, khoảng cách: **[Đề xuất]**, chỉnh trong `T.star*` của `BallJump.ts`. Âm thanh `star_in` (sao hiện), `star` (ăn sao) trong `art-src/game-03/sfx.py`.
21. **Ngẫu nhiên** → Màu mới của bóng, thứ tự và chiều dài các đoạn màu.
22. **Vật lý** → Tự tính (vận tốc + trọng lực) như game 1.

### Luật va chạm (chốt 2026-11-22)

- **Điểm tính chạm** = tâm bóng chiếu lên cạnh. Rơi vào khe giữa 2 đoạn → tính theo đoạn gần hơn. **[ND đồng ý đề xuất]**
- **Tường trái/phải**: chạm đúng màu → +1, bật sang tường bên kia.
- **Mép dưới**: chạm đúng màu → +1, **nảy thẳng lên** (không đi ngang). **Mép trên**: chạm đúng màu → +1, **rơi thẳng xuống**. **[ND]**
  - Đang nảy thẳng, chạm màn hình vẫn nảy lên bình thường nhưng không đi ngang.
  - Lên tới **đỉnh** (với mép trên: sau một nhịp ngắn) → bóng tự bay ngang về **tường xa hơn** (đang ở nửa phải → sang trái, nửa trái → sang phải).
  - Trên bóng hiện **mũi tên nhỏ** chỉ hướng sắp bay.
- **Góc**: khối xám **nhỏ hơn bán kính bóng** (chỉ trang trí). Nếu chỉ chạm góc → nảy ra, không điểm, không thua. **[ND]**
- **Chạm 2 cạnh cùng lúc** (ở góc): **cả 2 đoạn phải đúng màu**, có 1 đoạn khác màu là **thua**. **[ND]**
- **Đổi màu đoạn**: cạnh mà bóng sắp bay tới **xếp lại màu đúng lúc bóng đổi màu** (0,2 giây sau khi chạm), đảm bảo luôn có đoạn trùng màu mới. **[ND đồng ý đề xuất]**

### Luật sinh đoạn màu (chốt 2026-11-22)

- **Mọi đoạn** (đúng hay sai màu) dài **ít nhất 50px** (trên màn rộng chuẩn 390; quy đổi theo tỉ lệ màn hình). **[ND]**
- **Tường trái/phải**:
  - Bắt đầu 2 đoạn, tăng dần, **tối đa 6 đoạn**. **[ND]**
  - Từ **3 đoạn trở lên**: chiều dài các đoạn **ngẫu nhiên**, không đều. **[ND]**
  - Số đoạn trùng màu bóng: **tối thiểu 1, tối đa 2**. Nếu đoạn trùng màu bị sinh ra **ngắn (sát 50px)** → sinh thêm **1 đoạn trùng màu thứ hai**. **[ND]** Ngưỡng "ngắn": đề xuất ≤ 60px, để là thông số chỉnh khi chơi thử. **[Đề xuất]**
- **4 góc**: hai đoạn gặp nhau ở mỗi góc (đầu tường trái/phải và đầu mép trên/dưới) **không được cùng màu** — tránh vùng màu hình chữ L để "cày" điểm ở góc (ND 2026-11-22). Cách làm: xếp lại cả 4 cạnh tới khi đủ điều kiện (cấp độ 2: tính cả đoạn mọc thêm ở đầu cạnh và đoạn bên cạnh nó).
- **Mép trên/dưới**: bắt đầu 2 đoạn, **tối đa 4 đoạn**, mỗi đoạn rộng **≥ 80px**, **luôn đúng 1 đoạn** trùng màu. **[ND]**
  - Cấp độ 1, khi mép chỉ có 2 đoạn: chiều rộng **7:3** (bên rộng chọn ngẫu nhiên), tránh lợi dụng mép dưới. **[ND, 2026-11-22]**

## D. Độ khó

23. ⭐ **Tăng theo** → Điểm (số đoạn màu tăng dần).
24. ⭐ **Bảng bậc — cấp độ 1 (0–119 điểm)** **[ND chốt 2026-11-22, theo đề xuất của Claude + 1 bậc ND thêm]**
    | Bậc | Điểm | Số màu dùng | Tường trái/phải | Chiều dài đoạn (trái/phải) | Mép trên/dưới |
    |---|---|---|---|---|---|
    | 1 | 0–4 | 3 | 2 | đều nhau | 2 |
    | 2 | 5–11 | 3 | 3 | **đều nhau** | 2 |
    | 3 | 12–18 | 3 | 3 | ngẫu nhiên | 2 |
    | 4 | 19–29 | 4 | 3 | ngẫu nhiên | 3 |
    | 5 | 30–44 | 4 | 4 | ngẫu nhiên | 3 |
    | 6 | 45–64 | 5 | 4 | ngẫu nhiên | 3 |
    | 7 | 65–89 | 5 | 5 | ngẫu nhiên | 4 |
    | 8 | 90–119 | 5 | 6 (trần) | ngẫu nhiên | 4 (trần) |
    - Bậc 2 "3 đoạn đều nhau" do ND thêm (2026-11-22) để người chơi tích lũy điểm trước khi chiều dài ngẫu nhiên; các mốc sau dời theo. **[ND]**
    - Tốc độ bay ngang cố định suốt ván.
    - Màu mới của bóng luôn khác màu hiện tại; hai đoạn cạnh nhau không cùng màu; đoạn sai màu chọn ngẫu nhiên trong các màu còn lại (được lặp). **[Đề xuất, ND không phản đối]**

    **Cấp độ 2 (từ 120 điểm)** **[ND, 2026-11-22]**
    - Tường trái/phải: **2–3 đoạn** (ngẫu nhiên mỗi lần xếp). Mép trên/dưới: **2 đoạn** (tối đa 2). 5 màu.
    - Sau khi cạnh xếp lại màu: **đoạn sai màu giãn ra, đoạn đúng màu co lại**, nhỏ nhất **60px**, đồng thời **co về một đầu ngẫu nhiên** (trượt dần lên/xuống; với mép: trái/phải) → người chơi phải chạm nhanh để đổi độ cao kịp. **[ND]**
    - **Tắt** luật "đoạn đúng ≤ 60px thì sinh thêm đoạn thứ hai" ở cấp độ 2. **[ND]**
    - Thông số co **[Đề xuất, chỉnh khi chơi thử]**: bắt đầu co ngay khi cạnh xếp lại màu; thời gian co tới 60px = 1,6 giây ở 120 điểm, giảm dần tới 1,0 giây ở 200+ điểm; co xong giữ 60px tới khi bóng chạm.
    - Mép trên/dưới **cũng co**, hướng co **ngẫu nhiên** (trái hoặc phải), không phụ thuộc hướng bóng đang bay. **[ND]**
    - Khi đạt 120 điểm: **không có thông báo riêng**, chỉ hiện chữ hiệu ứng "cấp độ cao" rồi biến mất sau **0,5 giây**. **[ND]** Nội dung chữ: **"Cấp độ cao!" / "Level up!"**. **[ND]**
25. **Đường cong** → Cấp độ 1 theo bậc (trần 6 đoạn tường, 4 đoạn mép); cấp độ 2 đổi kiểu: ít đoạn nhưng đoạn đúng co lại và trượt.
26. **Cân bằng** → ?
27. **"Suýt nữa"** → Mũi tên báo hướng sau khi nảy thẳng; đoạn trùng màu ngắn thì có đoạn thứ hai.
28. **Hướng dẫn lần đầu** → "Chạm để bay — chạm đúng màu của bóng". **[Đề xuất]**

## I. Gắn với MixMapG

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **70 điểm Tí Rơi Tháp**; đạt **40 điểm** ở game này → mở Dò Mìn.

## Còn mở

- Mốc điểm thật để mở Game 4 (đang tạm 50 để test).
- Màu chính của game trên bản đồ, icon, ảnh bìa, âm thanh.
- Tốc độ bay ngang, độ cao nảy (chỉnh khi chơi thử, mặc định như game 1).

## Ghi chú cài đặt (bước 1, 2026-11-22)

- Code: `scripts/BallJump.ts` (bundle `game-03`). Âm thanh tự tổng hợp: `art-src/game-03/sfx.py` → `sounds/` (bounce, score_0–4, wrong, levelup, button).
- Thông số chỉnh khi chơi thử nằm trong hằng `T` đầu file (tốc độ ngang 160 U/s ≈ 2 giây qua màn, nảy 357, trọng lực 1190, nảy mép dưới 456 (= 380 +20%, ND 2026-11-22), nhịp mép trên 0,25 s, đổi màu sau 0,2 s, đoạn ≥ 50 / mép ≥ 80, ngưỡng đoạn đúng thứ hai 60, cấp độ 2: co tới 60 trong 1,6 → 1,0 s).
- **Cách làm "cạnh sắp tới xếp lại màu"**: lúc bóng đổi màu (0,2 s sau lần chạm đúng cuối), **cả 4 cạnh** xếp lại cùng lúc, để dù bóng chạm cạnh nào tiếp theo cũng có đoạn màu mới. Chạm thêm một cạnh đúng trong 0,2 s đó thì tính lại 0,2 s.
- Chạm 2 cạnh cùng lúc (góc): cả 2 đúng → +1 (một lần), có 1 sai → thua.
- Cấp độ 2: đoạn đúng = đoạn dài nhất lúc xếp; co giữ một đầu (ngẫu nhiên), phần trống chuyển cho đoạn bên cạnh; nếu đoạn đúng nằm sát đầu cạnh mà co vào trong thì mọc thêm một đoạn sai màu từ 0 ở đầu cạnh (để hướng co luôn ngẫu nhiên, kể cả mép chỉ có 2 đoạn).
- Thử tự động (bot đơn giản): cấp độ 1 đạt ~84 điểm; cấp độ 2 bot chỉ thêm được vài điểm → **có thể quá khó**, cần người chơi thử và chỉnh `shrinkSlow` / `l2MinMatch`.
- Chỉnh sau lần chơi thử đầu (ND 2026-11-22): mép 2 đoạn chia 7:3; nảy mép dưới +20%; hiệu ứng vỡ mạnh hơn (18 mảnh + 14 tia trắng + vòng sóng, màn kết quả hiện sau 1,0 s); màn bắt đầu có mũi tên nhấp nháy chỉ hướng bay đầu tiên.
- Lên bậc ở cấp độ 1 (5, 12, 19, 30, 45, 65, 90 điểm): chữ đơn giản **"Lên trình" / "Level up"** bay lên nhẹ, mờ dần rồi biến mất trong 0,5 s (ND 2026-11-22). Đạt 120 vẫn là "Cấp độ cao!".
- Sửa sau chơi thử (ND 2026-11-22): thêm **vệt chấm trắng** phía sau bóng như bản thiết kế (10 chấm, mờ và nhỏ dần); **khung game full màn hình** (thanh màu sát mép màn hình, chỉ chừa tai thỏ / thanh home; nút tạm dừng của Core nằm đè lên góc trên trái, giống Bird Jump (ND: vị trí nút tùy từng game)); **bỏ chữ "Sai màu!"** khi thua (chỉ còn hiệu ứng vỡ + chớp đỏ + rung).
- Lệnh thử (chỉ Preview trình duyệt): `?ballStart=N` cho mỗi ván bắt đầu từ N điểm (giữ lại trên thanh địa chỉ nên tải lại trang vẫn còn). Kết hợp với lệnh Core `?play=10` (mở khóa tới game 3 và vào thẳng game sau splash): **`http://localhost:7456/?play=10&ballStart=119`** = vào thẳng Ball Jump, chạm đúng 1 lần là sang cấp độ 2. Bản build điện thoại bỏ qua. Điểm các ván này vẫn được lưu.
- **Cấp độ 2 chia bậc (ND 2026-11-22)** — thay cho "2–3 đoạn ngẫu nhiên" và "1,6 → 1,0 s":
  | Điểm | Tường trái/phải | Tốc độ co | Thời gian co tới 60px |
  |---|---|---|---|
  | 120–135 | 2 đoạn | gốc (đã giảm 60% so với bản đầu) | 4,0 s |
  | 136–150 | 2 đoạn | +30% | ~3,1 s |
  | 151+ | 3 đoạn | thêm +10% | ~2,8 s |
  Mép trên/dưới luôn 2 đoạn. Lên bậc ở 136 và 151 cũng hiện "Lên trình".

## Chỉnh 2026-12-15 (người dùng)

- **Bộ 7 màu, xáo ngẫu nhiên mỗi ván**: đỏ `#F0384B`, vàng `#FFD23F`, xanh dương `#3D7BFF`, xanh ngọc `#22C9B5`, tím `#B26BFF`, cam `#FF8A1F`, hồng `#FF6FC8`. Mỗi ván xáo thứ tự; các bậc vẫn dùng 3 / 4 / 5 màu đầu như cũ (độ khó không đổi), nên mỗi ván có một bộ màu khác. Code: `ALL_COLORS`, `shufflePalette()` trong `BallJump.ts`.
