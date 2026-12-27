# GAME-DESIGN — game-09 · Né Gai / Spike Dodge
> **Tên chốt (người dùng 2026-12-15): Né Gai · Spike Dodge**. Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-24 (ý tưởng của người dùng, thiết kế màn hình người dùng **duyệt 2026-11-24**; **bước 1 đã code**: chướng ngại loại 1–4).
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất (người dùng đồng ý cả bản thiết kế 2026-11-24, các số liệu chỉnh khi chơi thử).
> Thiết kế hình: canvas "Game mới — Nhân vật cục đen khăn đỏ" (https://claude.ai/artifact/RPTwqSwfEuvU3zrP1RvDMh): Hiệu ứng bay + vệt mờ, Nhân vật — chi tiết, 1. Màn bắt đầu, 2. Cách chơi, 3. Trong ván, 4. Kết quả, Luật chơi + độ khó, Chướng ngại vật — gợi ý.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-09` |
| Vị trí trên bản đồ | **Thứ 17 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-09`) |
| Tên game (VI / EN) | **Né Gai** / **Spike Dodge** — tên tạm **[Đề xuất, ND đồng ý 2026-11-24]** |
| Trạng thái | **Bước 1 đã code 2026-11-24** (`scripts/NeGai.ts`, bundle `game-09`) |

## A. Ý tưởng

1. **Ý tưởng** → Nhân vật cục đen quấn khăn đỏ, 3 sợi tóc vuốt ngược, chạy qua lại trên sàn né bóng và bóng gai rơi vào từ hai bên; chạm là thua. Điểm = thời gian sống. **[ND]**
2. **Thể loại** → Né tránh, endless, vật lý nảy.
3. Điểm đặc biệt: bóng **nảy theo quán tính** và **xuyên mép** (ra mép trái hiện ở mép phải) **[ND]**; nhân vật cũng xuyên mép **[Đề xuất]**.

## B. Phong cách

7. **Nhân vật** **[ND]**: cục đen tròn méo `#151515`, khăn đỏ `#E3262B` quấn trán, nút buộc sau gáy, 2 đuôi khăn bay; **3 sợi tóc vuốt ngược**; 2 chân ngắn, mắt trắng. Khi chạy/nhảy: thân nghiêng, vệt mờ xám + đỏ kéo phía sau (khung "Hiệu ứng bay + vệt mờ").
10. Phẳng tối giản, nền giấy `#F4F4F2`, sàn là vạch đen dày, dưới sàn `#E7E7E3`.
11. Bảng màu: đen `#151515`, đỏ `#E3262B` (**màu chính**), bóng thường xanh `#2F5BEA`, bóng gai xám `#3A3F4A` / lõi `#4D5461`, bánh gai nâu `#B8641E` / `#D9873A`, sao vàng `#FFC23D`, xám vệt mờ `#C4C4C2`.
12. **Font** (Google Fonts, SIL OFL, có tiếng Việt; bản tĩnh cắt còn Latin + tiếng Việt ở `fonts/` + file giấy phép):
    - **Bungee** (400): tên game "NÉ GAI" (64), "SPIKE DODGE" (16, đỏ, giãn chữ), số điểm trong ván (54), số sao (16), "CÁCH CHƠI" (28), "HẾT VÁN" (24), điểm ở kết quả (80), "KỶ LỤC MỚI!" (13), nút chính CHƠI (22) / CHƠI LẠI (20), "+2" (22), số trong dòng chữ (kỷ lục, +1/+2).
    - **Montserrat Bold 700**: nút phụ (Cách chơi, Về bản đồ 16), "ĐIỂM" (12, giãn chữ), "Kỷ lục:" (15), dòng mở khóa (14).
    - **Montserrat SemiBold 600**: chữ hướng dẫn (15), dòng thống kê kết quả (14), hạng (14), "Chạm ra ngoài để bỏ qua" (12).

## C. Lối chơi (bước 1)

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (cú chạm bắt đầu không làm nhảy; giữ tay kéo tiếp được luôn). Code: `showWait` / `endWait`.

13. Né bóng, nhảy lấy sao.
14. **Điều khiển** **[ND + Đề xuất]**:
    - **Chạm nhanh** (không kéo) bất kỳ đâu → **nhảy** (chỉ khi đứng trên sàn; chạm sớm trước khi chạm đất ~0,12 s vẫn tính).
    - **Vuốt / kéo ngang** → chạy theo hướng vuốt; **giữ tay thì chạy tiếp**, đổi hướng tay thì đổi hướng chạy, **thả tay thì dừng dần**. Ngón thứ hai chạm nhanh trong lúc ngón kia đang giữ → nhảy.
    - Thử trên máy tính: ←/→ hoặc A/D chạy, Space / ↑ / W nhảy.
    - Nhân vật xuyên mép trái–phải như bóng.
15. Dọc. **[ND]**
16. Bắt đầu: màn bắt đầu (Chơi / Cách chơi); lần đầu bấm Chơi thì hiện "Cách chơi" trước.
17. **Thua**: chạm bất kỳ chướng ngại nào (1 mạng). **[ND]** Hitbox rộng lượng (nhỏ hơn hình ~10–15%).
19. Điểm **[ND]**:
    | Hành động | Điểm |
    |---|---|
    | Sống mỗi giây | +1 |
    | Nhảy chạm ngôi sao | +2 |
20. **Ngôi sao** **[Đề xuất]**: lơ lửng ở độ cao phải nhảy mới chạm, tối đa 2 sao cùng lúc, mỗi 3–5 giây thêm 1 sao, sao biến mất sau 6 giây (nhấp nháy 1,5 giây cuối).
22. Vật lý: trọng lực, bóng nảy trên sàn giữ độ cao nảy cố định theo cỡ (kiểu "quán tính"), vận tốc ngang không đổi.

### Chướng ngại (bộ gợi ý 8 loại; **bước 1 code loại 1–4**)
| # | Loại | Mở từ | Mô tả | Đã code |
|---|---|---|---|---|
| 1 | Bóng thường (xanh) | đầu ván | **cỡ ngẫu nhiên 32–56** (đường kính, màn 390), rơi vào từ mép trái/phải, nảy cao 240–300, ngang 80–116/s, xuyên mép, nảy mãi | ✅ |
| 2 | Bóng gai (xám) | 20 giây | **cỡ ngẫu nhiên 40–64**, nặng, nảy thấp 110–150, ngang 140–180/s, xoay, xuyên mép | ✅ |
| 3 | Bóng rơi thẳng (xanh) | 30 giây | bóng đổ đỏ trên sàn to dần ~1 giây rồi bóng rơi từ trên xuống, nảy 1–2 lần rồi vỡ | ✅ |
| 4 | Bánh gai lăn (nâu) | 45 giây | lăn sát sàn từ mép này qua mép kia rồi biến mất (không xuyên mép); phải nhảy qua | ✅ |
| 5 | Phi tiêu bay ngang | 60 giây | vạch đỏ báo độ cao; thấp → nhảy, cao → đừng nhảy | để sau |
| 6 | Sàn gai | 80 giây | đoạn sàn nháy sọc đỏ rồi trồi gai 2 giây | để sau |
| 7 | Bóng tách đôi (tím) | 100 giây | chạm sàn tách 2 bóng nhỏ | để sau |
| 8 | Bóng đuổi (cam) | 120 giây | đuổi chậm ~5 giây rồi nổ; không xuyên mép | để sau |

- Mọi vật rơi vào từ hai bên đều **báo trước 1 giây**: mép đó nháy tab đỏ có dấu **!** ở đúng độ cao (kèm tiếng "tít tít").
- **Tổng tối đa 8 vật cùng lúc.**

## D. Độ khó — tăng theo số chướng ngại **[ND]** (số liệu **[Đề xuất]**)

| Thời gian sống | Bóng thường | Bóng gai | Sự kiện |
|---|---|---|---|
| 0–10 s | 1 | 0 | |
| 10–20 s | 2 | 0 | |
| 20–35 s | 2 | 1 | |
| 35–50 s | 3 | 1 | từ 30 s: bóng rơi thẳng mỗi 6–9 s |
| 50–70 s | 3 | 2 | từ 45 s: bánh gai lăn mỗi 7–10 s |
| từ 70 s | +1 bóng mỗi 20 s (xen kẽ thường / gai), tối đa 8 vật | | từ 90 s: sự kiện dày hơn (4–6 s / 5–7 s) |

Bóng cũ nảy mãi, không tự biến mất **[Đề xuất]**. (Mốc mở khóa: xem câu 38.)

## E. Nhận diện

- Màu chính `#E3262B` (gần màu game 2 `#C8372D`, người dùng đồng ý giữ).
- Icon + ảnh bìa: `resources/catalog/game-09/{icon,cover}.png`, nguồn `art-src/game-09/gen.py`.

## G. Âm thanh (tự tổng hợp, `art-src/game-09/sfx.py`)

`jump` nhảy · `star` ăn sao · `warn` báo vật sắp vào · `drop` bóng rơi thẳng chạm sàn · `die` bị trúng · `start` bắt đầu ván · `button` bấm nút. **Thêm 2026-11-24 (ND):** `bounce_0..2` bóng chạm sàn (cao độ theo cỡ bóng, to = trầm), `clank` bóng gai chạm sàn (tiếng kim loại), `roll` bánh gai lăn vào. Tiếng nảy chỉ phát khi bóng trên màn hình, tối đa 1 tiếng mỗi 70 ms. Chưa có nhạc nền.

## Đang chờ duyệt (2026-11-24)

- **6 kiểu nhân vật**, mỗi ván bốc ngẫu nhiên, không trùng ván trước (canvas: "Nhân vật — 6 kiểu").
- **Nền mái phố, trời đổi theo thời gian sống**: sáng 0–30 s → chiều 30–60 → đêm 60–90 → rạng sáng 90–120 → lặp; đêm có viền sáng cho nhân vật, sàn/chữ màu kem (canvas: "Nền — trời đổi theo thời gian sống", "Nền — xem trời đổi").

## H. Màn hình

- Bắt đầu: "NÉ GAI" + "SPIKE DODGE", nhân vật nhún nhảy, bóng/sao trang trí, kỷ lục, **Chơi** (tam giác), **Cách chơi** (dấu hỏi).
- Cách chơi: thẻ trắng 6 dòng có icon; **Chơi**; chạm ra ngoài thẻ để bỏ qua.
- Trong ván: "ĐIỂM" + số ở giữa trên, ô số sao góc phải trên. **Nút tạm dừng của Core nằm đè góc trên trái** (game không đặt gì ở đó).
- Kết quả (bố cục chung): nhân vật choáng + bóng gai, HẾT VÁN, điểm, Kỷ lục mới!, "Sống N giây · M sao (+2M)", kỷ lục, tiến độ mở khóa, hạng tạm thời, **Chơi lại** (mũi tên vòng) + **Về bản đồ** (bản đồ gấp); ván chơi thử: **Xem QC chơi thử thêm 1 ván** (màn hình + nút play).

## I. Gắn với Core
38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **50 điểm Tăng Mê Cung**; đạt **40 điểm** ở game này → mở Đẩy Thùng.

39. Gửi kèm điểm: thời gian chơi, số lần chạm (`actions`), `extra`: số giây sống, số sao, số lần nhảy, số vật nhiều nhất cùng lúc. Điểm hợp lý: ≤ 1 điểm/giây + 2 × số sao (sao ~ 1 mỗi 3 giây).
40. Lưu trên máy: `tutorialSeen`.

## Lệnh thử trên Preview

`?ngStart=60` (bắt đầu như đã sống 60 giây, để thử độ khó), `?ngOnly=NSFW` (chỉ các loại: N bóng thường, S bóng gai, F bóng rơi thẳng, W bánh gai), `?ngGod=1` (không chết, để xem chướng ngại).

## Chỉnh sau chơi thử (người dùng 2026-11-24, tối)

- **Vạch sàn nâng lên 20% chiều cao màn hình**: dải phía dưới sàn để đặt tay thao tác, tay không che game (`T.floorRaise`).
- **Nhân vật nhỏ đi 10%** (cả vùng va chạm).
- **Bóng gai nhỏ đi 15%** (vẽ và va chạm; tốc độ, độ nảy giữ nguyên).
- **Bóng xanh lớn nhỏ đi tới 10%**: bóng to nhất (28) nhỏ đi 10%, bóng nhỏ nhất (16) giữ nguyên, ở giữa giảm dần.
- **Vật phẩm mới: khiên bảo vệ** — cứ mỗi 20 điểm xuất hiện 1 khiên (đĩa xanh có hình khiên trắng) ở độ cao cần nhảy, tồn tại 7 s (1,5 s cuối nhấp nháy). Nhặt được → **3 giây không chạm được** (vòng bong bóng xanh quanh nhân vật, 0,8 s cuối nhấp nháy). Âm thanh `shield_in`, `shield_up`, `shield_off` (`sfx.py`). Thời gian tồn tại của khiên: **[Đề xuất]**.

## Bổ sung 2026-12-04 (người dùng: thêm 2 nhân vật, random khi vào game)

Mỗi ván bốc ngẫu nhiên 1 trong 3 nhân vật (màn bắt đầu hiện nhân vật của ván sắp chơi). Cùng thân cục đen, cùng cỡ và vùng va chạm:
- **Gốc**: 3 sợi tóc vuốt ngược + băng đô đỏ `#E3262B`.
- **Mèo**: tai mèo (trong hồng) + khăn quàng cổ xanh lá `#22A55B` bay phía sau + ria trắng.
- **Phi công**: mầm lá xanh đung đưa trên đỉnh + kính phi công vàng cam trên trán (dây nâu) + đuôi khăn cam `#FF6A1A`.
Vệt mờ khi chạy và mảnh vỡ khi thua theo màu khăn của nhân vật. Lệnh thử `?ngChar=band|cat|pilot`.

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `selected` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng.
