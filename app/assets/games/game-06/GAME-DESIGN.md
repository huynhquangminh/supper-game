# GAME-DESIGN — game-06 · Ball Color
> **Tên chốt (người dùng 2026-12-15): Bóng Màu · Ball Color** (trước là "Ball Color"). Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-23 (ý tưởng, thiết kế màn hình, bộ chướng ngại; **bước 1 đã code**, độ khó cố định để chơi thử). Bản 2: 2026-11-24 (chướng ngại bắt buộc / không bắt buộc, ngôi sao +2). Bản 3: 2026-11-24 (bảng độ khó của người dùng, đã code).
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất, chờ duyệt · `?` = chưa trả lời.
> Thiết kế hình: canvas "Game 6 — Vòng Màu: thiết kế màn chơi" (https://claude.ai/artifact/AKHdnnaw1664tGfXwANWhE) — 1 · Màn chơi, 2 · Cách chơi, 3 · Màn bắt đầu, 4 · Chạm sai màu: bóng nổ, 5 · Kết quả, 6 · Bộ đối tượng, 7 · Chạm đúng màu: đoạn nổ, 8 · Các loại chướng ngại, 9 · Gợi ý thêm (hình tròn, hình xoay). (Canvas còn ghi tên tạm cũ "Vòng Màu".)

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-06` |
| Vị trí trên bản đồ | **Thứ 19 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-06`) |
| Tên game (VI / EN) | **Ball Color** / **Ball Color** **[ND 2026-11-23]** (tên tạm trước đó: "Vòng Màu") |
| Trạng thái | **Bước 1 đã code 2026-11-23** (`scripts/BallColor.ts`, bundle `game-06`); **bảng độ khó đã code 2026-11-24** (mục D). Icon / ảnh bìa là **bản tạm** (người dùng thảo luận sau) |

## A. Ý tưởng

1. **Ý tưởng** → Quả bóng có **vòng ngoài** (màu phải chạm) và **lõi** (màu kế tiếp). Chướng ngại vật nhiều đoạn màu trôi xuống; kéo bóng qua lại để chạm đúng đoạn cùng màu vòng ngoài. **[ND]**
2. **Thể loại** → Phản xạ + chọn màu, endless.
3. Điểm đặc biệt: luật **"lõi thành vòng"** **[ND]**: qua một chướng ngại thì màu lõi nở ra thành vòng ngoài, lõi nhận màu mới → người chơi nhìn lõi để chuẩn bị trước.

## B. Phong cách

10. Phẳng, viền đen đậm `#0B0817`, nền đêm tím than `#17122B` có chấm bi mờ. **[Đề xuất — theo canvas]**
11. Bảng màu: hồng `#FF4D8D`, vàng `#FFD23F`, xanh ngọc `#2EE6C5`, tím `#9B6BFF` (khác nhau cả độ sáng); ô nền `#231B3D`. **Màu chính: `#FF4D8D`**.
12. **Font: Lexend** (Google Fonts, SIL OFL, có tiếng Việt; bản tĩnh cắt còn Latin + tiếng Việt ở `fonts/` + `OFL-Lexend.txt`):
    - **ExtraBold 800**: số điểm trong ván (56), tên game "Ball Color" (64, "Ball" mỗi chữ một màu, "Color" trắng, bóng đổ đen 6), số điểm ở kết quả (96), nút chính (Chơi 22–24, Chơi lại 21), "Sai màu!" (26), tiêu đề thẻ cách chơi (15), "Kỷ lục mới!" (15), "+1" (30).
    - **SemiBold 600**: nút phụ (Cách chơi 16, Về bản đồ 17), nhãn dòng kết quả (15), "HẾT VÁN" (16), kỷ lục ở màn bắt đầu (15), gợi ý "Kéo ngang" (12).
    - **Regular 400**: chữ giải thích (12,5–13).

## C. Lối chơi (bước 1)

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (chướng ngại chưa trôi; giữ tay kéo tiếp được luôn). Code: `showWait` / `endWait`.

