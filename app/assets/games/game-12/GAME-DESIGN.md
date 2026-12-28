# GAME-DESIGN — game-12 · Làm Toán
> **Tên chốt (người dùng 2026-12-15): Làm Toán · Quick Math**. Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-28. Luật + số liệu người dùng chốt 2026-11-28; **bản thiết kế đầy đủ (10 màn) đang chờ duyệt**, duyệt xong mới code cả 2 cấp độ.
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất.
> Canvas: "Làm Toán — Thiết kế game 12" (https://claude.ai/artifact/F1xNUjXvbzejckS6TVFGmx): 1 Màn bắt đầu · 2 Kiểu A · 3 Kiểu B + Quá giỏi · 4 Bốn kiểu xếp viên · 5 Màn kết quả · 6 Cấp độ 2 đang nối · 7 Nối đủ nhưng còn sai · 8 Hết giờ hiện dòng sai · 9 Lên cấp / chuyển bậc · 10 Cách chơi.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-12` |
| Vị trí | **Đã rút khỏi con phố 2026-12-27** (người dùng: thay bằng game 21 Nối số, giữ code). Trước đó ở vị trí 14 |
| Tên (VI / EN) | **Làm Toán** **[ND]** / Quick Math **[Đề xuất]** |
| Trạng thái | **Bước 1 đã code 2026-11-28 (cả 2 cấp độ)**: `scripts/LamToan.ts` + `scripts/MathGen.ts`, bundle `game-12` |

## A. Ý tưởng

1. Chạm các viên số và phép tính để ghép thành phép tính đúng, trước khi hết giờ. **[ND]**
2. Thể loại: puzzle nhanh / tính nhẩm có đồng hồ.
4. Tham khảo: ảnh người dùng gửi (viên tròn quanh dấu "= 12"). Chỉ lấy lối chơi; không lắc máy để trộn, game trộn sẵn **[ND]**.

## B. Phong cách

10. **Trang vở giấy bút** **[ND]**: nền vở ô li `#FBF8EF`, dòng kẻ xanh `#B9CBE8`, ô li `#DCE5F3`, lề đỏ `#E57373`; số = mực xanh `#1F3A93`, phép tính = mực đỏ `#D7263D`; viên đang chọn tô dạ quang `#FFE45C`; đúng = xanh lá `#2E9E5B` (nền `#BFE8CC` / `#E6F4EA`); thanh thời gian = nét bút chì sọc xám.
11. **Màu chính** (gian trên con phố, màn tải): mực xanh bút bi `#2F5BD3` **[ND đồng ý 2026-11-28]**.
12. **Font** (Google Fonts, SIL OFL, có tiếng Việt): **Sriracha** Regular (tiêu đề, số trên viên, số điểm, nút) + **Patrick Hand** Regular (chữ thường, nhãn, đồng hồ phụ). Đặt bản sao ở `games/game-12/fonts/` + giấy phép.
- Viên số: tròn méo kiểu vẽ tay, viền mực xanh 2,5, bóng lệch 2×3, xoay nhẹ ±4°. Ô đáp án: gạch chân như viết vào vở.
- Nút tạm dừng của Core **đè lên khung game** góc trên trái (chừa vùng 14–58 px, không đặt chữ dưới đó).

## C. Lối chơi

13. Mỗi câu: đọc đề → chạm lần lượt các viên → viên bay lên ô trống trên đề; chạm lại viên (hoặc ô) để bỏ. Đủ ô thì tự chấm. **[ND: chạm từng viên]**
14. Điều khiển: chạm (cấp độ 2: chạm–chạm hoặc kéo nối).
15. Dọc.
16. Bắt đầu: nút Chơi → đếm 3-2-1 (Core) → câu 1.
17. **Thua: chỉ khi hết thời gian của câu / bảng** **[ND]**. Không có mạng.
- Hai kiểu câu **trộn lẫn ngẫu nhiên** trong cùng ván **[ND]**:
  - **Kiểu A – Tìm phép tính**: đề cho kết quả (`? ? ? = 12`), người chơi chọn số + phép tính.
  - **Kiểu B – Ghép cho khớp**: đề cho **số đầu + kết quả** (`4 ? ? = 24`) hoặc **số đầu + phép tính đầu** (`4 × ? = ?`); người chơi chọn phần còn lại, **kể cả phép tính** **[ND]**.
- Ghép sai (đủ ô mà sai): viên rung, ô xóa, chơi tiếp cùng câu (đồng hồ vẫn chạy). **[Đề xuất]**
- **Thứ tự tính đúng quy tắc toán** (nhân chia trước) **[ND]**. Mọi kết quả trung gian và cuối là số nguyên dương, chia hết. **[Đề xuất]**
- Bàn có viên nhiễu; có thể có nhiều cách đúng, cách nào đúng cũng tính.
- **4 kiểu xếp viên** **[ND]**, mỗi câu bốc ngẫu nhiên: lục giác (6 quanh + 1 giữa), tam giác (1–2–3), vuông (3×3), tròn (8). Số viên: Dễ 6 · Trung bình 7–8 · Khó 9.
19. **Điểm** **[ND]**:
   | Hành động | Điểm |
   |---|---|
   | Trả lời đúng 1 câu | +1 + số giây còn lại (làm tròn lên) |
   | Trả lời đúng trong **40% thời gian đầu** của câu | thêm **+10**, dấu đỏ "+10 Quá giỏi!" (ND đồng ý nới từ 20% lên 40%) |
- Đồng hồ: hình đồng hồ báo thức + số giây đếm ngược có phần trăm giây (vd `2.47s`) + thanh bút chì. **[ND]**

## D. Độ khó

### Cấp độ 1 (ND chốt 2026-11-28; thời gian TB/Khó theo đề xuất, ND đồng ý)
| Bậc | Số câu | Phép tính / câu | Thời gian / câu | Phép dùng [Đề xuất] |
|---|---|---|---|---|
| Dễ | 10 | 1 (`a + b = c`) | 4 s | + − |
| Trung bình | 30 | 2 (`a + b − c = d`) | 7 s | + − × |
| Khó | 30 | 3 | 10 s | + − × ÷ |
Số ngẫu nhiên **cả 1 và 2 chữ số** **[ND 2026-11-28]**: số cộng/trừ 1–9 (35%) hoặc 10–60 (65%); thừa số 2–12 (đôi khi 10–15); số bị chia = số chia (2–9) × thương (2–12), ≤ 99; mọi số trên viên ≤ 99, kết quả 1–99, tổng dần không âm; không có "a ÷ b ÷ c". **[Đề xuất]**

### Cấp độ 2 – Nối (ND ý tưởng 2026-11-28; từ câu 71, sau bậc Khó)
Hai cột: trái = phép tính, phải = đáp án, **thứ tự xáo trộn** mỗi bên; nối mỗi phép tính với đúng đáp án. **[ND]** Chỉ thua khi hết giờ **[ND]**. Đáp án trong một bảng không trùng nhau.
- Nét nối luôn màu bút chì xám, **không báo đúng/sai giữa chừng**; chạm ô đã nối để gỡ và nối lại **[ND]**. Không trừ giây khi nối sai **[ND]**.
- Nối đủ mà còn sai: hiện chữ "Còn chỗ sai, kiểm tra lại nhé!", không chỉ dòng nào, đồng hồ vẫn chạy **[Đề xuất]**.
- **Hết giờ mới hiện dòng sai** **[ND]**: đúng = xanh lá ✓, sai = đỏ ✗, đáp án đúng = nét đứt xanh lá; ~2 s (chạm bỏ qua) rồi sang màn kết quả.
- Điểm: nối đủ và đúng hết → +1 mỗi cặp + số giây còn lại (làm tròn lên); xong trong 40% đầu: +10 Quá giỏi **[ND đồng ý]**.
- Vào cấp độ 2 có dấu "LÊN CẤP ĐỘ 2!" (~2 s); chuyển bậc ở cấp độ 1 có dấu nhỏ ~1 s **[Đề xuất]**.

Thời gian = đề xuất của Claude **giảm 1 s mỗi bậc** **[ND 2026-11-28]**.

| Bậc | Hàng mỗi bên | Phép tính / dòng | Thời gian / bảng | Số bảng | |
|---|---|---|---|---|---|
| 1 | 2 | 2 | 11 s | 3 | |
| 2 | 3 | 2 | 15 s | 3 | |
| 3 | 3 | 3 | 19 s | 4 | |
| 4 | 4 | 2 | 19 s | 4 | |
| 5 | 4 | 3 | 25 s | 4 | |
| 6 | 5 | 2 | 24 s | 4 | |
| 7 | 5 | 3 | 31 s → lặp mãi, mỗi 3 bảng −1 s, tối thiểu 24 s | ∞ | |

## H. Màn hình
Bắt đầu (tên, kỷ lục, Chơi ▶, Cách chơi ?) → Chơi → Kết quả ("Hết giờ!", **đáp án đúng của câu cuối**, điểm, Kỷ lục mới, kỷ lục / câu đúng / số lần Quá giỏi, tới bậc nào, Chơi lại ↻, Về bản đồ 🗺).

## I. Gắn với Core
38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **45 điểm Đấu Trường**; đạt **90 điểm** ở game này → mở Lái Xee.
- Tôn trọng `ctx.info.devMode`: bật thì đồng hồ không hết giờ.

## J. Phạm vi
42. **ND 2026-11-28: duyệt thiết kế trước, rồi code cả 2 cấp độ** (cấp độ 1 + cấp độ 2 nối), kèm font, âm thanh, icon/ảnh bìa.

## Lệnh thử (Preview)
`?play=14` vào thẳng game · `?ltQ=71` bắt đầu ở câu N (71 = cấp độ 2) · `?ltTime=0.3` nhân thời gian · `?ltMode=A|B` · `?ltShape=hex|tri|sq|circ`. Chế độ nhà phát triển (`ctx.info.devMode`): hết giờ không thua.
