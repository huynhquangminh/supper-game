# Game 18 — Đẩy Thùng (Crate Push)

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Ý tưởng người dùng 2026-12-24: đi lên một đường hầm dài tối đen, đẩy thùng và bom để mở lối tới cửa trước khi bom nổ.
> Dòng **[Đề xuất]** = Claude tự chọn, chờ người dùng duyệt / chỉnh sau khi chơi thử. Không có dấu là người dùng đã chốt.
> Canvas thiết kế: https://claude.ai/artifact/NNLGTRqiEHPJte3KQx5LRv (Màn chơi bấm chơi thử được · Luật chơi · Bản đồ gen động · 4 nhân vật · Độ khó · Icon và ảnh bìa · Màn bắt đầu).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-18` |
| Vị trí | **Thứ 18 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-18`) |
| Tên VI / EN | **Đẩy Thùng** (người dùng 2026-12-24) / **Crate Push** [Đề xuất] |
| Trạng thái | **Bước 1 đã code 2026-12-24**, chờ chơi thử |
| Code | `scripts/DayThung.ts` (game) · `scripts/RoomGen.ts` (sinh khu, không dùng `cc`, chạy thử được bằng Node) · `scripts/Art.ts` (hình vẽ) |
| Lệnh thử | `?dtGod=1` (bom không nổ) · `?dtRoom=N` (bắt đầu từ khu N) · `?dtLight=1` (tắt bóng tối) · `?dtHero=miner\|electric\|fire\|bomb` · `?dtBg=mine\|power\|depot`. Bàn phím: mũi tên / WASD đi, Z lùi lại |

## A. Ý tưởng & thể loại

1. Một người đi lên theo đường hầm dài. Mỗi khu là một câu đố: cột đá, thùng và bom chắn lối tới cửa; đẩy thùng và bom để mở lối, qua cửa trước khi dây bom cháy hết.
2. Puzzle nhanh có đồng hồ, chơi vô tận.
3. Cảm xúc: suy luận dưới áp lực; đẩy nhầm một món là tự bịt đường mình.
4. Chỉ dùng lối chơi đẩy thùng nói chung; **tên, hình, âm thanh tự làm**, không lấy của game khác.
5. Điểm riêng: bóng tối, bom vừa là vật cản vừa là đồng hồ, map luôn mới và luôn có lối ra.

**Không bạo lực**: bom nổ kiểu hoạt hình, nhân vật chỉ lem khói (đen người, mắt trắng).

## B. Bối cảnh & hình ảnh

6. Đường hầm đá, tối đen; chỉ sáng quanh **đèn trên mũ** và **tia lửa của bom**. Khu đang đứng hiện **mờ mờ** (30%) để còn suy luận [Đề xuất]; ngoài ra tối 96,5%.
7. 4 nhân vật, xem mục "Nhân vật mở bằng QC".
8. **3 bối cảnh, đi theo nhân vật của ván** (người dùng 2026-12-24: thêm 2 bối cảnh hợp với nhân vật; chọn bối cảnh nào là [Đề xuất]). Chỉ khác hình, luật như nhau:

   | Bối cảnh | Nhân vật | Khác gì |
   |---|---|---|
   | **Hầm Mỏ** (`mine`) | Thợ Mỏ | đá xám, cột đá nứt, khung gỗ, đèn dầu; đèn mũ vàng |
   | **Trạm Điện** (`power`) | Thợ Điện | sàn thép, cột bê tông in tia sét, cửa sọc vàng đen, biển báo, tủ điện; đèn mũ xanh |
   | **Nhà Kho Cháy** (`depot`) | Lính Cứu Hỏa, Gỡ Bom | tường gạch, sàn gỗ cháy sém còn tàn lửa, cột gạch, cửa sổ rực lửa, hộp vòi cứu hỏa; đèn mũ cam |
10. Phẳng, viền đen đậm, vẽ bằng Graphics.
11. Màu: **màu chính `#4A5A8C`** [Đề xuất] · hầm `#07090F` / `#1D212E` · mực `#0F1118` · vàng `#FFC85E` · kem `#F6ECD8` · thẻ `#1B2130` · đỏ cam `#FF7A45` · thùng gỗ `#CF9147` · TNT `#D9322F`.
12. **Font** (theo canvas, SIL OFL, đủ dấu tiếng Việt): **Rowdies 700** (tên game ~52, điểm 38, nút 17–24, số trên bom, chữ TNT) · **Signika 600** (nhãn, kỷ lục 14, gợi ý 16) · **Signika 500** (chữ thường 13–15).

## C. Lối chơi