13. Chướng ngại trôi từ trên xuống mép dưới (bóng như bay lên); bóng đứng ở ~25% từ đáy. **[ND]**
14. **Điều khiển**: kéo ngang ở bất kỳ đâu trên màn hình, bóng đi theo **độ dời** của ngón tay (ngón tay không che bóng). **[Đề xuất]**
15. Dọc. **[ND]**
16. Bắt đầu: màn bắt đầu (Chơi / Cách chơi); lần đầu bấm Chơi thì hiện "Cách chơi" trước.
17. **Chạm đúng màu** → đoạn đó **nổ tung thành nhiều mảnh**, +1. **Chạm sai màu** → **bóng nổ tung**, hết ván (1 mạng). **[ND]**
    - Đoạn nào chạm: **tâm bóng quyết định** (đoạn gần tâm bóng nhất). **[Đề xuất]**
19. Điểm **[ND 2026-11-24]**:
    | Hành động | Điểm |
    |---|---|
    | Chạm đúng màu một thanh (bắt buộc) | +1 |
    | Chạm đúng màu một hình xoay (không bắt buộc) | +1 |
    | Nhặt ngôi sao | **+2** |

### Hai nhóm chướng ngại **[ND 2026-11-24]**
- **Bắt buộc**: thanh ngang, thanh chéo (và thanh trượt, đoạn co giãn) — **phủ hết bề ngang màn hình**, phải chạm đúng màu để qua. **Chỉ nhóm này làm đổi màu bóng** (lõi nở thành vòng ngoài). **[Đề xuất]**
- **Không bắt buộc**: hình xoay (dấu +, vòng tròn, sau này F–J) — **rộng 80% màn hình**, có thể **né qua** hoặc chạm đúng màu để lấy điểm. Đặt **lệch 10% về một bên** nên bên kia còn khe 20% (≈ 1,6 lần bóng) để lách. **[Đề xuất]**
  - Chạm đúng màu: cánh/cung đó nổ, +1, phần còn lại của hình mờ đi và không tính chạm nữa; **màu bóng giữ nguyên**. **[Đề xuất]**
  - Chạm sai màu: bóng nổ, hết ván (như mọi chướng ngại).
- **Ngôi sao +2** **[ND]**: xuất hiện ngẫu nhiên (~35% số khoảng trống) ở khoảng giữa hai chướng ngại, vị trí ngang ngẫu nhiên; chạm vào là nhặt, có tiếng chuông + mảnh lấp lánh. **[Đề xuất về tần suất]**

### Chướng ngại đã code (bước 1)
| Mã | Chướng ngại | Ghi chú |
|---|---|---|
| A | Thanh ngang 2–4 đoạn | đoạn hẹp nhất 72 (1,5 lần bóng) |
| S | Thanh trượt ngang | 3–4 đoạn, màu chạy vòng 60/s |
| C | Đoạn co giãn | không còn là loại riêng: thanh ngang / thanh chéo có đoạn co giãn (ranh giới giữa các đoạn chạy qua lại 20–40, chu kỳ 1,2–2 s) |
| D | Thanh chéo | nghiêng 10–20°, 2–3 đoạn |
| P | Dấu + xoay (không bắt buộc) | 4 cánh 4 màu, 1,4 rad/s, rộng 80% màn hình, lệch 10% về một bên |
| R | Vòng tròn xoay (không bắt buộc) | 4 cung 4 màu, 1,2 rad/s, rộng 80% màn hình, lệch 10% về một bên (bỏ luật "chạm 2 lần" cũ) |
~~Chưa code: F, G, H, I, J~~ → H (chong chóng) code 2026-11-25; **F, G, I, J code 2026-12-04** (xem cuối file).

**Công bằng**: mỗi thanh bắt buộc luôn có đoạn đúng màu vòng ngoài lúc bóng tới (màu lên lịch trước theo thứ tự các thanh; hình xoay không làm lệch lịch vì không đổi màu bóng). Lõi mới không trùng màu vòng ngoài mới.

