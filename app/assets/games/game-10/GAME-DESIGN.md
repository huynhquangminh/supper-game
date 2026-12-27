# GAME-DESIGN — game-10 · Bắn Thiên Hà / Galaxy Shooter
> **Tên chốt (người dùng 2026-12-15): Phi Thuyền · Star Blaster** (trước là "Bắn Thiên Hà / Galaxy Shooter"). Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-24 (ý tưởng của người dùng + Claude đề xuất; thiết kế **người dùng duyệt 2026-11-24** — "ok bắt đầu làm"); **bước 1 đã code cùng ngày**.
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất (người dùng đồng ý khi duyệt bản thiết kế; số liệu chỉnh khi chơi thử) · `?` = chưa trả lời.
> Thiết kế hình: canvas "Game 9 — Bắn Thiên Hà (thiết kế)" (https://claude.ai/artifact/TTFmQHxQd3kQb238hgPgbv) — 1. Màn bắt đầu, 2. Cách chơi, 3. Trong ván bậc 2, 4. Lên trình, 5. Bậc 5 (Cánh Kép, thiên thạch sắt, khiên), 6. Bậc 7 (hết đạn, thiên thạch va nhau), 7. Kết quả, 4 mẫu phi thuyền, Kẻ địch / thiên thạch / vật phẩm, 4 bối cảnh, Độ khó & điểm, Icon & ảnh bìa, Font / màu / bố cục.
> Bản 1.1 cùng ngày (người dùng, sau khi xem Preview): phi thuyền nhỏ hơn 10%, bay từ sát mép dưới tới 65% màn hình, vạch máu gắn dưới đuôi, 7 nền ngẫu nhiên, khiên từ bậc 3, mỗi bậc thêm máy bay và đá lớn.
> ⚠️ Canvas từng ghi "Game 9" vì lúc vẽ vị trí 9 còn trống; trong lúc đó một phiên khác đã dùng vị trí 9 cho **Né Gai**, nên game này là **game 10**.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-10` |
| Vị trí trên bản đồ | **Thứ 7 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-10`) |
| Tên game (VI / EN) | **Bắn Thiên Hà** / **Galaxy Shooter** — tên tạm (EN chưa kiểm tra trùng) |
| Trạng thái | **Bước 1 đã code 2026-11-24** (`scripts/GalaxyShooter.ts`, bundle `game-10`): toàn bộ luật bên dưới, 4 nền, 6 loại địch, 3 loại thiên thạch, 3 vật phẩm, âm thanh, icon/ảnh bìa. Chưa chơi thử trên điện thoại |

## A. Ý tưởng