13. Nhìn khu → tính xem đẩy món nào, hướng nào → đẩy → qua cửa → khu mới.
14. **Điều khiển**: vuốt = đi 1 ô, giữ tay = đi tiếp (0,262 s mỗi ô ≈ 3,8 ô/giây; người dùng 2026-12-25: chậm lại 20%, thêm 10%, thêm 10% nữa, trước 0,17 s; **tốc độ đều, không khựng giữa các ô** — người dùng 2026-12-24), một tay, vuốt ở đâu cũng được. Đi vào thùng / bom = đẩy nó tới 1 ô.
15. Dọc.
16. Màn bắt đầu → Chơi → đứng ở căn hầm nhỏ, chưa tính giờ. **Vào khu thì cửa vào đóng lại và dây bom bắt đầu cháy.**
17. **Hết dây mà còn trong khu = bom nổ, thua.** Không có mạng, không có thắng.
18. [Đề xuất] Người mới 1–2 phút, người giỏi 4–6 phút.
19. **Điểm (người dùng chốt): mỗi khu qua được = số thùng trong khu + số giây còn lại.** Đếm cả thùng gỗ và TNT, không đếm bom và cột đá, không cần phải đẩy.
20. Không có vật phẩm.
21. **Ngẫu nhiên**: map mới mỗi ván (người dùng đồng ý), không lặp. **Khu nào cũng bị chặn lúc đầu và luôn có lối tới cửa.**
22. Không vật lý; đi và đẩy theo ô.

### Các món trong khu

| Món | Đẩy được | Ghi chú |
|---|---|---|
| Cột đá | Không | đứng yên, không nổ |
| Thùng gỗ | Có | +1 điểm khi qua khu |
| Thùng TNT đỏ | Có | như thùng gỗ, chỉ khác là nổ to hơn khi bom nổ (người dùng: "để sinh động hơn"; không cho điểm riêng, người dùng 2026-12-24); khoảng 40% số thùng [Đề xuất] |
| **Chìa khóa** | Không, đi vào là lấy | **từ khu 11** (người dùng 2026-12-24: phải đẩy các thùng để lấy chìa mở cổng). Cổng ra bị khóa tới khi lấy được chìa; không đẩy đồ đè lên chìa được |
| Bom | Có | 1–3 quả mỗi khu, cháy cùng một đồng hồ, số giây hiện trên bom; 4 giây cuối nháy đỏ, 5 giây cuối có tiếng tích |

- Chỉ đẩy, không kéo. Hai món sát nhau, vướng cột đá hoặc tường thì không đẩy được. Không đẩy đồ ra khỏi cửa được.
- **Lùi lại**: hoàn lại lần đẩy gần nhất, **tối đa 3 lần mỗi ván**, dây bom vẫn cháy. Chỉ lùi trong khu đang đứng.
- **Bị kẹt** (người dùng 2026-12-24): hết lượt lùi thì nút Lùi lại đổi thành **"Bỏ cuộc"**. Bấm nút, hoặc máy tự thấy không còn đường ra (chỉ xét khi đã hết lượt lùi) → hiện **"BỊ KẸT RỒI!" + mặt khóc** 1,2 s [Đề xuất] → **đếm ngược 3-2-1** → bom nổ, thua. Trong lúc đó không điều khiển được. Máy chỉ báo kẹt khi đã thử hết mọi thế; nếu quá nhiều thế để thử hết thì không báo, người chơi tự bấm Bỏ cuộc.
- Qua cửa: cửa đóng lại, bom nổ sau lưng.

### Sinh map (`RoomGen.ts`)

- Khu nối nhau bằng **lối thẳng và lối cong xen kẽ** (người dùng: "gồm thẳng xong cong").
- Cách sinh: đặt khu đã mở rồi **kéo lùi** thùng, bom về chỗ chắn đường → xáo thử từng món, chỉ giữ khi khó hơn mà máy vẫn giải được. Ưu tiên khu có bom chắn đúng đường đi.
- iPhone chạy JavaScript chậm (không JIT): việc sinh được chia nhỏ ~3 ms mỗi khung hình, làm trước 2 khu và để dành sẵn khu đầu cho ván sau.

## D. Độ khó

23. Tăng theo số khu đã qua (người dùng: map rộng hơn, nhiều thùng và cột đá hơn).
24. Bảng (kích thước, số lượng cụ thể là [Đề xuất]; số đo trung bình của bộ sinh):

    | Khu | Kích thước (ô) | Thùng | Cột đá | Bom | Số lần đẩy ngắn nhất | Giây |
    |---|---|---|---|---|---|---|
    | 1 | 5 × 7 | 4–6 | 3–5 | 1 | ~3 | 18 |
    | 2 | 5 × 7 | 4–6 | 3–5 | 1–2 | ~4 | 18 |
    | 3–4 | 6 × 7 | 5–7 | 4–6 | 1–2, từ khu 4: 1–3 | ~5–6 | 22 |
    | 5–6 | 6 × 8 | 6–8 | 5–7 | 1–3 | ~6–7 | 27 |
    | 7–9 | 7 × 8 | 8–10 | 7–9 | 1–3 | ~7–8 | 31 |
    | 10 | 7 × 9 | 9–11 | 8–10 | 1–3 | ~7–8 | 35 |
    | 11+ (có chìa khóa) | 7 × 9 | 9–11 | 8–10 | 1–3 | ~8, trong đó ~7 để tới chìa | 39 |

    Giây (người dùng 2026-12-26): khu 1–4 bớt 4 giây, các khu còn lại bớt 3 giây so với bảng cũ 22/26/30/34/38/42 (mỗi cấp +4 giây, người dùng 2026-12-24). Sửa ở bảng `LEVELS` trong `RoomGen.ts`.