## D. Độ khó — **bảng của người dùng 2026-11-24**

**Tốc độ ×1,1 so với bảng** (người dùng 2026-11-24 sau khi chơi thử: +10% mỗi bậc → thực tế 220, 220, 242, 242, 253, 264, 269,5, 280,5; từ 140: 280,5 + 7,7 mỗi 15 điểm, tối đa 374). Độ khó tăng theo **điểm**; bậc được đọc lúc chướng ngại được tạo (ngay trên mép màn hình). Tốc độ đổi dần (+30/s mỗi giây), không giật.

| Điểm | Tốc độ (/s) | Chướng ngại | Số đoạn mỗi thanh |
|---|---|---|---|
| 0–9 | 200 | thanh ngang, thanh chéo | 2 |
| 10–24 | 200 | thanh ngang, thanh chéo, **đoạn co giãn** | 2 |
| 25–44 | 220 | thanh ngang, thanh chéo | 3 |
| 45–55 | 220 | thanh ngang, thanh chéo, đoạn co giãn, **ngôi sao** | 3 |
| 56–70 | 230 | như trên | 4 |
| 71–88 | 240 | thanh ngang, thanh chéo, **dấu + xoay** | 3–4 |
| 89–109 | 245 | thanh chéo, dấu +, **thanh trượt, vòng tròn** | 3–4 |
| 110–139 | 255 | thanh ngang (co giãn), dấu +, vòng tròn, **hình xoay quay nhanh hơn** (×1,3) | 3–4 |
| 140+ | 255, **+7 mỗi 15 điểm**, tối đa 340 | trộn đủ loại; **khoảng cách giữa chướng ngại 250 → 200** (−5 mỗi 15 điểm) | 3, 4 hoặc 5 ngẫu nhiên |

Cách hiểu Claude đã chọn (**người dùng đồng ý 2026-11-24**, sẽ chơi thử rồi đánh giá độ khó):
- **Đoạn co giãn và ngôi sao: có từ mốc đầu tiên trở đi** (bảng không ghi lại ở hàng 25–44, 71–88, 89–109 nhưng vẫn bật). Thanh ngang / thanh chéo có đoạn co giãn với xác suất 50%; mỗi đoạn không bao giờ hẹp hơn 72 (1,5 lần bóng).
- **Loại chướng ngại theo đúng từng hàng** (vd 89–109 không có thanh ngang đứng yên, 110–139 không có thanh chéo / thanh trượt). Các loại trong hàng ra ngẫu nhiên, ngang nhau.
- Mốc chồng nhau trong bảng (110, 140): tính vào bậc sau. 140 = 255, 155 = 262, 170 = 269...
- Ngôi sao: ~35% số khoảng trống (chưa đổi theo bậc).

Lệnh thử trên Preview: `?bcStart=` (vd `?bcStart=89` để thử bậc 7), `?bcSpeed=` (ghi đè tốc độ cố định), `?bcOnly=A|S|C|D|P|R` (C = thanh có đoạn co giãn).

## E. Nhận diện (bản tạm, người dùng thảo luận sau)

Icon `resources/catalog/game-06/icon.png` (256, trong suốt) + ảnh bìa `cover.png` (1350×900); nguồn `art-src/game-06/gen.py`.

## G. Âm thanh

Tự tổng hợp (`art-src/game-06/sfx.py`): `hit_0..4` (đoạn nổ, cao dần), `explode` (bóng nổ), `star` (nhặt sao), `start` (bắt đầu ván), `button`. Chưa có nhạc nền.

## H. Màn hình

Màn bắt đầu → (Cách chơi lần đầu) → Chơi → bóng nổ (~0,8 s) → Kết quả (HẾT VÁN, điểm, Kỷ lục mới!, Kỷ lục của bạn, tiến độ mở khóa, hạng tạm thời, Chơi lại / Về bản đồ; ván chơi thử: Xem QC chơi thử thêm 1 ván). Nút tạm dừng của Core **đè lên góc trên trái** khung game (game không đặt gì quan trọng ở đó).

