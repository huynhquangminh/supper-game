# GAME-DESIGN — game-08 · Lăn Bi
> **Tên chốt (người dùng 2026-12-15): Lăn Bi · Tilt Maze**. Nơi khác trong file có thể còn tên cũ.
> **Đổi độ khó (người dùng 2026-12-15)**: từ màn 5, đồng hồ mỗi màn bớt 2 giây (màn 5–9), 3 giây (màn 10–14), 4 giây (15–19)… cứ 5 màn thêm 1 giây, không thấp hơn mức sàn 4 + 0,6 s × số bước đường ngắn nhất (tính cả đường vòng lấy chìa khóa), tối thiểu 10 s; thay luật "sau màn 28 bớt 1 s/màn". Màn 1 bi từ màn 5: lỗ đích đặt ở ngõ cụt sâu bên trong bảng (60 % dưới, không ở góc, xa điểm xuất phát ≥ 70 % quãng xa nhất), điểm xuất phát màn sau nằm cùng cột với lỗ đích màn trước. Màn 2 bi giữ đích ở 2 góc dưới. Code: `TIME_CUT_FROM`, `MIN_SEC_PER_STEP`, `pickHardGoal` trong `TiltMaze.ts`.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-24 (ý tưởng, thiết kế màn hình, bảng độ khó; **chưa code**). Bản 1.1 cùng ngày: người dùng duyệt bảng độ khó + luật 2 bi; giây dư đổi thành sao thưởng; dựng HTTPS cho Preview.
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất, chờ duyệt · `?` = chưa trả lời.
> Thiết kế hình (người dùng **duyệt 2026-11-24**): canvas "Game 8 — Mê Cung Lăn Bi (thiết kế)" (https://claude.ai/artifact/TPkjEeEwW1zjdSN46eFJW8) — Màn bắt đầu, Lấy mốc phẳng + đếm ngược, Màn 3 / 9 / 15 (3 mức lưới), Bi rơi xuống màn sau, Kết quả, Icon, Ảnh bìa, Thông số font/màu, Cách chơi, Lên cấp độ 2, Màn 17 (2 bi), Bảng độ khó.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-08` |
| Vị trí trên bản đồ | **Thứ 12 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-08`) |
| Tên game (VI / EN) | **Lăn Bi** / **Tilt Maze** — tên tạm **[ND 2026-11-24]** |
| Trạng thái | Thiết kế, bảng độ khó, luật 2 bi **đã duyệt 2026-11-24**. **Bước 1 đã code 2026-11-24** (`scripts/TiltMaze.ts`, bundle `game-08`): cấp độ 1 (1 bi, bậc 1–8), sao + sao thưởng, lỗ đích rơi xuống màn sau, đồng hồ để bàn, màn bắt đầu / cách chơi / lấy mốc phẳng / kết quả. Âm thanh thêm cùng ngày. **Bước 2 đã code 2026-12-04: cấp độ 2 (2 bi, 2 lỗ đích, từ màn 17)**, xem mục cuối |

## A. Ý tưởng

1. **Ý tưởng** → Mê cung lăn bi (kiểu đồ chơi khay nhựa): nghiêng điện thoại để lăn bi tới lỗ đích trước khi hết giờ; bi rơi qua lỗ xuống mê cung tiếp theo. **[ND]**
2. **Thể loại** → Vật lý + phản xạ, chơi liên tiếp nhiều màn.
3. **Cảm xúc** → Bi có quán tính, hay trượt quá chỗ rẽ → "cay cú"; đồng hồ báo thức rung chuông khi sắp hết giờ.
4. **Tham khảo** → Đồ chơi mê cung lăn bi. Không dùng hình in trên đồ chơi (gấu, nhân vật...), toàn bộ hình tự vẽ.
5. **Điểm đặc biệt** → Game duy nhất điều khiển bằng **nghiêng máy**; bi rơi từ màn này xuống màn sau như rơi qua tầng tháp.

## B. Phong cách

10. Phẳng, viền mực đậm, khay nhựa có cạnh dưới dày; tường nhựa trong (xanh nhạt, có vệt sáng); bi sắt bóng. **[Đề xuất, đã duyệt theo canvas]**
11. Bảng màu: nền `#2B2350` (tím than), khay `#FF7A59` / cạnh dưới `#C94F35`, mặt mê cung `#FBF3E6`, tường `#8FD8F2` (viền `#4FA9D2`), mực `#241B3A`, vàng nút/điểm `#FFD23F`, ô bắt đầu `#3DBE7A`, sắp hết giờ `#FF4D5E`, sao vàng `#FFC83D`, sao bạc `#D5DCE6`, mặt đồng hồ `#FF8A5B`; bi thứ 2 màu đồng (`#F3B98E` → `#C46A35`). **Màu chính: `#FF7A59`**.
12. **Font** (SIL OFL, có tiếng Việt — kiểm tra lại dấu khi tải file; bản tĩnh để ở `games/game-08/fonts/` + giấy phép):
    - **Paytone One Regular 400**: tên game "LĂN BI" (58, bìa 54), tiêu đề lớn TỚI ĐÍCH! / HẾT GIỜ! / CẤP ĐỘ 2 (40–52), số đếm ngược (34), điểm kết quả (96), nút (22), điểm HUD (22), "+2/+4" trên sao, chữ BẮT ĐẦU / ĐÍCH trên mê cung.
    - **Quicksand Bold 700**: chữ thường, gợi ý (15–16), nhãn MÀN (12), chữ nhỏ (12–14). Quicksand Medium 500 cho đoạn giải thích ở màn Cách chơi (14).
    - Nút có icon: Chơi = tam giác, Chơi lại = mũi tên vòng, Về bản đồ = bản đồ gấp, Cách chơi = dấu hỏi, Hiểu rồi = tam giác.

## C. Lối chơi

13. **Vòng chơi**: nghiêng máy → bi lăn trong mê cung → nhặt sao (tùy chọn) → bi rơi vào lỗ đích → rơi xuống mê cung tiếp theo. **[ND]**
14. **Điều khiển**: nghiêng máy (gia tốc kế); lắc mạnh thì bi lăn nhanh, có vệt mờ + đường tốc độ phía sau bi. **[ND]** Dự phòng khi thử trên Mac: phím mũi tên / kéo chuột. **[Đề xuất]**
    - **Mốc phẳng**: đầu mỗi ván lấy góc đang cầm máy làm mặt phẳng ("Cầm máy thoải mái" + đếm 3-2-1). **[Đề xuất]**
15. Dọc, khóa hướng (nghiêng mạnh không được xoay màn hình).
16. Bắt đầu: màn bắt đầu (Chơi / Cách chơi); lần đầu bấm Chơi thì hiện Cách chơi trước → lấy mốc phẳng → màn 1.
17. **Kết thúc**: hết giờ = hết ván (không có mạng). Chơi vô tận.
18. Thời lượng: người mới ~2–3 phút, người giỏi 10 phút trở lên.
19. **Điểm** **[ND: sao +2/+4; còn lại Đề xuất]**:
    | Hành động | Điểm |
    |---|---|
    | Qua màn ở cấp độ 1 (1 bi) | +1 |
    | Qua màn ở cấp độ 2 (2 bi) | +2 |
    | Sao bạc | +2 |
    | Sao vàng (ở ngõ cụt xa nhất) | +4 |
    | Sao thưởng (từ giây dư màn trước, vòng xanh lá) | +2 |
20. **Đồng hồ**: đồng hồ báo thức để bàn đếm ngược (thân vàng, 2 chuông; phần cam trên mặt = thời gian còn lại). Dưới 5 giây: đỏ, nghiêng, rung chuông, viền màn hình đỏ. **[ND]** **Giây dư KHÔNG cộng sang màn sau** (mỗi màn đồng hồ riêng, theo bảng mục D). Thay vào đó: **mỗi 10 giây dư = 1 sao thưởng hiện thêm ở màn tiếp theo** **[ND 2026-11-24]**. Sao thưởng: bạc +2, có vòng xanh lá + tia lấp lánh, đặt ở ngõ cụt chưa có sao; tối đa 2 sao thưởng/màn; màn qua bằng 2 bi cũng tính như vậy. **[ND 2026-11-24: +2, tối đa 2]**
21. **Mê cung**: sinh bằng thuật toán "growing tree" (trộn giữa đường dài ít nhánh và nhiều ngõ cụt ngắn) + mở thêm vài bức tường để có vòng lặp. **Cố định theo số màn** (sinh từ mã màn) → mọi người gặp cùng mê cung ở cùng màn, công bằng khi xếp hạng; luôn có đường tới đích. **[Đề xuất]**
    - Sao đặt ở ngõ cụt nằm ngoài đường ngắn nhất; sao vàng ở ngõ xa nhất.
    - **Đích luân phiên** (cấp độ 1): lỗ đích ở góc dưới, đổi trái ↔ phải mỗi màn; ô bắt đầu màn sau nằm ngay dưới lỗ.
22. **Vật lý**: tự viết va chạm bi – tường theo lưới (không cần Box2D) [Đề xuất, hỏi khi code]; bi có quán tính + ma sát, đụng tường nảy nhẹ; 2 bi va vào nhau thì nảy.

### Cấp độ 2 — 2 bi [ND: cấp độ 1 = 1 bi, cấp độ 2 = 2 bi]
- Từ màn 17 (sau khi qua 16 màn cấp độ 1), màn "CẤP ĐỘ 2 — Thêm 1 viên bi!".
- Cả 2 bi lăn cùng lúc theo cùng độ nghiêng. **[Đề xuất]**
- **[ND 2026-11-24: luật 2 bi ổn]** 2 lỗ đích ở 2 góc dưới, mỗi lỗ nhận 1 bi; bi rơi trước nằm chờ trong lỗ (lỗ đã có bi thì bi kia lăn qua được). Cả 2 bi rơi mới qua màn; 2 bi rơi xuống 2 ô bắt đầu ở 2 góc trên của màn sau. **[Đề xuất]**
- Bi thứ 2 màu đồng để dễ phân biệt; HUD có "Bi về đích 1/2".

## D. Độ khó (người dùng duyệt 2026-11-24 — mỗi bậc chơi 2 màn [ND])

| Cấp độ | Bậc | Màn | Lưới | Kiểu mê cung | Sao | Thời gian gợi ý |
|---|---|---|---|---|---|---|
| 1 (1 bi) | 1 | 1–2 | 4×6 | Đường dài, gần như không rẽ | 1 bạc | 25 s |
| 1 | 2 | 3–4 | 5×7 | Đường dài, ít nhánh | 1 bạc | 30 s |
| 1 | 3 | 5–6 | 5×8 | Thêm vài nhánh + 1 vòng lặp | 1 (bạc/vàng) | 25 s |
| 1 | 4 | 7–8 | 6×9 | Nhiều nhánh hơn, 2 vòng | bạc + vàng | 30 s |
| 1 | 5 | 9–10 | 7×10 | Nửa đường dài, nửa ngõ cụt; 3 vòng | bạc + vàng | 35 s |
| 1 | 6 | 11–12 | 7×11 | Nhiều ngã rẽ; 4 vòng | bạc + vàng | 35 s |
| 1 | 7 | 13–14 | 8×12 | Rất nhiều ngõ cụt ngắn; 6 vòng | bạc + vàng | 40 s |
| 1 | 8 | 15–16 | 9×13 | Ngõ cụt dày đặc; 8 vòng | bạc + vàng | 40 s |
| 2 (2 bi) | 9 | 17–18 | 5×7 | Nghỉ thở, làm quen 2 bi | bạc + vàng | 35 s |
| 2 | 10 | 19–20 | 6×8 | Ít nhánh | bạc + vàng | 40 s |
| 2 | 11 | 21–22 | 6×9 | Thêm nhánh, 3 vòng | bạc + vàng | 40 s |
| 2 | 12 | 23–24 | 7×10 | Nhiều ngã rẽ, 4 vòng | bạc + vàng | 45 s |
| 2 | 13 | 25–26 | 8×12 | Rất nhiều ngõ cụt, 6 vòng | bạc + vàng | 55 s |
| 2 | 14 | 27–28+ | 9×13 | Ngõ cụt dày đặc, 8 vòng; lặp vô tận | bạc + vàng | 60 s → giảm |

- **Thông số "kiểu mê cung"** (growing tree, `p` = tỉ lệ chọn ô ngẫu nhiên: 0 = đường dài, 1 = nhiều ngõ cụt): bậc 1–2 p=0; 3: 0,15; 4: 0,3; 5: 0,5; 6: 0,6; 7: 0,8; 8: 1. Cấp độ 2: bậc 9: 0; 10: 0,2; 11: 0,4; 12: 0,6; 13: 0,8; 14: 1. Số bức tường mở thêm (vòng lặp) như cột "Kiểu mê cung".
- **Thời gian** tính riêng từng mê cung (làm tròn lên bội số 5 giây): 1 bi = 5 + 1,2 × số ô đường ngắn nhất + 0,3 × số ngã rẽ; 2 bi = 8 + 1,2 × đường dài hơn + 0,6 × đường ngắn hơn + 0,3 × số ngã rẽ. Cột thời gian ở bảng là trung vị của 300 mê cung thử mỗi bậc.
- **Sau màn 28**: giữ lưới 9×13, mỗi màn bớt 1 giây (tối thiểu 45 giây).
- **Ước lượng điểm**: người mới dừng khoảng bậc 3–4 (~10–15 điểm); qua hết cấp độ 1 + nhặt nửa số sao ≈ 40 điểm.
- Để sau (gợi ý): lỗ bẫy trên đường (rơi vào mất giây), mặt trơn (ít ma sát), tường di động.

## E. Nhận diện

Icon: khay cam xoay nghiêng, mê cung 5×5, bi đang lăn, 1 sao bạc. Ảnh bìa: chữ "LĂN BI" + khay mê cung 8×5 có 2 sao và lỗ đích. Xuất `resources/catalog/game-08/icon.png` (256) + `cover.png` (1350×900), nguồn `art-src/game-08/gen.py` (chưa làm).

## G. Âm thanh (đã làm 2026-11-24, người dùng yêu cầu)

Tự tổng hợp bằng `art-src/game-08/sfx.py` → `sounds/` (WAV 44,1 kHz mono). Tôn trọng công tắc Hiệu ứng của Core; tạm dừng thì tắt tiếng lăn.

| Âm thanh | Phát khi |
|---|---|
| `roll` (vòng lặp 1,2 s) | bi đang lăn: to dần theo tốc độ bi, im khi bi đứng yên / rơi lỗ / tạm dừng |
| `bump` | bi đụng tường mạnh (to nhỏ theo lực va, tối đa ~14 lần/giây) |
| `star_silver` / `star_gold` / `star_bonus` | nhặt sao bạc / vàng / sao thưởng |
| `exit` | bi lọt lỗ đích (tiếng "bộp" + tiếng huýt rơi + chuông nhỏ) |
| `land` | bi rơi xuống màn sau |
| `tick` / `tock` | mỗi giây trong 5 giây cuối |
| `alarm` | hết giờ (chuông báo thức reo) |
| `start` | bắt đầu màn 1 sau 3-2-1 |
| `button` | bấm nút |

Chưa có nhạc nền. Rung máy (cần lệnh GameHost mới) để sau.

## H. Màn hình

Màn bắt đầu → (Cách chơi lần đầu) → Lấy mốc phẳng 3-2-1 → [Chơi → bi rơi xuống màn sau]… → (Lên cấp độ 2 sau màn 16) → Hết giờ → Kết quả (HẾT GIỜ!, điểm + chi tiết "N màn" / "sao +X", Kỷ lục mới!, Cao nhất, tiến độ mở khóa, hạng tạm thời, Chơi lại / Về bản đồ). Nút tạm dừng của Core ở góc trên trái; **game chừa vùng riêng** (HUD bắt đầu từ x = 70 px).

## I. Gắn với Core

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **45 điểm Dò Mìn**; đạt **60 điểm** ở game này → mở Đấu Trường.
39. Gửi kèm điểm: thời gian chơi, số màn qua, số sao bạc/vàng, cấp độ cao nhất, số lần chạm tường.
40. Lưu trên máy: `tutorialSeen`.
41. Có thể cần: đọc gia tốc kế (Cocos `input.setAccelerometerEnabled` — game tự làm được), rung máy (lệnh GameHost mới — hỏi trước).

## J. Giới hạn kỹ thuật

- iPhone Safari chỉ cho đọc cảm biến nghiêng khi trang chạy **HTTPS** và người chơi bấm cho phép → **đã dựng HTTPS tạm cho Preview** (người dùng chọn 2026-11-24): `bash tools/https-preview.sh` (Cloudflare Quick Tunnel, tự tải `cloudflared` arm64 vào `tools/bin/`), mở địa chỉ `https://….trycloudflare.com` trên điện thoại.
- Code phải **xin quyền cảm biến trên iOS** (`DeviceMotionEvent.requestPermission()`) ngay trong lần chạm nút Chơi; bị từ chối → báo cho người chơi + dùng điều khiển dự phòng (kéo).
- Lưới 9×13 trên màn hình 390 px: ô 36 px, bi bán kính ~11 px — vẫn đủ lớn.

## Bước 1 đã code (2026-11-24)

- `scripts/TiltMaze.ts`: mê cung sinh bằng code theo số màn (cùng màn = cùng mê cung), bi lăn có quán tính + ma sát, va tường nảy nhẹ (tự viết, không dùng Box2D), lỗ đích hút nhẹ khi bi tới gần.
- **Cảm biến**: bật trong lần chạm nút Chơi / Hiểu rồi / Chơi lại (iPhone hỏi quyền chuyển động lúc đó). Cocos mặc định đọc 200 ms/lần → đặt 16 ms. Mốc phẳng lấy trung bình trong 3-2-1; nếu người chơi bấm "Cho phép" muộn thì game tự lấy mốc trong ~0,2 s đầu khi có số liệu. Hướng trục tự nhận theo cách cầm máy (đầu máy cao hơn đáy).
- **Dự phòng** (Preview trên Mac / không có cảm biến): phím mũi tên hoặc WASD; kéo trên màn hình = cần điều khiển ảo (kéo càng xa càng nghiêng mạnh).
- ~~Sau màn 16: tạm lặp bậc 8 (1 bi)~~ → cấp độ 2 đã code ở bước 2 (2026-12-04), xem bên dưới.
- Gửi kèm điểm: thời gian chơi, số lần chạm/phím, số màn qua, màn cuối, số sao bạc/vàng/thưởng, số lần đụng tường mạnh, có dùng cảm biến không.
- **Lệnh thử trên Preview**: `?lbLevel=N` (bắt đầu từ màn N), `?lbTime=S` (mỗi màn S giây), `?lbSens=1.5` (độ nhạy nghiêng), `?lbFlip=1` (đảo chiều nếu bi lăn ngược trên máy nào đó). Thử trên điện thoại: `bash tools/https-preview.sh` rồi mở `https://….trycloudflare.com/?play=12`.
- Icon / ảnh bìa: `resources/catalog/game-08/`, nguồn `art-src/game-08/gen.py`.

## Bước tiếp theo (đề xuất)

1. Người dùng chơi thử bước 1 trên điện thoại, chỉnh độ nhạy / ma sát / thời gian.
2. Bước 2: cấp độ 2 (2 bi, 2 lỗ, màn "Lên cấp độ 2").

## Chỉnh sau chơi thử (người dùng 2026-11-24, tối)

- Bi lăn **nhanh hơn 10%**: lực kéo và tốc độ tối đa × 1,1 (`ROLL_BOOST`).

## Chỉnh 2026-12-04 (người dùng)

- Thời gian mỗi màn −15% (`TIME_MUL` = 0,9 × 0,85). Mê cung sinh **ngẫu nhiên mỗi lần** (trước đây cố định theo số màn).
- **Chìa khóa từ màn 3**: mỗi mê cung có 1 chìa khóa vàng nằm ở một ngõ cụt (bốc ngẫu nhiên trong nửa xa đường chính hơn); lỗ đích bị **nắp có ổ khóa** che, bi lăn qua không rơi. Ăn chìa khóa → chìa bay tới đích, nắp bật ra, hiện chữ "ĐÍCH ĐÃ MỞ!". Thời gian màn cộng thêm quãng đi về lấy chìa (1,2 s × 2 × số ô từ đường chính). Lần đầu gặp trong ván: thẻ vàng "Ăn chìa khóa để mở lỗ đích!". Âm thanh mới `key`, `unlock` (`art-src/game-08/sfx.py`). Hằng `KEY_FROM` trong `TiltMaze.ts`.

- **Điểm qua màn (2026-12-04)**: cộng **số giây còn lại** trên đồng hồ (làm tròn lên như đồng hồ hiển thị, tối thiểu 1) thay cho +1 mỗi màn. Sao bạc +2, vàng +4, sao thưởng +2 giữ nguyên. Màn kết quả: chip "N màn · +X giây".


## Bước 2 đã code (2026-12-04, người dùng yêu cầu): cấp độ 2 — 2 bi

- Qua màn 16 → màn **"CẤP ĐỘ 2 — Thêm 1 viên bi!"** theo artboard "Lên cấp độ 2" (dòng nhỏ "QUA 16 MÀN · LÊN", chữ CẤP ĐỘ 2 vàng, mê cung minh họa 6×6 có bi thép + bi đồng, 3 dòng luật, "Chạm để tiếp tục"). Đồng hồ không chạy trong lúc này; chạm thì mê cung 17 trượt lên như bình thường.
- **Màn 17 trở đi** (artboard "Màn 17"): 2 ô bắt đầu ở 2 góc trên, 2 lỗ đích ở 2 góc dưới; bi thứ 2 màu đồng. Cả 2 bi lăn theo cùng độ nghiêng, **va vào nhau thì nảy** (hệ số nảy 0,6, có tiếng cộp). Bi lọt lỗ trước thì nằm chờ trong lỗ (thu nhỏ 72 %), lỗ đã có bi thì không hút nữa, bi kia lăn qua được. Cả 2 bi vào lỗ mới qua màn. Thẻ **"Bi về đích: n/2"** dưới khay (2 bi nhỏ, bi đã về có dấu tích).
- **Điểm qua màn cấp độ 2 = số giây còn lại** như cấp độ 1 (theo luật 2026-12-04 "điểm qua màn = giây còn lại"; dòng "+2 điểm" trên canvas đổi thành "cộng số giây còn lại").
- **Chìa khóa** (từ màn 3) mở **cả 2 lỗ**; chìa không bao giờ nằm trên ô lỗ đích.
- Bậc 9–14 theo bảng mục D (lưới 5×7 → 9×13, p 0 → 1, vòng lặp 0 → 8, 2 sao bạc + vàng). Mỗi bi đi về lỗ sao cho chuyến dài hơn là ngắn nhất. Thời gian = 8 + 1,2 × đường dài hơn + 0,6 × đường ngắn hơn + 0,3 × ngã rẽ (+ đường vòng lấy chìa), làm tròn lên bội số 5, rồi × 0,765. Mô phỏng 300 mê cung/bậc: màn 17 trung bình ~38 s, màn 27–28 ~55 s.
- Sau màn 28: lặp bậc 14, mỗi màn bớt 1 giây (tối thiểu 45 s trước khi nhân 0,765).
- Lệnh thử: `?lbLevel=17` vào thẳng cấp độ 2 (không có màn giới thiệu), `?lbLevel=15` để xem màn "CẤP ĐỘ 2".

## Cập nhật 2026-12-27 (người dùng)
- **Bớt thời gian**: màn 1–12 **−25 %**, từ màn 13 **−10 %** (nhân thêm sau `TIME_MUL` 0,765, trước khi trừ giây theo `timeCut`; Claude hiểu màn 12 thuộc nhóm −25 %). Code: `levelTimeMul()` trong `TiltMaze.ts`.
- **2 chìa khóa từ màn 12** (người dùng): từ màn 12 mỗi mê cung có **2 chìa**, phải ăn đủ cả 2 lỗ đích mới mở (màn 3–11 vẫn 1 chìa). Ăn chìa thứ nhất: chữ "Chìa khóa 1/2", nắp khóa vẫn đóng; chìa thứ hai: nắp bật, "ĐÍCH ĐÃ MỞ!". Lần đầu gặp màn 2 chìa có nhắc "Ăn đủ 2 chìa khóa để mở lỗ đích!". Chìa đặt ở 2 ngõ cụt khác nhau (cách nhau nếu được); thời gian cộng thêm quãng đi lấy cả 2 chìa (như luật cũ cho 1 chìa). Code: `KEY2_FROM = 12`, `Maze.keys` trong `TiltMaze.ts`.
