# Game 20 — Dò Mìn (Bomb Sweep)

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Ý tưởng người dùng 2026-12-26: game dò mìn gợi ký ức máy tính ngày xưa, đi từ bàn nhỏ tới bàn lớn.
> Dòng **[Đề xuất]** = Claude tự chọn, chờ người dùng duyệt / chỉnh sau khi chơi thử. Không có dấu là người dùng đã chốt.
> Canvas thiết kế: https://claude.ai/artifact/LuQGQrp95ecbgSN78A2RuS (hướng **B · Quán Net**, người dùng chọn).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-20` |
| Vị trí | **Thứ 11 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-20`) |
| Tên VI / EN | **Dò Mìn** (người dùng 2026-12-26) / **Bomb Sweep** (người dùng 2026-12-26) |
| Trạng thái | **Bước 1 đã code 2026-12-26**, chờ chơi thử |
| Code | `scripts/DoMin.ts` (game) · `scripts/BoardGen.ts` (sinh bàn, không dùng `cc`, chạy thử được bằng Node) · `scripts/Art.ts` (hình vẽ) |
| Lệnh thử | `?dmGod=1` (trúng bom chỉ cắm cờ, đồng hồ đứng) · `?dmBoard=N` (bắt đầu từ máy N) · `?dmShow=1` (phím có bom in dấu `*`) · `?dmTime=N` (số giây lúc đầu) · `?dmGift=1` (có sẵn 3 F5) · `?dmSkin=ivory\|sticker\|clear\|rgb` · `?dmBug=bom\|eye\|red` |

## A. Ý tưởng & thể loại

1. Bàn chơi là bàn phím cũ ở quán net, dưới vài phím có bom. Số hiện ra cho biết quanh phím đó có mấy quả bom. Mở hết phím sạch thì sang máy kế tiếp có bàn phím lớn hơn.
2. Puzzle suy luận có đồng hồ, chơi vô tận.
3. Cảm xúc: hồi tưởng, suy luận dưới áp lực; thua là do mình gõ nhầm chứ không phải xui.
4. Chỉ dùng luật dò mìn nói chung. **Không dùng tên "Minesweeper", không chép hình, âm thanh, mặt cười, số LED đỏ, bộ màu số của bản Windows.**
5. Điểm riêng: quét dây chuyền + combo, tiền giờ chạy lùi, mỗi máy một hình bàn phím, phím đặc biệt, đồ ăn quán net cộng giờ.

**Không bạo lực**: bom nổ kiểu hoạt hình (người dùng 2026-12-27), không có người, không ai bị thương. "Mìn" có **3 hình, mỗi ván bốc ngẫu nhiên một hình**, không trùng ván liền trước (người dùng 2026-12-26): **bom virus** xanh có gai, ngòi cháy · **virus một mắt** tím hồng · **bom đỏ**. Chỉ khác hình, luật như nhau. Hình gốc: `art-src/game-20/virus.py`; icon và ảnh bìa dùng bom virus xanh.

## B. Bối cảnh & hình ảnh

6. Quán net đầu xóm: tường xanh cổ vịt, bàn gỗ, màn hình CRT nhựa ngà, bàn phím cơ, ly trà đá. Càng qua nhiều máy trời càng khuya (tường và bàn tối dần, máy 7 là tối hẳn) [Đề xuất].
7. Không có nhân vật; hàng mở bằng QC là **bộ bàn phím** (xem cuối file). Chủ quán "nói chuyện" bằng chữ trên màn hình CRT.
10. Phẳng, không viền đen, vẽ bằng Graphics.
11. Màu: **màu chính `#4FC47A`** (xanh virus) [Đề xuất] · tường `#17494D` · bàn `#C98B4E` · nhựa `#E4DCC8` · màn hình `#10231C` · chữ hổ phách `#FFB347` · virus `#7BE495` · phím cờ, nút chính `#F0642D`. Số: 1 `#8FD3FF`, 2 `#FFD166`, 3 `#FF9DB5`, 4 `#C9B6FF`, 5 `#7BE495`, 6–8 `#F7F0DF`.
12. **Font** (theo canvas, SIL OFL, đủ dấu tiếng Việt): **VT323 Regular** cho mọi chữ (font chỉ có một độ đậm): tên game 92 (EN 58), điểm 31, nút 26–38, chữ thường 17,5–23, chữ in trên phím = 0,36 cỡ phím, số = 0,92 cỡ phím.

## C. Lối chơi