1. **Ý tưởng** → Lái phi thuyền trong thiên hà, bắn máy bay địch và đá thiên thạch, né đạn địch. **[ND]**
2. **Thể loại** → Bắn súng dọc (shoot 'em up), chơi liên tục, né tránh.
3. **Cảm xúc** → Đạn có hạn nên phải chọn bắn gì; hết đạn chỉ còn né → căng thẳng, "cay cú".
4. **Tham khảo** → Thể loại bắn máy bay dọc. Không dùng tên, nhân vật, hình ảnh của game có sẵn; mọi hình tự vẽ.
5. **Điểm đặc biệt** → Kho đạn có hạn, thiên thạch va nhau đổi hướng / vỡ đôi.

ℹ️ Không bạo lực: địch là drone/robot không người lái, bị bắn vỡ thành mảnh lấp lánh.

## B. Phong cách

7. **Phi thuyền người chơi: 4 mẫu, mỗi ván bốc ngẫu nhiên 1 mẫu** (khác mẫu ván trước) **[ND: 3–4 mẫu, random]**: Én Bạc (cyan), Cánh Diều (cam), Ong Vàng (vàng), Cá Đuối (hồng). Chỉ khác hình + màu đạn; tốc độ, tốc độ bắn, vùng va chạm giống nhau (công bằng khi xếp hạng) **[Đề xuất]**.
8. **Bối cảnh: 7 nền** **[ND: nhiều background, thêm 2–3 nền vd bầu trời sao băng]**. **Vào ván bốc ngẫu nhiên 1 nền** (khác nền đầu ván trước) **[ND]**; cứ 2 bậc (80 giây) đổi sang 1 nền ngẫu nhiên khác, mờ chuyển 1,5 s **[Đề xuất]**:
   | Nền | Nét chính |
   |---|---|
   | Tinh Vân Hồng | Tím hồng, hành tinh cam có vành |
   | Vành Đai Băng | Xanh băng, mặt trăng băng, dải đá băng |
   | Thiên Hà Xoáy | Thiên hà xoắn vàng cam |
   | Hố Đen Cực Quang | Hố đen có vành sáng, dải cực quang xanh lục |
   | **Mưa Sao Băng** (mới) | Đêm xanh thẫm, sao băng vụt chéo liên tục (chuyển động) |
   | **Dải Ngân Hà** (mới) | Dải sáng chéo dày đặc sao nhỏ, vệt bụi tối |
   | **Hành Tinh Đỏ** (mới) | Hành tinh đỏ khổng lồ nhô lên góc dưới phải, mặt trăng nhỏ |
   Sao 3 lớp trôi khác tốc độ (nhanh dần theo bậc).
10. Phẳng, viền mực đậm, đạn / nổ phát sáng trên nền không gian tối.
11. Bảng màu: màu chính **`#7B5CFF`**; nền `#160F3A`, mực `#0B0820`, vàng `#FFD447`, cyan `#3EE6F0`, hồng `#FF5FA8`, đạn địch `#FF4D5E`, xanh lá `#4BE38A`.
12. **Font** (SIL OFL, bản tĩnh cắt Latin + tiếng Việt, đã kiểm tra đủ dấu; trong `fonts/`):
    - **Tektur Black 900**: tên game (68/54), HẾT VÁN! (40), LÊN TRÌNH! (62), điểm kết quả (96), điểm HUD (40), số đạn (22).
    - **Tektur ExtraBold 800**: nút (22), tên phi thuyền (28), tiêu đề thẻ (17), băng cảnh báo (15), "+n".
    - **Tektur Bold 700**: nhãn "BẬC n" (13), "KHIÊN n s".
    - **Exo 2 SemiBold 600** chữ thường (14–16) · **Exo 2 Bold 700** nhãn nhỏ (11–14) · **Exo 2 Medium 500** giải thích ở Cách chơi (13,5).
    - Nút có icon: Chơi / Hiểu rồi = tam giác, Chơi lại = mũi tên vòng, Về bản đồ = bản đồ gấp, Cách chơi = dấu hỏi, Xem QC = màn hình + play.

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (địch chưa ra; giữ tay kéo tiếp được luôn). Code: `showWait` / `endWait`.

13. **Vòng chơi**: kéo để né đạn/thiên thạch, phi thuyền tự bắn mục tiêu phía trước, nhặt vật phẩm.
14. **Điều khiển**: kéo ngón tay ở bất kỳ đâu, phi thuyền đi theo quãng kéo × 1,2 (ngón tay không che phi thuyền). **Bay được từ sát mép dưới tới 65% chiều cao màn hình** **[ND]**. Phi thuyền 81 U (nhỏ hơn thiết kế 10%) **[ND]**. Trên máy tính: phím mũi tên / WASD.
    **Bắn tự động 4 viên/giây, chỉ khi có địch / thiên thạch ngay phía trước** **[Đề xuất, duyệt]**.
15. Dọc. Nút tạm dừng của Core đè góc trên trái (HUD chừa góc đó).
16. Bắt đầu: màn bắt đầu → (lần đầu: Cách chơi) → vào ván ngay.
17. **Kết thúc**: hết máu. Không có thắng; chơi vô tận.
18. Thời lượng: người mới ~1–2 phút, người giỏi 5 phút+.
19. **Máu & đạn** **[ND]**:
    - **Vạch máu 2 nấc gắn ngay dưới đuôi phi thuyền** (người dùng hỏi, Claude chọn: mắt luôn nhìn phi thuyền nên thấy máu ngay; kho đạn chuyển lên góc phải trên) (100%): trúng đạn địch / đâm vào địch hoặc thiên thạch → −50%; hết máu là thua. Sau khi trúng nhấp nháy 1,5 s không bị trúng tiếp **[Đề xuất]**.
    - **Đạn**: vào ván 100 viên, **kho tối đa 300**; hết đạn không bắn được, chỉ né (băng "HẾT ĐẠN — NÉ THÔI!").
20. **Vật phẩm** — **tự trôi từ trên xuống** (nhặt được cả khi hết đạn) **[Đề xuất, duyệt]**:
    | Vật phẩm | Tác dụng | Tần suất |
    |---|---|---|
    | Hộp đạn | +100 viên (tối đa 300) **[ND]** | ~25 s; còn < 30 viên thì ~12 s |
    | Vòng bảo vệ | 5 s không bị trúng, đạn địch chạm vòng thì tan **[ND]** | ~45 s, **chỉ từ bậc 3** **[ND]** |
    | Hồi máu | +50%, tối đa 100% **[ND]** | ~50 s, chỉ khi máu < 100% |
    Bỏ "đạn đôi" và "tim +1 mạng" của bản đầu **[duyệt]**.
19b. **Điểm**:
    | Hành động | Điểm |
    |---|---|
    | Trinh Sát / Xạ Thủ / Song Xạ | +1 / +2 / +3 |
    | Cánh Kép / Móng Vuốt / Pháo Hạm | +4 / +4 / +5 |
    | Thiên thạch nhỏ / lớn / sắt | +1 / +2 / +6 |
    | Qua 1 bậc không mất máu | +5 |
21. **Kẻ địch** (1 viên đạn ta = 50 máu) **[ND + Đề xuất]**:
    | Địch | Máu | Bắn | Từ bậc |
    |---|---|---|---|
    | Trinh Sát | 50 (1 phát) | không | 1 |
    | Xạ Thủ | 50 (1 phát) | 1 viên thẳng | 2 (từ bậc 3 có hàng 3 chiếc) |
    | Song Xạ | 100 (2 phát) | 2 viên chữ V | 4 |
    | **Cánh Kép** **[ND]** | 100 (2 phát) | 2 viên ở 2 đầu cánh, bay thẳng | 5 |
    | **Móng Vuốt** **[ND]** | 100 (2 phát) | 2 viên ở 2 móng, lướt ngang | 6 |
    | **Pháo Hạm** **[ND]** | 100 (2 phát) | 2 pháo 2 bên, dừng 2 s bắn 2 loạt | 7 |
    Xạ Thủ / Song Xạ giảm máu so với bản đầu (2→1, 3→2 phát) để đỡ tốn đạn **[Đề xuất, duyệt]**.
22. **Thiên thạch**: nhỏ (1 phát, rơi nhanh 2,6 s/màn hình), lớn (4 phát, 4,2 s, vỡ ra 2 nhỏ), **sắt (10 phát, to nhất, chậm nhất 6 s, có thanh đếm 10 nấc)** **[ND]**. Tốc độ rơi theo kích thước **[ND]**.
    - **Từ bậc 5: va nhau thì nảy, đổi hướng** **[ND: cấp khó hơn]**; vẫn luôn rơi xuống.
    - **Từ bậc 6: nhỏ đâm lớn → lớn vỡ đôi, nhỏ đổi hướng** **[ND]**. Đâm thiên thạch sắt: sắt gần như không bị đẩy.
    - Từ bậc 6: **mưa thiên thạch** 4 s mỗi ~22 s, báo trước 1,5 s.

## D. Độ khó — chơi liên tục, mỗi bậc 40 giây [ND: liên tục, "LÊN TRÌNH" vàng 0,7 s]

| Bậc | Từ phút | Nền (ban đầu, nay ngẫu nhiên) | Địch thêm | Địch bắn |
|---|---|---|---|---|
| 1 | 0:00 | Tinh Vân Hồng | Trinh Sát, thiên thạch nhỏ + 25% thiên thạch lớn **[ND 2026-11-26]** | không |
| 2 | 0:40 | Tinh Vân Hồng | Xạ Thủ, thiên thạch lớn | 1 viên / 2,5 s |
| 3 | 1:20 | Vành Đai Băng | Xạ Thủ theo hàng 3 | 1 viên / 2,2 s |
| 4 | 2:00 | Vành Đai Băng | Song Xạ, thiên thạch sắt | chữ V / 3 s |
| 5 | 2:40 | Thiên Hà Xoáy | Cánh Kép; thiên thạch va nhau | 2 bên / 2 s |
| 6 | 3:20 | Thiên Hà Xoáy | Móng Vuốt; mưa thiên thạch; nhỏ đâm lớn vỡ đôi | đạn nhanh +10% |
| 7 | 4:00 | Hố Đen Cực Quang | Pháo Hạm | đạn nhanh +20% |
| 8+ | 4:40 | lặp nền | — | mỗi bậc nhanh thêm 3%, trần ở phút thứ 8 |

- **Mỗi bậc thêm 1 ít máy bay và đá lớn** **[ND]**: số máy bay cùng lúc tối đa 2 + bậc (≤ 12), khoảng cách ra máy bay 1,6 s − 0,12 s/bậc (≥ 0,6 s), ra thiên thạch 2 s − 0,13 s/bậc (≥ 0,75 s), tỉ lệ thiên thạch lớn tăng 4–5%/bậc (tới 58%).
- **Chỉnh 2026-11-26 [ND: bậc 1 thêm thiên thạch lớn, bậc 2 thêm máy bay]**: bậc 1 có 25% thiên thạch lớn (trước 0%); từ bậc 2 tối đa ít nhất 6 máy bay cùng lúc (trước 4) và ra máy bay ≤ 1,2 s (trước 1,48 s). Bậc 3–4 vì thế cũng 6 máy bay / 1,2 s; từ bậc 5 theo công thức cũ. Tốc độ di chuyển: +6%/bậc tới bậc 7, rồi +3%/bậc, trần ở bậc 13.
- Sang bậc: chữ vàng **LÊN TRÌNH!** + "BẬC n", phóng to rồi mờ trong 0,7 s, game không dừng.
- Hằng số nằm ở `T`, `ENEMY`, `ROCK`, `enemyWeights`, `rockWeights`, `speedMul`, `bulletMul` đầu file code.

## E. Nhận diện

- Màu chính `#7B5CFF`. Icon: `resources/catalog/game-10/icon.png` (Én Bạc nghiêng + đạn + lấp lánh, nền trong suốt); ảnh bìa `cover.png` 1350×900 (nền tinh vân, chữ BẮN THIÊN HÀ, phi thuyền, địch, thiên thạch, hành tinh). Nguồn: `art-src/game-10/gen.py` (rsvg-convert + font Tektur Black).

## G. Âm thanh

Tự tổng hợp bằng `art-src/game-10/sfx.py` (chỉ thư viện chuẩn Python) → `sounds/`: shoot, hit, boom, rock_hit, rock_break, iron_hit, bump, hurt, die, pickup, shield, heal, empty, levelup, warn, start, button. **Nhạc nền** (người dùng 2026-12-24): `music.wav` tự tổng hợp (`art-src/game-10/music.py`), 30,5 s lặp liền mạch, La thứ, 126 nhịp/phút, kiểu synthwave. Phát ở màn bắt đầu, cách chơi và trong ván; dừng khi tạm dừng, tắt khi hết máu.

## I. Gắn với Core

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **60 điểm Ghép Tranh**; đạt **220 điểm** ở game này → mở Xe Đôi (người dùng 2026-12-27, trước 150).
39. **Thêm máy bay địch** (người dùng 2026-12-27): bậc 2 **+30 %**, từ bậc 3 trở đi **+15 %** (số máy bay tối đa trên màn × hệ số, khoảng cách ra máy bay ÷ hệ số; không đổi thiên thạch). Trần số máy bay cùng lúc nâng 15 → 18 để bậc cao vẫn tăng được. Code: `enemyMul()` trong `GalaxyShooter.ts`.
39. Gửi kèm điểm: thời gian chơi, số lần chạm/phím, `extra`: bậc, số địch hạ, thiên thạch phá, số viên đã bắn, số lần trúng, số vật phẩm, mẫu phi thuyền. Điểm hợp lý tối đa ~3 điểm/giây.
40. Lưu trên máy: đã xem Cách chơi (`tutorialSeen`), mẫu phi thuyền ván trước (`lastShip`), nền đầu ván trước (`lastBg`).
- Lệnh thử trên Preview: `?gsTier=N` (bắt đầu ở bậc N), `?gsAmmo=N` (số đạn đầu ván), `?gsGod=1` (không mất máu), `?gsBg=1..7` (nền đầu ván: 5 = Mưa Sao Băng, 6 = Dải Ngân Hà, 7 = Hành Tinh Đỏ).

## J. Để sau

- Trùm (boss) mỗi vài bậc; rung máy khi trúng đạn; chỉnh số liệu sau khi chơi thử trên điện thoại.

## Chỉnh sau chơi thử (người dùng 2026-11-24, tối)

- Máy bay địch (Xạ Thủ, Song Xạ, Cánh Kép, Móng Vuốt) bắn **mỗi 1,5–2,5 giây, ngẫu nhiên mỗi lần** (`T.enemyFireEvery`). Phát bắn đầu tiên vẫn sau 0,6–1,4 s như cũ; Pháo Hạm giữ kiểu 2 phát cách 0,8 s.

## Trùm (người dùng 2026-12-04: "mỗi 3 bậc 1 trùm")

- **Khi nào**: hết bậc 3, 6, 9… thì không lên bậc ngay mà hiện băng đỏ **"TRÙM XUẤT HIỆN!"** (1,6 s, tiếng cảnh báo), rồi **phi thuyền mẹ** (190 U, thân đỏ thẫm, 2 cánh xám có pháo, mắt vàng; tự vẽ theo bảng màu của game) hạ xuống, lơ lửng ở 20 % chiều cao màn chơi tính từ trên, lượn trái phải. **Đồng hồ bậc dừng** trong lúc đánh trùm; hạ xong mới hiện "LÊN TRÌNH!" và bậc mới có đủ 40 s.
- **Trong lúc đánh trùm**: không có máy bay địch thường, không có mưa thiên thạch, thiên thạch thưa hơn; **hộp đạn rơi mỗi 7 s** (nếu kho chưa đầy). Thanh máu rộng dưới HUD, chữ "TRÙM n", đổi màu đỏ → cam → vàng khi yếu dần.
- **Máu trùm**: trùm 1 cần **30 phát** trúng, mỗi trùm sau +15 (45, 60…).
- **Kiểu bắn** (đổi theo máu, xoay vòng): còn > 66 % máu: **quạt** 5 viên (trùm sau thêm 1–2 viên); 33–66 %: quạt / **ngắm** 3 viên nhắm vào phi thuyền; < 33 %: quạt / ngắm / **mưa đạn** 7 viên thẳng xuống, bắn nhanh hơn 25 % và lượn nhanh hơn. Mỗi trùm sau bắn nhanh hơn 10 % (tối đa ×1,8) và đạn nhanh hơn 5 %.
- **Đâm vào trùm** mất 50 % máu (như đâm máy bay địch), trùm không mất máu.
- **Hạ trùm**: nổ lớn, **+50 × số thứ tự trùm** ("HẠ TRÙM! +50"), xóa hết đạn địch trên màn, rơi **1 hộp đạn + 1 hồi máu** tại chỗ.
- Mọi con số trên là **[Đề xuất]**, chỉnh trong `T.boss*` của `GalaxyShooter.ts`. Gửi kèm điểm: `bosses` (số trùm đã hạ).
- Lệnh thử: `?gsBoss=1` (trùm ra ngay khi vào ván), `?gsTier=3` (vào bậc 3, 40 s sau gặp trùm 1).
- ⚠️ Canvas thiết kế chưa có artboard trùm: hình trùm và thanh máu đang làm theo phong cách sẵn có của game; muốn duyệt hình thì thêm artboard sau.


## Cập nhật 2026-12-05/06 (người dùng)
- **Hàng chọn phi thuyền** ở màn bắt đầu (thay 4 chấm): Én Bạc + Cánh Diều mở sẵn; 2 chiếc cao cấp mở bằng 1 quảng cáo có thưởng mỗi chiếc (giữ vĩnh viễn); mỗi ván bốc ngẫu nhiên trong các chiếc đã mở.
- **Vẽ lại 4 phi thuyền** (2026-12-06, bảng `art-src/game-10/ships_redesign.png`, nguồn `ships_redesign.py`, đã duyệt): Én Bạc (bạc + cánh xanh ngọc, 2 động cơ), Cánh Diều (tam giác cam, sống kem, 2 động cơ), **Phượng Hoàng / Phoenix** (thay Ong Vàng; đỏ thẫm, cánh lông vũ viền vàng, kính ngọc hổ phách, 3 động cơ lửa cam, đạn `#FFB020`), **Tinh Vân / Nova** (thay Cá Đuối; tím than tàng hình, cánh vuốt trước viền neon + chỉ vàng, lõi hồng, 4 động cơ, đạn `#C77DFF`). Cùng khung 100×100 và vùng va chạm như cũ. Chiếc cao cấp: nhãn vàng "CAO CẤP" thay dòng "Phi thuyền ván này", viền vàng trên hàng chọn.

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `selected` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng.