25. Tăng theo bậc, đứng yên từ khu 11 (khu có chìa khóa).
26. [Đề xuất] Mỗi khu được khoảng 10–20 điểm. Người mới 20–40, bình thường 50–90, giỏi 200+.
27. "Suýt nữa": số giây hiện rõ trên bom, có tiếng tích 5 giây cuối; kẹt là do mình đẩy.
28. Màn "Cách chơi" 4 dòng ở lần đầu; dòng gợi ý "Vuốt để đi" tới khi bước đầu tiên.

## E. Nhận diện game

| # | Mục | Trả lời |
|---|---|---|
| E1 | Màu chính | `#4A5A8C` [Đề xuất] |
| E2 | Icon | Thợ Mỏ đẩy thùng TNT, trên thùng có bom; `art-src/game-18/gen.py` |
| E3 | Ảnh bìa | Thợ Mỏ đẩy TNT trong hầm, chữ "ĐẨY THÙNG" |

## F. Hình ảnh trong game

Vẽ bằng Graphics (`Art.ts`), mỗi thứ vẽ một lần rồi chỉ di chuyển. Bóng tối là một ảnh nhỏ (rộng 40 điểm ảnh) tính lại mỗi khung hình rồi phóng ra toàn màn hình.

ℹ️ Nút tạm dừng Core đè góc trên trái; HUD để trống chỗ đó.

## G. Âm thanh

Tự tổng hợp bằng `art-src/game-18/sfx.py`: push (kéo lê trên đá), blocked (đẩy không được), light (dây bom bén lửa), tick (5 giây cuối), boom, gate (cửa sập), score (qua cửa), undo, key (lấy chìa), stuck (bị kẹt), button, lose. **Nhạc nền** (người dùng 2026-12-24): `music.wav` tự tổng hợp, 18,5 s lặp liền mạch, Mi thứ, 104 nhịp/phút: bass gảy rón rén, marimba, tiếng tích tắc như dây bom, tiếng cuốc xa. Phát ở màn bắt đầu, cách chơi và trong ván; tắt khi tạm dừng, khi bom nổ và ở màn kết quả.

## H. Màn hình & chữ

35. Màn bắt đầu (nhân vật + TNT + bom, tên, kỷ lục, hàng nhân vật, Chơi, Cách chơi) → Cách chơi (lần đầu) → Chơi → Kết quả → Chơi lại / Về bản đồ.
36. Trong ván: điểm + "Kỷ lục n" (trên phải), nút **Lùi lại ×n** (trên giữa, giữa nút tạm dừng và điểm, người dùng 2026-12-29; trước ở dưới giữa bị vướng khi vuốt; mờ khi không có gì để lùi). Vuốt bắt đầu ngay trên nút vẫn tính là vuốt.
37. Chữ song ngữ: bảng `STRINGS` trong `DayThung.ts`.

## Nhân vật mở bằng QC

Lưu khóa `heroes` trong `ctx.storage`. Chỉ khác hình. Mỗi phần là một layer riêng: bóng, 2 chân, thân (kèm đồ đeo lưng), tay, tay khi đẩy, đầu (kèm mũ và đèn); 3 hướng nhìn.

| Nhân vật | Mô tả | Mở |
|---|---|---|
| **Thợ Mỏ** · Miner | mũ vàng, ria nâu, yếm xanh, cuốc chim sau lưng | Có sẵn |
| **Thợ Điện** · Electrician | mũ trắng tia sét, kính bảo hộ, áo cam phản quang, cuộn dây | Có sẵn |
| **Lính Cứu Hỏa** · Firefighter [Đề xuất] | mũ đỏ vành rộng, áo sọc phản quang, bình dưỡng khí | QC có thưởng |
| **Chuyên Gia Gỡ Bom** · Bomb Expert [Đề xuất] | giáp xanh rêu, mũ kín có kính chắn, ba lô ăng-ten | QC có thưởng |

## I. Gắn với Core / GameHost

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **40 điểm Né Gai**; đạt **50 điểm** ở game này → mở Bóng Màu.
39. Gửi kèm: số bước, số khu, số lần đẩy.
40. Lưu trên máy: nhân vật đã mở, đã xem cách chơi.
41. Không cần lệnh GameHost mới.

## J. Phạm vi

42. **Bước 1 (đã code)**: toàn bộ luật chơi, sinh map, bóng tối, 4 nhân vật + QC, âm thanh, icon + ảnh bìa, các màn hình.
43. Để sau: chỉnh số liệu sau khi chơi thử.
44. Khu phía trước được vẽ dần, mỗi khung hình một món (`jobs`), để không khựng lúc bước vào khu. Ảnh bóng tối chỉ tính lại khi có gì đổi. Chưa đo trên iPhone.

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `heroSel` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng. Đổi nhân vật thì bối cảnh đi theo nên khu đang chờ được sinh lại.
