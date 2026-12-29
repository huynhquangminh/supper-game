# Game 17 — Đấu Trường (Arena Brawl) — tên tạm

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Ý tưởng người dùng 2026-12-19: đấu trường La Mã hình tròn, màn hình dọc; 4 cửa, kẻ địch đi ra từ cửa; kéo tay để di chuyển, chạm để chém; sống sót càng lâu càng tốt.
> Dòng **[Đề xuất]** = Claude tự chọn, chờ người dùng duyệt / chỉnh sau khi chơi thử. Không có dấu là người dùng đã chốt.
> Canvas thiết kế: https://claude.ai/artifact/8pzJRwvMRGLZKqEGPJpQ5K (4 nhân vật + kẻ địch · Màn chơi · Vật phẩm và hiệu ứng · Bảng độ khó · Hero).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-17` |
| Vị trí | **Thứ 13 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-17`) |
| Tên VI / EN | **Đấu Trường** / **Arena Brawl** [Đề xuất, tên tạm] |
| Trạng thái | **Bước 1 đã code 2026-12-19** (`scripts/DauTruong.ts`), chờ chơi thử. Lệnh thử: `?daGod=1` (không mất máu), `?daScore=N` (bắt đầu với N điểm), `?daSword=1` (Kiếm Dài rơi ngay và liên tục) |

## A. Ý tưởng & thể loại

1. Đấu sĩ đứng giữa đấu trường tròn; kẻ địch liên tục bước ra từ 4 cửa và tiến về phía mình. Kéo tay để né, chạm để chém. Hạ càng nhiều càng nhiều điểm, hết máu là thua.
2. Thể loại: hành động sinh tồn vô tận (arena survival), nhìn từ trên xuống, nhân vật vẽ nhìn ngang.
3. Cảm xúc: dồn dập, bị vây dần; chỉ né thì địch đông lên và sẽ bị chém, nên buộc phải đánh → "cay, chơi lại".
4. Tham khảo lối chơi kiểu sinh tồn trong đấu trường (kẻ địch kéo tới từ nhiều phía). Chỉ giữ lối chơi; **tên, hình, âm thanh tự làm**.
5. Điểm riêng: chỉ một nút chém (chạm), hướng chém do hướng kéo tay quyết định; nhát chém chỉ trúng phía trước mặt nên phải tính hướng đứng.

**Không bạo lực**: hình khối hoạt hình, không máu. Chém trúng: tia sáng trắng + kẻ địch giật lùi. **Kẻ địch bị hạ thì hóa đen rồi tan thành khói** (người dùng 2026-12-19, giống game xe tăng). Mình bị chém: nhân vật nháy đỏ, mất máu.

## B. Bối cảnh & hình ảnh

6. **Đấu trường La Mã ngày xưa** (người dùng: không để nền đơn điệu): trời chạng vạng tím `#2A2140`; mặt tiền đá vàng 2 tầng vòm cửa, cờ đỏ viền vàng; vòng **khán đài đầy người xem** nhiều màu quanh sân; tường sân đá nâu; sàn cát; phía dưới nền đá, 2 cột đá, 2 đuốc lửa.
7. Nhân vật: đấu sĩ khối vuông theo layer gốc của người dùng (đầu vuông có khe mắt, thân khối, 2 chân, viền xanh đen đậm `#1B2030`). Mỗi nhân vật cầm 1 vũ khí (kiếm; riêng Lực Sĩ Rìu cầm rìu, người dùng 2026-12-27). 4 nhân vật, xem mục "Nhân vật mở bằng QC".
8. Một bối cảnh duy nhất [Đề xuất]; để sau: ban ngày / đêm đuốc.
10. Phẳng, viền đen đậm, vẽ bằng Graphics theo từng khối (đầu, thân, chân, vũ khí, phụ kiện) để cử động từng lớp: nhún khi đứng, bước khi đi, vung kiếm khi chém.
11. Màu [Đề xuất]: **màu chính `#9A6A3A` (đồng cổ)** · viền `#1B2030` · cát `#E0C08A` · tường sân `#6B4A2E` · đá `#B88D5E` · trời `#2A2140` · máu/HP `#E5484D` · chữ cổ vũ `#FFD45C` / `#FFB86B` / `#FF6B6B` · mắt kẻ địch `#FF4D4D`.
12. **Font** [Đề xuất, theo canvas]: **Be Vietnam Pro 800 / 600 / 500** (đủ dấu tiếng Việt, SIL OFL):
    - 800: tên game (~56), số điểm HUD (~34), nút Chơi (~24), chữ cổ vũ (17–24, viền đen 2px).
    - 600: nhãn, nút phụ (13–15). 500: chữ thường (11–14).
    - Nếu muốn font tiêu đề "cổ La Mã" hơn: chọn font có đủ dấu (Cinzel **thiếu dấu**), sửa canvas trước rồi mới code.

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (địch chưa ra; cú chạm bắt đầu không chém). Code: `showWait` / `endWait`.

