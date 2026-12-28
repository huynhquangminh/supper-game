# Game 21 — Nối số

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Ý tưởng người dùng 2026-12-27.
> Dòng **[Đề xuất]** = Claude tự chọn, chờ người dùng duyệt / chỉnh sau khi chơi thử. Không có dấu là người dùng đã chốt.
> Canvas thiết kế (có bản chơi thử): https://claude.ai/artifact/YJPCUZxcXEkBJ8H7sTkRvh

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-21` |
| Vị trí | **Thứ 14 trên con phố, thay chỗ game 12 Làm Toán** (người dùng 2026-12-27; code Làm Toán vẫn giữ) |
| Tên VI / EN | **Nối số** (người dùng) / Number Path [Đề xuất] |
| Trạng thái | **Bước 1 đã code 2026-12-27**, chờ chơi thử |
| Code | `scripts/NoiSo.ts` (game) · `scripts/Rules.ts` (luật, sinh sàn, điểm; không dùng `cc`, chạy thử được bằng Node) · `scripts/TileArt.ts` (hình ô + bảng màu, **sinh tự động** bằng `node art-src/game-21/export-art.js` từ `tiles.js`, đừng sửa tay) |
| Lệnh thử | `?nsGod=1` (đồng hồ đứng) · `?nsSize=1..7` (bắt đầu từ cỡ lưới thứ N) · `?nsFloor=tile\|key\|ice\|chess` · `?nsTime=N` |

## A. Ý tưởng & thể loại

1. Lưới ô có vài số hiện sẵn. Người chơi chọn ô đầu tiên rồi vẽ một nét liền qua mọi ô, các ô tự đánh số 1, 2, 3… và phải khớp với số cho sẵn.
2. Puzzle suy luận có đồng hồ, chơi vô tận.
3. Cảm xúc: "à, phải bắt đầu từ góc kia", rồi vẽ một mạch thật nhanh.
5. Điểm riêng: chọn ô bắt đầu là nửa câu đố; nốt nhạc cao dần theo nét vẽ và chạm nốt cao nhất đúng ở ô cuối.

## B. Bối cảnh & hình ảnh

8. **4 loại sàn, bốc ngẫu nhiên mỗi ván, không cần xem quảng cáo** (người dùng). Không trùng ván liền trước [Đề xuất]. Luật như nhau, chỉ khác hình và tiếng chạm ô:

    | Sàn | Ô trống | Ô đã vẽ | Vật cản [Đề xuất] |
    |---|---|---|---|
    | Bình thường (gạch bông [Đề xuất]) | xi măng | gạch bông | chậu cây |
    | Bàn phím (kiểu game Dò Mìn, hình vẽ riêng) | phím ngà | phím lún tối | phím hỏng, lòi công tắc |
    | Sàn băng | băng trong | băng xanh có hoa tuyết | hố băng |
    | Cờ vua | ô gỗ sáng / tối | ô ngả xanh | quân tốt / quân xe |

    Game này **không có hàng nhân vật / mẫu mở bằng QC** và không có nút "Đổi…" ở màn kết quả (ngoại lệ của CLAUDE.md quy ước 6, theo ý người dùng).
10. Phẳng. Hình gốc của cả 4 sàn: `art-src/game-21/tiles.js` (canvas, icon, ảnh bìa, game dùng chung).
11. Màu chính `#F2C230` [Đề xuất]. Bảng màu từng sàn: `THEMES` trong `tiles.js`.
12. **Font** (SIL OFL, đủ dấu tiếng Việt, đã để trong `fonts/`, tên PostScript riêng từng file) [Đề xuất]: **Phudu Black 900** cho tên game 86 (EN 44), điểm 60 (màn kết quả 132), lời khen 64, đồng hồ 34, nút chính 30, số trong ô (0,62 cỡ huy hiệu); **Mulish ExtraBold 800** cho nút phụ 17, dòng nhắc 18; **Mulish Bold 700** cho chữ thường 15–17.

## C. Lối chơi