13. Đọc số → suy ra phím nào chắc chắn sạch → gõ → số mới hiện ra.
14. **Điều khiển**: chạm = gõ phím; **giữ 0,3 giây = cắm / gỡ cờ**; có nút đổi "Gõ phím / Cắm cờ". Trượt tay ra khỏi phím thì không tính. Phím đã cắm cờ không gõ trúng được.
15. Dọc.
16. Chơi → máy số 1. **Vùng đầu tiên được mở sẵn**, nên không có lần chạm đầu may rủi.
17. **Thua khi gõ trúng bom** **hoặc hết giờ**. Không có thắng.
18. [Đề xuất] Người mới 1–2 phút, người giỏi 8–10 phút.
19. **Điểm** [Đề xuất]: sạch máy n được `5 + 5n` điểm (10, 15, 20… tối đa 50); từ combo 4 trở đi mỗi lần mở +1.
20. **Vật phẩm** (người dùng chốt 2026-12-26): giấu dưới phím sạch có số, mở ra là nhặt.

    **Đồ ăn cộng giờ**, mỗi màn (mỗi máy) bốc ngẫu nhiên:

    | Món | Cộng giờ | Tối đa mỗi màn |
    |---|---|---|
    | Trà đá | +5 giây | 2 |
    | Xúc xích | +7 giây | 2 |
    | Nước ngọt xì tin | +10 giây | 1 |
    | Bát mì tôm | +15 giây | 1 |

    **Mỗi màn tối đa 2 món, tổng không quá 20 giây.** [Đề xuất] Màn nào cũng có ít nhất 1 món (70% có 2 món). Sửa ở `FOODS`, `FOOD_MAX`, `FOOD_SEC_MAX` trong `DoMin.ts`. Hình: `art-src/game-20/food.py`, không dùng nhãn hiệu thật.

    **Phím F5** (tính riêng, từ máy 2, khoảng 60% số máy có 1 phím [Đề xuất]; bấm lúc chưa có thì màn hình nhắc "Chưa có F5! Mở phím để nhặt."). **Đã bỏ phím ESC** (người dùng 2026-12-27):

    | Phím | Tác dụng | Tỉ lệ máy có |
    |---|---|---|
    | F5 | soi vùng 3×3: phím sạch mở ra, bom tự cắm cờ; giữ tối đa 3 | 60% |

21. **Bàn nào cũng giải được bằng suy luận** (người dùng duyệt), không phải đoán: `BoardGen.ts` cho máy tự chơi thử từng bàn bằng cách nghĩ của người (xét từng số, so hai số cạnh nhau, đếm số bom còn lại), bàn nào bí thì bỏ.
22. Không vật lý.

### Quét dây chuyền và combo (người dùng duyệt)

- Đã cắm đủ cờ quanh một số → chạm số đó để mở hết phím còn lại quanh nó. Cắm cờ sai thì có thể trúng bom.
- Vùng rộng mở lan thành sóng, phím bật lên lách cách.
- Lần mở kế tiếp trong vòng 3 giây thì combo tăng 1 (quét được từ 3 phím trở lên: tăng 2) [Đề xuất].

### Tiền giờ (người dùng duyệt; số giây [Đề xuất])

- Bắt đầu 75 giây. Sạch máy 1, 2, 3… được cộng 45, 50, 65, 75, 85, 90, 95 giây; từ máy 8 mỗi máy bớt 5 giây, thấp nhất 65. Tối đa 300 giây.
- Mở từ 10 phím một lúc: +5 giây.
- 10 giây cuối: đồng hồ đỏ, có tiếng tích.
- Lúc chuyển máy đồng hồ đứng. **Tạm dừng thì bàn phím bị che** để không ngồi nghĩ miễn phí [Đề xuất].

## D. Độ khó

23. Tăng theo số máy đã sạch: bàn rộng hơn, hình lạ hơn, bom dày hơn.
24. Bảng (sửa ở `SHAPES`, `MACHINES` trong `BoardGen.ts`; tối đa **9 cột** để phím không nhỏ quá cho ngón tay) [Đề xuất]:

    | Máy | Hình bàn phím | Số phím | Bom |
    |---|---|---|---|
    | 1 | 6×8 đầy | 48 | 6 |
    | 2 | 7×9 có lỗ giữa / cắt chéo hai góc | 53–60 | 7–8 |
    | 3 | 8×10 chữ L / bo góc | 64–72 | 10–11 |
    | 4 | 8×12 hai cụm nối nhau / hai lỗ | 88 | 15 |
    | 5 | 9×12 vòng / chữ U | 96 | 17 |
    | 6 | 9×12 đầy / hai cụm nối eo hẹp | 96–108 | 17–19 |
    | 7 | 9×13 chữ Z / bậc thang | 96–106 | 18–20 |
    | 8+ | bốc ngẫu nhiên trong các hình 9 cột, lật trái phải | 96–108 | 19% tăng dần tới 20,5% |