13. Vòng chơi: thấy kẻ địch bước ra → kéo tay quay mặt về phía nó → chạm chém → lùi né nhát của con khác → nhặt vật phẩm.
14. **Điều khiển** (người dùng chốt 2026-12-19):
    - **Kéo tay ở bất kỳ đâu** (thường ở nửa dưới màn hình): nhân vật di chuyển theo độ dời của ngón tay [Đề xuất: tỉ lệ 1:1, tối đa ~260 px/s; nhân vật không ra khỏi sàn cát].
    - **Tự quay mặt theo hướng kéo ngang**: kéo sang trái → quay trái, kéo sang phải → quay phải. Kéo thẳng lên/xuống giữ hướng cũ. Đổi hướng = lật hình (scale X = −1).
    - **Chạm 1 lần = chém xuống ngay** (không có chạm 2 lần). [Đề xuất] chạm = nhấc ngón trong 0,25 s, dời < 12 px; đang kéo thì chạm bằng ngón thứ hai. Hồi chiêu ~0,35 s.
    - Nhát chém trúng **vùng phía trước mặt** [Đề xuất: tầm ~58 px]; **mỗi nhát chỉ trúng 2 kẻ địch gần nhất** (người dùng 2026-12-19; có Kiếm Dài thì 4), không trúng cả đám đang tụ lại.
    - Máy tính (Preview): WASD/mũi tên đi, Space chém.
15. Dọc. **Sân to hơn** (người dùng 2026-12-19: sàn cát bán kính 178, tường 194, khán đài 218 trên khung rộng 390; khán đài tràn ra hai mép màn hình). **Sân dời lên trên** (người dùng: tay điều khiển ở dưới sẽ che): HUD trên cùng → mặt tiền đấu trường → sân tròn (tâm khoảng 46% chiều cao màn hình) → nửa dưới là vùng kéo tay (nền đá, cột).
16. Bắt đầu: màn bắt đầu → Chơi → nhân vật đứng giữa sân, "3-2-1-ĐẤU!" [Đề xuất] → kẻ địch đầu tiên ra.
17. **Kết thúc**: **100 máu, 1 thanh liền** (không chia nấc), xanh lá khi đầy → vàng → đỏ khi cạn (người dùng 2026-12-19). Bị chém: **cấp 1 −15, cấp 2 −25, cấp 3 −40**, hiện chữ "−15 MÁU" trên đầu (người dùng). [Đề xuất] miễn 0,8 s sau khi bị chém (nhấp nháy). **Không giới hạn thời gian, không đồng hồ cát** (người dùng 2026-12-19). Hết máu = thua.
18. [Đề xuất] Người mới ~45–90 giây, người giỏi 4–6 phút.
19. **Tính điểm** (người dùng chọn tính điểm thuần):

    | Hành động | Điểm |
    |---|---|
    | Hạ kẻ địch cấp 1 | +1 |
    | Hạ kẻ địch cấp 2 | +2 |
    | Hạ kẻ địch cấp 3 | +3 |