14. **Điều khiển**: chạm ô để bắt đầu, kéo sang ô kề bên (không đi chéo).
    **Cả ván chơi (từ sàn 1 tới khi thua) chỉ được thu hồi 1 lần** (người dùng 2026-12-27; trước đó là mỗi màn 1 lần). Kéo lùi liền một hơi (bao nhiêu ô cũng được), chạm ô đã vẽ để cắt nét, chạm chỗ khác để vẽ nét mới, hoặc bấm nút "Thu hồi ×1" (xóa cả nét) đều tính là 1 lần.
    **Hết lượt mà bị kẹt** (không còn ô nào đi tiếp được): xóa nét, vẽ lại từ đầu sàn đó, **đồng hồ vẫn chạy** (người dùng). Còn lượt mà kẹt thì chỉ nhắc.
15. Dọc.
16. **Mở màn mỗi sàn** (người dùng):
    1. mọi ô bị che khóa;
    2. nắp bật mở lan theo đường chéo (70 ms mỗi nấc [Đề xuất]);
    3. ô có số chạy số thật nhanh rồi dừng lần lượt ở số được chọn (ô đầu 0,42 s, mỗi ô sau +0,17 s [Đề xuất]);
    4. **số cuối cùng dừng thì đồng hồ mới chạy**.

    Sàn 1: để ô khóa, chờ **"Chạm để chơi"** rồi mới mở (quy ước chung của app). Các sàn sau tự mở.
17. Hết giờ của sàn đang chơi là hết ván; trước màn kết quả, sàn hiện một cách đi đúng khoảng 2 giây [Đề xuất]. Đi sai không mất gì: ô đỏ lên và nói lý do. Tạm dừng thì sàn bị che [Đề xuất].
19. **Điểm tính theo thời gian và số lượng số trong màn** (người dùng 2026-12-27). Công thức [Đề xuất], tính khi xong cả sàn: `n + làm tròn(n × max(0, 1 − t / (3 + 1,2n)))`, n = số ô phải vẽ, t = số giây. Tức là mỗi số 1 điểm, vẽ càng nhanh càng gần gấp đôi. Ví dụ 3×4 (n = 12): vẽ 5 giây được 21 điểm, 10 giây được 17, từ 17,4 giây trở lên được 12.
    **Lời khen khi vẽ nhanh** (người dùng), n = số ô, tính từ lúc đồng hồ chạy [ngưỡng Đề xuất]:

    | Thời gian | Chữ | Tiếng |
    |---|---|---|
    | ≤ 1 + 0,35n giây | QUÁ GIỎI! / ĐỈNH THẬT! | `praise2` |
    | ≤ 1,5 + 0,6n giây | TUYỆT VỜI! / QUÁ ĐÃ! | `praise1` |
    | chậm hơn | KÍN SÀN! | `clear` |

21. Ngẫu nhiên: máy vẽ sẵn một đường đi kín sàn rồi mới lấy số từ đường đó, nên **sàn nào cũng có lời giải**. Đường nào hợp lệ cũng được tính, không bắt giống đường của máy.

## D. Độ khó