## I. Gắn với Core

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **50 điểm Đẩy Thùng**; đạt **40 điểm** ở game này → mở Môtô.
39. Gửi kèm điểm: thời gian chơi, số lần chạm tay (`actions`), số chướng ngại, tốc độ.
40. Lưu trên máy: `tutorialSeen`.

## Chỉnh sau chơi thử (người dùng 2026-11-24, tối)

- Tăng tốc thêm theo bậc: **+5% ở bậc 1, tăng đều tới +10% ở bậc cuối** (`tierBoost`, nhân thêm trên mức +10% trước đó).
- Bóng (vòng ngoài và lõi) **nhỏ đi 10%**.

## Chỉnh 2026-11-25 (người dùng)

- **Thêm 3 hình xoay không bắt buộc** (cùng luật dấu + / vòng tròn: rộng 80%, lệch 10%, chạm đúng màu +1, sai màu thua):
  - **T – Tam giác**: 3 cạnh 3 màu, 1,3 rad/s.
  - **N – Ngũ giác**: 5 cạnh từ 4 màu (cạnh thứ 5 không trùng hai cạnh kề), 1,0 rad/s.
  - **W – Chong chóng 3 cánh**: 3 cánh 3 màu, đầu cánh bẻ ngược chiều quay, có trục giữa như dấu +, 1,6 rad/s.
  - Bậc xuất hiện **[Đề xuất]**: tam giác từ 71 điểm (cùng dấu +), ngũ giác + chong chóng từ 89 điểm (cùng vòng tròn); 110+ và 140+ có cả 3. Lệnh thử `?bcOnly=TNW`.
- **Tốc độ +10% nữa**: hệ số chung 1,1 × 1,1 = 1,21 (cộng thêm mức +5–10% theo bậc).



## Chỉnh 2026-12-04 (người dùng: "thêm các hình xoay còn lại")

Code 4 hình còn lại của artboard 9 "Gợi ý thêm" (cùng luật không bắt buộc: không đổi màu bóng, chạm đúng màu +1, sai màu thua):
- **G – Hình vuông xoay** (`?bcOnly=Q`): 4 cạnh 4 màu, 1,1 rad/s, rộng 80 %, lệch 10 %.
- **I – Chuỗi hạt** (`?bcOnly=B`): hàng hạt tròn (bán kính 18, cách nhau 44 → khe hẹp hơn bóng) uốn sóng (cao 14), chạy ngang 60 U/s và nối đuôi qua mép. Phủ hết bề ngang nên **không né được**: phải canh hạt đúng màu (màu vòng ngoài có ít nhất mỗi 3 hạt một lần, không 2 hạt cùng màu đứng cạnh).
- **J – Hai vòng cạnh nhau** (`?bcOnly=J`): 2 vòng 4 cung, mỗi vòng rộng 40 % màn hình, xoay ngược chiều; tự chọn đi vòng trái hay phải. Một lần chạm.
- **F – Hai vòng lồng nhau** (`?bcOnly=F`): vòng trong bán kính 50 % vòng ngoài, xoay ngược chiều nhanh ×1,3. **Phải chạm đúng 2 lần** (cung vòng ngoài rồi cung vòng trong, mỗi lần +1) — khó nhất.
- Bậc xuất hiện **[Đề xuất]** theo thứ tự canvas E → H → G → I → J → F: vuông từ 71, chuỗi hạt từ 89, hai vòng cạnh nhau từ 110, hai vòng lồng nhau từ 140.
- **Icon / ảnh bìa hoàn thiện (2026-12-04, người dùng chọn "giữ hướng bản tạm, làm đẹp hơn")**: giữ bố cục cũ, thêm quầng sáng mềm (thay vòng nâu đục), viền mực + bóng đổ cho chữ "Ball Color", mảnh vỡ bung ra từ khe đoạn vừa nổ, vệt tốc độ dưới bóng, điểm sáng trên bóng, 2 ngôi sao +2. Nguồn `art-src/game-06/gen.py`.