20. **Vật phẩm** (người dùng chốt 2026-12-19; bỏ Chém Xoay, bỏ Giày Gió). **Vùng Khiên rơi từ 5 điểm** (người dùng); **Bình Máu rơi bất cứ lúc nào còn dưới 50 máu** (đồng hồ riêng: 1,5 s sau khi tụt dưới 50, rồi mỗi 6 s nếu vẫn dưới 50 [Đề xuất]); mỗi loại tối đa 1 trên sân, ngẫu nhiên trên sàn, đi qua là nhặt; nằm 8 s, nhấp nháy 2 s cuối rồi biến mất; tối đa 1 vật phẩm trên sân [Đề xuất]. Tần suất theo bảng độ khó (15 s → 12 s).

    | Vật phẩm | Hình | Tác dụng |
    |---|---|---|
    | **Bình Máu** | bình thuốc đỏ có nút gỗ | +30 máu [Đề xuất] (tối đa 100). **Chỉ rơi khi còn dưới 50 máu** (người dùng) |
    | **Kiếm Dài** (người dùng 2026-12-29) | đồng tròn đỏ có thanh kiếm chéo | Vũ khí dài ra **5 giây**, **mỗi nhát chém trúng tối đa 4 kẻ địch** (bình thường 2). [Đề xuất] tầm 58 → 92 px, vùng cao 26 → 34 px, vệt chém to màu vàng; rơi từ 10 điểm, 18 s một lần (đồng hồ riêng). Mỗi địch trúng vẫn mất 1 nhát. Lực Sĩ Rìu thì rìu dài ra. Hình chưa có trên canvas |
    | **Vùng Khiên** | vùng sáng xanh nửa vòng **sau lưng** (không phải đeo khiên) | Chặn mọi nhát chém từ phía sau trong 10 s [Đề xuất]. Phía trước vẫn mất máu. "Phía sau" = kẻ địch đứng ở phía ngược hướng mặt |
    
21. **Ngẫu nhiên**: kẻ địch ra cửa nào, loại nào (theo tỉ lệ ở bảng độ khó), lúc nào chém; vật phẩm loại nào, rơi chỗ nào (không rơi sát kẻ địch [Đề xuất]).
22. Không vật lý; di chuyển đơn giản. Nhân vật và kẻ địch bị giữ trong sàn cát tròn; kẻ địch đẩy nhau ra để không chồng lên nhau [Đề xuất]. Nhát chém của kẻ địch **không** trúng kẻ địch khác [Đề xuất].

### Thanh nộ, liên hoàn, khán giả (người dùng 2026-12-27)

- **Thanh nộ** (dưới thanh máu): mỗi nhát chém trúng nạp 10% [Đề xuất]. Đầy thì nhấp nháy chữ "ĐẦY NỘ! GIỮ NGÓN TAY ĐỂ CHÉM XOAY"; **giữ yên một ngón tay 0,35 s** [Đề xuất] → **chém xoay** quanh người, **hạ tối đa 5 kẻ địch** gần nhất trong tầm ~74 px (bất kể cấp), không bị chém trong 0,4 s, thanh nộ về 0.
- **Liên hoàn**: hạ kẻ địch cách nhau dưới 2 s; từ ×3 hiện chữ "LIÊN HOÀN ×n" (chưa nhân điểm).
- **Khán giả reo hò**: liên hoàn ×4, ×8, ×12… [Đề xuất] → người trên khán đài nhảy lên, tiếng reo, chữ "KHÁN GIẢ REO HÒ!"; 50% [Đề xuất] ném xuống một **bình máu nhỏ** (+15 máu) gần người chơi.
- **Khán giả la ó**: bị chém 3 lần trong 6 s [Đề xuất] → tiếng la ó, chữ "KHÁN GIẢ LA Ó!" (tối đa mỗi 8 s).

### Kẻ địch

- **Vào ván có sẵn 3 kẻ địch**, mỗi con ra từ một cửa khác nhau (người dùng 2026-12-19).
- **4 cửa luôn mở**; sau đó cứ **ngẫu nhiên 1,5–2,5 giây** (người dùng 2026-12-19, trước 2–4 s) có 1 kẻ địch bước ra từ **một cửa bất kỳ** (người chơi không biết trước). **Không giới hạn số kẻ địch** trên sân (người dùng 2026-12-19); chỉ có **giới hạn ẩn ~30** để máy không giật (người dùng đồng ý).
- Kẻ địch **đi về phía người chơi**, luôn quay mặt về người chơi; **khoảng một nửa vòng ra sau lưng** người chơi (người dùng 2026-12-19: không chỉ đứng trước mặt; tỉ lệ 1/2 là [Đề xuất]), người chơi quay mặt thì chúng lại vòng ra sau; mỗi con **chém ngẫu nhiên mỗi 2–4 giây**, **không báo trước** (người dùng không đồng ý dấu "!"), chỉ trúng khi người chơi ở trong tầm phía trước mặt nó.
- **Thanh máu trên đầu chỉ ở kẻ địch cấp 2–3** (người dùng 2026-12-20: bỏ ở cấp 1), chia ô = số nhát cần chém. **Mắt đỏ** để phân biệt với người chơi.
- **Cung Thủ** (người dùng 2026-12-20): **từ 40 điểm** thỉnh thoảng một Cung Thủ ra sân thay cho kẻ địch cấp 1 [Đề xuất: 22% mỗi lượt; **tối đa 3 cùng lúc** (người dùng 2026-12-27); không tính vào đếm cấp 1]. Đi tới **rìa sân**, đứng lại, **hiện dấu "!" trên đầu** (khoảng 0,75 s) và **chốt mục tiêu** đúng chỗ người chơi đứng lúc đó; rồi bắn: **mũi tên bay thẳng tới chỗ đã chốt, không đuổi theo** người chơi; trúng người chơi trên đường bay thì −15 máu, hụt thì cắm xuống cát rồi mờ đi. Bắn xong đi dọc rìa sang chỗ khác rồi bắn tiếp. Không chém gần. Vùng Khiên chặn được mũi tên bay từ phía sau. 1 nhát chém là hạ, +2 điểm [Đề xuất].