24. Từ 3×3 trở đi **mỗi cỡ lặp lại vài ván** với số mới; **từ 4×4 có 1–2 ô vật cản** (người dùng). Các số còn lại [Đề xuất]:

    | Cỡ (cột × hàng) | Số ván | Số cho sẵn | Vật cản | Giờ từng ván (giây) |
    |---|---|---|---|---|
    | 2×2 | 1 | 1 | 0 | 8 |
    | 3×2 | 1 | 1 | 0 | 10 |
    | 3×3 | 2–3 | 2 | 0 | 16 · 14 · 12 |
    | 3×4 | 3 | 2 · 2 · 3 | 0 | 23 · 21 · 19 |
    | 4×4 | **4** | 3 · 3 · 3 · **4** | 1 | 33 · 31 · 29 · 27 |
    | 4×5 | 4 | 4 | 1–2 | 48 · 46 · 44 · 42 |
    | 5×5 | tới khi thua | 5 | 1–2 | 58, bớt dần, thấp nhất 36 [Đề xuất] |

    **Số cho sẵn không bao giờ là số 1 hoặc số cuối cùng** (người dùng 2026-12-27): người chơi phải tự tìm chỗ bắt đầu và chỗ kết thúc.
    Người dùng 2026-12-27 (17:45): "giảm 2s mỗi màn" → mọi cỡ bớt 2 giây so với bảng trước, vẫn giữ giảm 2 giây giữa các ván cùng cỡ (Claude hiểu như vậy).

    Số ván, số cho sẵn của 3×4 / 4×4 / 4×5 và **giảm 2 giây mỗi ván** trong cùng một cỡ: người dùng 2026-12-27.

    **Mỗi sàn có đồng hồ riêng**, sang sàn mới là đầy lại, không cộng dồn (người dùng 2026-12-27; số giây [Đề xuất]). **Từ 4×5 trở đi** (người dùng 2026-12-27) khoảng một nửa số cho sẵn hiện dưới dạng **phép tính** (`9−2` = ô thứ 7).

    Đo bằng máy (120 sàn mỗi dòng, 2026-12-27, sau khi bỏ số 1 và số cuối):

    | Cỡ | Số lời giải (trung vị) | Sàn chỉ có 1 lời giải | Ô bắt đầu được |
    |---|---|---|---|
    | 3×3 | 4 | 1% | 32% |
    | 3×4 (2 số / 3 số) | 4 / 2 | 8% / 23% | 19% / 13% |
    | 4×4 (3 số / 4 số) | 2 / 2 | 27% / 31% | 13% / 11% |
    | 4×5 | 2 | 38% | 9% |
    | 5×5 | 2 | 32% | 8% |

    ⚠️ Khó tăng nhanh ở 4×4 trở đi: chỉnh số giây mỗi sàn sau khi chơi thử.
28. Cách chơi: 3 bước có hình (Chọn ô đầu · Kéo tới số · Lát kín sàn).

## E. Nhận diện game

| # | Mục | Trả lời |
|---|---|---|
| E1 | Màu chính | `#F2C230` [Đề xuất] |
| E2 | Icon | Sàn 2×2 gạch bông, nét vàng qua 1-2-3, ô số 4 đang chờ |
| E3 | Ảnh bìa | Chữ "NỐI SỐ", một nét đi qua đủ 4 loại sàn |

Nguồn: `art-src/game-21/gen.py`. Đã xuất vào `resources/catalog/game-21/`.

## G. Âm thanh

**Người dùng đã nghe và duyệt 2026-12-27.** Tự tổng hợp bằng `art-src/game-21/sfx.py`, 31 file WAV:
- `lid` (nắp bật), `roll` (số chạy), `stop` (số dừng).
- `note01`–`note15`: mỗi ô vẽ được một nốt, file thứ `round(k / (n − 1) × 14) + 1` với k = thứ tự ô tính từ 0.
- `tex_tile` / `tex_key` / `tex_ice` / `tex_chess`: tiếng mặt sàn, phát cùng nốt nhạc.
- `undo`, `wrong`, `clear`, `praise1`, `praise2`, `tick` (5 giây cuối), `lose`, `button`.
- `music`: 36,9 giây lặp liền mạch, Sol trưởng, 104 nhịp/phút, marimba + bass. Dừng khi tạm dừng, ở màn kết quả, khi tắt Nhạc nền.

## H–I. Màn hình, Core

35. Màn bắt đầu → Cách chơi (lần đầu) → Chơi → Kết quả → Chơi lại / Về bản đồ.
38. **Mốc mở khóa**: mở khi đạt **45 điểm Đấu Trường**; đạt **60 điểm** ở game này → mở Lái Xee. Người dùng muốn mốc rơi vào màn 3×4; số 60 người dùng duyệt 2026-12-27, Claude tìm ra bằng mô phỏng (20.000 ván mỗi kiểu người chơi): mô phỏng lại sau khi đổi sang giờ riêng từng sàn: người trung bình đạt ở 3×4 trong 94% số ván, người nhanh 92%, người chậm chỉ 12% (chưa tính ảnh hưởng của luật thu hồi).
40. Lưu trên máy: đã xem cách chơi, loại sàn ván trước.
41. Không cần lệnh GameHost mới.