26. [Đề xuất] Người mới 10–30, bình thường 50–100, giỏi 250+.
27. **Giẫm trúng bom** (người dùng 2026-12-27: hiện các bom kèm nổ nhẹ tại các ô): quả vừa gõ phồng lên 0,24 giây rồi nổ to (chớp lửa, vòng sáng, khói, tia lửa, phím bên cạnh bật lên, bàn phím rung), sau đó các quả còn lại nổ nhẹ lan dần từ gần ra xa; ô nào nổ xong vẫn thấy bom trên nền cháy sém. Bom đã cắm cờ đúng thì không nổ. "Suýt nữa": thua thì hiện hết bom, cờ cắm sai có dấu ×.
28. Màn "Cách chơi" 6 dòng ở lần đầu (dòng 2 người dùng duyệt nguyên văn 2026-12-26: "Quanh số 1 chỉ còn 1 phím chưa mở? Phím đó là bom. Cứ suy luận là ra, không cần đoán mò."); dòng cuối trên CRT nhắc giữ tay để cắm cờ, rồi nhắc chạm vào số khi đủ cờ.

**Đã bỏ** (người dùng 2026-12-26): virus lây lan, cúp điện, phím kẹt.

## E. Nhận diện game

| # | Mục | Trả lời |
|---|---|---|
| E1 | Màu chính | `#4FC47A` [Đề xuất] |
| E2 | Icon | Màn hình CRT có bom virus xanh, trước mặt là phím số 2, phím cờ, phím Q |
| E3 | Ảnh bìa | Góc quán net, chữ "DÒ MÌN" trên màn hình, bàn phím, chuột, trà đá |

Nguồn: `art-src/game-20/gen.py`.

## F. Hình ảnh trong game

Mỗi hàng phím là một Graphics, chỉ vẽ lại hàng có thay đổi; chữ và số dùng chung một ảnh chữ (`CacheMode.CHAR`).

ℹ️ Nút tạm dừng Core nằm góc trên trái, cạnh màn hình CRT; game để trống chỗ đó.

## G. Âm thanh

Tự tổng hợp bằng `art-src/game-20/sfx.py`: key1–3 (phím cơ), flag, unflag, virus, shield, scan, tea (đá chạm ly), gift, clear, next, combo, tick, off (tắt màn hình), button, lose, boom (quả giẫm trúng), boomlet (các quả nổ lan). **Nhạc nền** `music.wav`: 34,3 giây lặp liền mạch, Rê thứ, 112 nhịp/phút: piano điện, bass tròn, giai điệu kiểu máy 8-bit, tiếng gõ phím làm nhịp. Dừng khi tạm dừng, khi thua, ở màn kết quả, khi tắt Nhạc nền.

## H. Màn hình & chữ

35. Màn bắt đầu → Cách chơi (lần đầu) → Chơi → Kết quả → Chơi lại / Về bản đồ.
36. Trong ván: màn hình CRT ghi số máy, đồng hồ, điểm, số bom còn lại, lời chủ quán; dưới cùng 3 nút Gõ phím, Cắm cờ, F5.
37. **Trên màn hình gọi là "bom" / "bombs", không gọi "virus"** (người dùng 2026-12-26: game là đặt bom). Chữ song ngữ: bảng `STRINGS` trong `DoMin.ts`.

## Bàn phím mở bằng QC

Lưu khóa `skins` (đã mở) và `selected` (đang chọn) trong `ctx.storage`. Chỉ khác hình. Chạm mẫu đã mở = chọn, giữ cho các ván sau; mở bằng QC xong thì chọn luôn.

| Bàn phím | Mở |
|---|---|
| **Nhựa ngà** · Old ivory | Có sẵn |
| **Dán sticker** · Stickers | Có sẵn |
| **Trong suốt** · See-through | QC có thưởng |
| **Đèn bảy màu** · Rainbow | QC có thưởng |

## I. Gắn với Core / GameHost

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **40 điểm Bóng Đổi Màu**; đạt **45 điểm** ở game này → mở Lăn Bi.
39. Gửi kèm: số lần chạm, số máy đã sạch, combo dài nhất.
40. Lưu trên máy: bàn phím đã mở, đang chọn, đã xem cách chơi.
41. Không cần lệnh GameHost mới.