| Kẻ địch | Cấp | Số nhát | Điểm | Mình mất khi bị chém | Tốc độ đi | Tầm chém | Ra từ điểm |
|---|---|---|---|---|---|---|---|
| Ngư Thủ (đinh ba + lưới) | 1 | 1 | +1 | −15 máu | Nhanh | Xa | 0 |
| Lính Gậy (gậy gỗ) | 1 | 1 | +1 | −15 máu | Vừa | Ngắn | 0 |
| Lính Giáo (giáo ngắn) | 1 | 1 | +1 | −15 máu | Vừa | Xa | 10 |
| **Lính Rìu** (áo xanh xám, áo da, râu, rìu) | 1 | 1 | +1 | −15 máu | Vừa | Vừa | 0 |
| Lính Khiên (khiên đỏ + kiếm ngắn) | 2 | 2 | +2 | −25 máu | Chậm | Ngắn | theo số lượng (dưới) |
| Mũ Ưng (khiên vuông + kiếm cong) | 2 | 2 | +2 | −25 máu | Nhanh | Vừa | theo số lượng (dưới) |
| Gã Khổng Lồ (búa tạ, to hơn) | 3 | 3 | +3 | −40 máu | Rất chậm | Rộng | theo số lượng (dưới) |
| **Thủ Lĩnh Chùy** (giáp thép, mào đỏ, áo choàng, chùy gai) | 3 | 3 | +3 | −40 máu | Vừa | Vừa | theo số lượng (dưới), thay phiên ngẫu nhiên với Gã Khổng Lồ |
| **Cung Thủ** (mũ trùm xanh, cung + ống tên) | 1 | 1 | **+2** | −15 máu (mũi tên) | Vừa (đi dọc rìa sân) | Bắn xa | từ 40 điểm |

Số nhát / cấp và sát thương người dùng chốt; tốc độ, tầm chém, điểm, mốc xuất hiện là [Đề xuất].

## D. Độ khó

23. **Kẻ địch cấp 2 / 3 ra theo số lượng** (người dùng 2026-12-19, thay tỉ lệ theo điểm): **cứ 10 kẻ địch cấp 1 ra sân thì có thêm 2 kẻ địch cấp 2** (Lính Khiên / Mũ Ưng ngẫu nhiên), **cứ 20 kẻ địch cấp 1 thì có 1 Gã Khổng Lồ**; chúng ra ở các lượt kế tiếp. **Từ 90 điểm trở lên** (người dùng 2026-12-20): cứ thêm **5 điểm** thì ra ngay **1 kẻ địch cấp 2**, cứ thêm **10 điểm** thì ra ngay **1 Gã Khổng Lồ** (cộng thêm vào luật đếm cấp 1). Cột "Tỉ lệ cấp" trong bảng dưới không còn dùng. Phần còn lại tăng theo **điểm của ván**. Nhịp ra kẻ địch **không đổi** (2–4 s); áp lực tăng vì kẻ địch dồn đông nếu không chém, và vì địch cấp cao + nhanh hơn khi điểm cao.
24. Bảng độ khó [Đề xuất, số liệu chỉnh sau khi chơi thử]:

    | Chặng | Điểm | Tỉ lệ cấp 1 / 2 / 3 | Tốc độ địch | 1 vật phẩm mỗi |
    |---|---|---|---|---|
    | 1. Khởi động | 0–9 | 100 / 0 / 0 (Ngư Thủ, Lính Gậy) | 1,00× | 15 s |
    | 2. Nóng máy | 10–24 | 85 / 15 / 0 (+ Lính Giáo, Lính Khiên) | 1,05× | 15 s |
    | 3. Khán đài dậy sóng | 25–49 | 65 / 30 / 5 (+ Mũ Ưng, Gã Khổng Lồ tối đa 1) | 1,10× | 14 s |
    | 4. Đấu sĩ thật | 50–99 | 50 / 35 / 15 | 1,15× | 13 s |
    | 5. Huyền thoại | 100–149 | 40 / 40 / 20 (tối đa 2 Gã Khổng Lồ) | 1,20× | 12 s |
    | 6. Vô tận | 150+ | 30 / 45 / 25; cứ +50 điểm địch nhanh thêm 0,05× | 1,25× → | 12 s |

25. Tăng theo bậc; trần tốc độ địch [Đề xuất] 1,5×.
26. [Đề xuất] Người mới đạt mốc mở khóa game 18 sau ~5–8 ván; điểm trung bình ~20–30; người giỏi 80+.
27. "Suýt nữa": kẻ địch luôn thấy rõ (bước ra từ cửa, mắt đỏ, thanh máu), tầm chém nhìn được qua động tác vung vũ khí; bị chém là do đứng trước mặt địch.
28. Hướng dẫn lần đầu: màn "Cách chơi" (kéo tay = đi + quay mặt, chạm = chém, đi qua = nhặt vật phẩm), chạm để bỏ qua; mở lại bằng nút Cách chơi (icon dấu hỏi).

## E. Nhận diện game

| # | Mục | Trả lời |
|---|---|---|
| E1 | Màu chính | `#9A6A3A` [Đề xuất] |
| E2 | Icon | **Đã làm 2026-12-19**: Tân Binh giơ kiếm trên sân tròn có vòng khán đài; `art-src/game-17/gen.py` |
| E3 | Ảnh bìa | **Đã làm 2026-12-19**: mặt tiền La Mã + sân tròn, Tân Binh chém giữa sân, Lính Gậy / Lính Khiên / Ngư Thủ bước ra từ cửa, chữ "ĐẤU TRƯỜNG" |

## F. Hình ảnh trong game

Vẽ bằng Graphics theo canvas (component Hero): Tân Binh, Sừng Trâu, Bách Phu Trưởng, Nhà Vô Địch; 6 kẻ địch; bối cảnh đấu trường; vật phẩm; tia chém, tia sáng trúng, khói tan, chữ cổ vũ.

**Chữ cổ vũ** (người dùng 2026-12-19): bật trên đầu kẻ địch, nảy rồi mờ dần ~0,8 s, cấp càng cao chữ càng to [Đề xuất về câu chữ]:

| Khi | VI | EN |
|---|---|---|
| Chém trúng cấp 2–3 (chưa gục) | TRÚNG RỒI! · THÊM NHÁT NỮA! | HIT! · ONE MORE! |
| Hạ cấp 2 | TUYỆT! · ĐẸP LẮM! | GREAT! · NICE ONE! |
| Hạ cấp 3 | QUÁ ĐỈNH! · VÔ ĐỊCH! | AWESOME! · CHAMPION! |

ℹ️ Nút tạm dừng Core đè góc trên trái; HUD chừa trống chỗ đó (thanh máu bắt đầu từ x ≈ 72).

## G. Âm thanh

Tự tổng hợp bằng `art-src/game-17/sfx.py` (**đã làm 2026-12-19**: hit, swing, smoke, hurt, fight, button, lose, pickup, block).

| Âm thanh | Khi |
|---|---|
| **"bịch bịch"** (2 tiếng trầm, nhanh) | chém trúng kẻ địch (người dùng 2026-12-19) |
| "vút" nhẹ | chém hụt |
| phụt khói | kẻ địch tan |
| khán giả hò reo [Đề xuất] | hạ cấp 3 |
| tiếng rên ngắn + nháy đỏ | mình bị chém |
| leng keng | nhặt vật phẩm |
| cánh cửa gỗ kẽo kẹt [Đề xuất] | kẻ địch bước ra |
| thua / kỷ lục mới | màn kết quả |

**Nhạc nền** (người dùng 2026-12-24): `music.wav` tự tổng hợp (`art-src/game-17/music.py`), 34,3 s lặp liền mạch, Rê thứ, 112 nhịp/phút: trống trận, tiếng khiên, kèn đồng. Phát ở màn bắt đầu, cách chơi và trong ván; dừng khi tạm dừng, tắt khi thua.

## H. Màn hình & chữ

35. Màn bắt đầu (tên game, kỷ lục, **hàng nhân vật**, nút Chơi, nút Cách chơi) → Cách chơi → Chơi → Kết quả (bố cục chung) → Chơi lại / Về bản đồ.
36. Trong ván: thanh **MÁU** 5 ô (trên trái, sau nút tạm dừng), **điểm** + "Kỷ lục n" (trên phải); kẻ địch có thanh máu trên đầu; chữ cổ vũ.
37. Chữ song ngữ (namespace `game-17`) [Đề xuất]:

| Khóa | Tiếng Việt | English |
|---|---|---|
| `title` | ĐẤU TRƯỜNG | ARENA BRAWL |
| `start.play` | Chơi | Play |
| `start.howto` | Cách chơi | How to play |
| `hud.hp` | MÁU | HP |
| `minusHp` / `plusHp` | −{n} MÁU / +{n} MÁU | −{n} HP / +{n} HP |
| `blocked` | CHẶN! | BLOCKED! |
| `hud.best` | Kỷ lục {n} | Best {n} |
| `howto.drag` | Kéo tay: đi và quay mặt | Drag: move and turn |
| `howto.tap` | Chạm: chém | Tap: slash |
| `howto.item` | Đi qua: nhặt vật phẩm | Walk over: pick up items |
| `start.fight` | ĐẤU! | FIGHT! |
| `item.potion` / `item.shield` / `gotSword` | Bình Máu / Vùng Khiên / Kiếm Dài | Potion / Back Guard / Long Blade |
| `cheer.*` | (bảng chữ cổ vũ) | |

## Nhân vật mở bằng QC

Hàng nhân vật ở màn bắt đầu: **chạm nhân vật đã mở để chọn**, nhân vật đã chọn được giữ cho các ván sau (người dùng 2026-12-24, thay cho bốc ngẫu nhiên mỗi ván); vòng viền vàng = nhân vật đang chọn; khóa = mờ + ổ khóa + "Xem QC" (xem hết thì mở và chọn luôn). Lưu trong `ctx.storage` (khóa `heroes`, `heroSel`).

| Nhân vật | Mô tả | Mở |
|---|---|---|
| **Tân Binh** · Recruit | sát layer gốc: thân xanh nhạt, trường kiếm chéo chuôi vàng | Có sẵn |
| **Lực Sĩ Rìu** · Axe Brawler | áo vàng nghệ, dây đeo da, khăn đỏ, râu, **rìu một lưỡi vuông** (người dùng 2026-12-27, thay Sừng Trâu) | Có sẵn |
| **Bách Phu Trưởng** · Centurion | mũ bạc mào đỏ ngang, giáp vàng nhiều lớp, áo choàng đỏ, kiếm dài | QC có thưởng |
| **Nhà Vô Địch** · Champion | giáp vàng, chùm lông tím, nguyệt quế, áo choàng tím, kiếm sáng, quầng sáng + sao lấp lánh | QC có thưởng |

Chỉ khác hình, không khác sức mạnh [Đề xuất]. **Đã code 2026-12-19** (lưu khóa `heroes` trong storage của game; Nhà Vô Địch trong game chưa có quầng sáng / sao lấp lánh như canvas).

## I. Gắn với Core / GameHost

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **60 điểm Lăn Bi**; đạt **45 điểm** ở game này → mở Nối số (2026-12-27, trước là Làm Toán).
40. Lưu trên máy: nhân vật đã mở, đã xem cách chơi.
41. Không cần lệnh GameHost mới (`requestRewardedAd` đã có).

## J. Phạm vi

42. **Bước 1 (MVP)**: sân tròn + nền đấu trường, Tân Binh, kéo/quay mặt/chém, 3 kẻ địch cấp 1 ra từ 4 cửa, thanh máu, điểm, thua, màn bắt đầu / kết quả.
    **Bước 2**: kẻ địch cấp 2–3, bảng độ khó, vật phẩm, chữ cổ vũ, khói tan, âm thanh.
    **Bước 3**: hàng nhân vật + QC, icon + ảnh bìa, nhạc nền, khai báo `GameCatalog.ts`.
43. Để sau: bối cảnh đêm, đòn đặc biệt.
44. Giới hạn ẩn ~30 kẻ địch; mỗi kẻ địch vẽ Graphics một lần rồi chỉ di chuyển/lật node (không vẽ lại mỗi khung hình).
