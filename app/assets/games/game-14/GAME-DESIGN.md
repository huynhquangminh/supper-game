# Game 14 — Môtô (Moto)
> **Tên chốt (người dùng 2026-12-15): Môtô · Moto Hill**. Nơi khác trong file có thể còn tên cũ.

> **Đổi tên 2026-11-29 (người dùng): Leo Núi → Môtô** (EN: Moto). Thư mục, bundle (`game-14`), tên file `LeoNui.ts` giữ nguyên.

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Thiết kế **người dùng duyệt 2026-11-28**: canvas https://claude.ai/artifact/Y8SQEPoYjU5c7imEWskNeQ
> (Màn chơi · Thanh hướng 6 tình huống · Luật/Độ khó/Font/Màu · Màn bắt đầu · 4 nền + mưa + tuyết · 5 mẫu xe).
> Dòng **[Đề xuất]** = Claude tự chọn khi người dùng chưa trả lời, chỉnh lại sau khi chơi thử.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-14` |
| Vị trí | **Thứ 20 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-14`) |
| Tên VI | **Môtô** (người dùng đổi 2026-11-29; trước là Leo Núi) |
| Tên EN | **Moto** (Claude đặt theo tên VI) |
| Trạng thái | Bước 1 đã code 2026-11-28 — chờ chơi thử |

## A. Ý tưởng

1. ⭐ Xe mô tô tự chạy trên đồi núi nhìn ngang; người chơi chỉnh **đầu xe** bằng **thanh hướng** (tia ngắm mọc từ đầu xe, quay trong hình quạt) để bốc đầu ăn điểm, bay qua đỉnh dốc và đáp xuống đúng hướng dốc.
2. ⭐ Thể loại: vật lý / phản xạ, endless.
3. Cảm xúc: tham bốc đầu thêm chút là lật; đáp lệch là ngã → cay cú chơi lại.
4. Tham khảo lối chơi game đua xe đồi; **không** lấy tên, xe, hình của game khác.

## B. Bối cảnh & hình ảnh

6. Núi rừng Việt Nam. 7. Người lái đội mũ bảo hiểm, áo khoác (nhân vật gốc), màu mũ/áo theo xe.
8. **4 nền, bốc ngẫu nhiên mỗi ván** (người dùng yêu cầu 2026-11-28):

| Nền | Lớp xa | Lớp gần | Đất / cỏ |
|---|---|---|---|
| Đèo đá | dãy núi răng cưa `#8FB0BE` | núi đá tai mèo `#5C7F8E` | `#B5793D` / `#6CBF4A` |
| Ruộng bậc thang | đồi `#A9C98A` | bậc lúa chín vàng + nhà sàn | `#A8563A` / `#C9C443` |
| Đồi chè | đồi `#9FD08A` | đồi chè có hàng chè + sương | `#9C6B3E` / `#7DBE5A` |
| Rừng thông | thông xa `#4F6E73` | thông gần `#2F4B3E` + sương, hoàng hôn | `#6B4E3A` / `#4E7A4A` |

   **Thời tiết** bốc ngẫu nhiên: nắng 50 %, mưa 25 %, tuyết 25 %. Mưa có ở cả 4 nền (trời xám, mưa xiên, vũng nước); **tuyết chỉ ở Đèo đá và Rừng thông** (mặt đường trắng, tuyết trên đỉnh núi/ngọn thông, bông tuyết). Bước 1: thời tiết **chỉ để nhìn**, không đổi độ bám [Đề xuất].
10. ⭐ Phẳng, viền đen đậm, vẽ bằng Graphics.
11. ⭐ Màu chính `#3FA34D` (cỏ đồi). Thân xe cam `#F28C28`, mũ / vùng nguy hiểm `#E5484D`, áo `#2F6FB5`, đầu tia `#FFC23D`, viền `#1E2622`, giấy `#FFF8E7`.
12. **Font** (có dấu tiếng Việt, SIL OFL, bản cắt Latin + Việt trong `fonts/`): **Barlow Condensed ExtraBold Italic 800** (tên game, số điểm, chữ khen, nút Chơi/Chơi lại) + **Barlow 700 / 600 / 500** (nút phụ, dòng m · km/h, chữ thường). Chữ nghiêng: thêm dấu cách hai đầu chuỗi.

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (xe chưa chạy, chưa có tiếng máy). Code: `showWait` / `endWait`.

13. ⭐ Vòng chơi: xe tự chạy → gặp đỉnh dốc thì bay → chỉnh tia vào vùng xanh → đáp → bốc đầu khi đường bằng.
14. ⭐ **Điều khiển**: chạm giữ **bất kỳ đâu**, kéo lên/xuống để xoay tia (0,45°/đơn vị kéo, tối đa ±60°). Đầu xe xoay theo tia (lò xo + giảm chấn, **cố ý vượt quá** nên giật mạnh dễ lật). **Thả tay: tia tự về hướng thẳng** (người dùng 2026-11-28) — trên đường = song song mặt đường, đang bay = nằm ngang. Máy tính: ↑/W, ↓/S.
15. ⭐ Dọc. Nút tạm dừng của Core đè góc trên trái (khung full màn hình); điểm ở giữa phía trên.
16. ⭐ Bắt đầu: màn bắt đầu → (lần đầu) Cách chơi → chạm để chạy. Xe đứng yên rồi tăng tốc.
17. ⭐ **Thua** (1 mạng): bốc đầu quá **55°** so với đường / 60° so với mặt ngang (lật ngửa) · chúi quá **50°** / 65° (lộn đầu) · đáp lệch dốc quá **30°** · vấp chướng ngại · rơi hố.
    > Canvas ghi 40°; mô phỏng cho thấy để tay không vẫn đi được ~2.500 m, nên hạ còn **30°** — **người dùng đồng ý 2026-11-28**. Với 30°: để tay không ngã ở ~850–1.600 m; điều khiển tốt đi được rất xa.
18. ⭐ Người mới ~60–90 s, người giỏi vài phút.
19. ⭐ **Điểm**: 1 điểm mỗi 10 m · **Đáp đẹp** (lệch ≤ 10°, bay ≥ 0,35 s) **+2** · **bốc đầu** (> 12°) **+1 mỗi giây** · **vượt chướng ngại +1** · **lộn vòng +5 mỗi vòng**. Đáp lệch 10–30°: "Xóc!", mất 20 % tốc độ.
20. **Bổ sung 2026-11-28 (người dùng: "làm luôn")** — canvas artboard "Bổ sung":
    - **Chướng ngại thấp** từ 300 m (bậc 2), chỉ trên đoạn gần bằng, không ngay sau gò bay: bánh trước tới nơi mà **chưa bốc đầu → vấp, thua** ("Vấp rồi!"); bánh sau lăn qua → "Vượt! +1". Hình theo nền: đá (Đèo đá), bó rơm (Ruộng), giỏ chè (Đồi chè), khúc gỗ (Rừng thông). Tỉ lệ mỗi đoạn: 25 / 30 / 35 / 40 % theo bậc 2–5. Đáp xuống ngay trên/qua chướng ngại thì không tính lỗi.
    - **Hố trống** từ 2.500 m (bậc 5): 45 % gò bay có hố ngay sau đỉnh, rộng 60–150 đv và **tối đa 60 % cú bay ở 80 % tốc độ** (luôn qua được nếu không bị chậm); biển tam giác vàng "!" cách 130 đv trước hố; rơi xuống → "Rơi hố!", thua. Mô phỏng: người chơi tốt chưa lần nào rơi hố.
    - **Lộn vòng 360°**: chỉ khi đang bay; kéo tia quá mép quạt thì tia quay nhanh hơn (1,5°/đv, phím 420°/s) và hiện vòng vàng quanh xe; đầu xe đuổi theo tia (tối đa 2 vòng). Đủ 1 vòng (còn thiếu ≤ 40°) và đáp an toàn → "Lộn vòng! +5" mỗi vòng. Thả tay khi đang bay: tia về vòng tròn gần nhất (quá nửa vòng thì quay nốt).
    - Trên mặt đất tia vẫn giới hạn ±60° (bốc đầu quá đà vẫn lật).
21. Địa hình sinh ngẫu nhiên (điểm điều khiển + spline Hermite), có "gò bay" (dốc lên ngắn rồi đổ dài) từ bậc 2.
22. Vật lý tự viết (không dùng physics engine): xe 2 bánh, xoay quanh bánh sau (bốc đầu) / bánh trước (chúi), trọng lực tính theo góc so với mặt đường; rời đất khi đường đổ nhanh hơn trọng lực kéo xuống; trên không: vùng xanh = dốc chỗ sắp đáp (dự đoán quỹ đạo) + chấm quỹ đạo.

## D. Độ khó (theo quãng đường)

**Bản 2 (người dùng 2026-11-29: "game khá dễ, không chạm gì xe vẫn chạy được")**: dốc làm xe chòng chành. Lên dốc xe tự ngóc đầu (ga + trọng tâm dồn ra sau), xuống dốc xe chúi; để tay không thì dốc gắt sẽ lật ngửa / lộn đầu → phải kéo tia ngược dốc (lên dốc kéo xuống, xuống dốc kéo lên). Vật lý: trọng lực theo góc thật + lực dốc `slopePitch` 55 × sin(góc đường); lò xo người lái `K` 30 (yếu hơn lực dốc ở dốc gắt), `tMax` 40. Lật khi bốc đầu > **55°** so với đường **hoặc** > **60°** so với mặt nằm ngang; lộn đầu khi chúi > **50°** so với đường **hoặc** > **65°** so với mặt nằm ngang (người dùng chỉnh 2026-11-29, trước là 70/80 và 50/75, vì để tay không vẫn được 74 điểm). Vùng đỏ trong quạt bắt đầu từ 45°.
Mô phỏng (giới hạn mới): để tay không lật trong 5–10 giây đầu (50–110 m); điều khiển tốt đi được 900–1.500 m.

| Bậc | Từ | Dốc tối đa | Gò bay | Tốc độ (đv/s → km/h) |
|---|---|---|---|---|
| 1 | 0 m | 28° | không | 230 → 41 |
| 2 | 300 m | 30° | 25 % | 265 → 48 |
| 3 | 800 m | 32° | 40 % | 300 → 54 |
| 4 | 1.500 m | 34° | 50 % | 335 → 60 |
| 5 | 2.500 m | 36° | 60 % | 370 → 67, +10 mỗi 250 m, tối đa 470 (85 km/h) |

(Bản 1: dốc 16/25/34/40/45°, trọng lực tính theo góc so với đường nên dốc không làm lật.)

Lên bậc: chữ vàng (bậc 2: "Có chướng ngại: bốc đầu để vượt!", bậc 5: "Có hố trống: phải bay qua!", còn lại "Dốc gắt hơn!") + tiếng arpeggio. Chướng ngại từ bậc 2, hố từ bậc 5. 20 đơn vị = 1 m. Hằng số vật lý trong `T` đầu file `LeoNui.ts`.

## E. Nhận diện

Icon `resources/catalog/game-14/icon.png` (đĩa trời, đỉnh dốc, xe Cào Cào bay + hình quạt), ảnh bìa `cover.png` (nền Đèo đá, xe bay, chữ LEO NÚI). Nguồn: `art-src/game-14/gen.py`.

## F. Hình ảnh trong game

**5 mẫu xe, bốc ngẫu nhiên mỗi ván** (chỉ khác hình, cách chạy giống nhau): Cào Cào (cam), Phượt Thủ (xanh rêu, kính chắn gió, thùng nhôm), Cổ Điển (đỏ đô + kem, đèn tròn), Xe Thồ (xanh dương, bao hàng + giỏ), Xe Điện (trắng, viền xanh ngọc, mâm đặc). Vẽ chung chung, không giống dáng xe của hãng nào. Bánh xe là node riêng, quay theo quãng đường.

**Khói bô** (người dùng 2026-11-29): hạt khói xám bay ra từ ống bô (đã vẽ thêm ống bô cho 4 xe xăng), dày hơn khi đang tăng tốc, leo dốc, bốc đầu; nhạt dần, to dần rồi tan; màu theo thời tiết; **Xe Điện không có khói**.

## G. Âm thanh (tự tổng hợp, `art-src/game-14/sfx.py`, `music.py`)

`engine` (vòng lặp 1 s, phát nhỏ khi chạy) · `start` (rồ máy) · `jump` · `land` · `perfect` · `rough` · `wheelie` (+1) · `crash` · `tier` · `button` · `bump` (vượt chướng ngại) · `flip` (lộn vòng) · `fall` (rơi hố).
**Nhạc nền** `music.wav`: vòng lặp liền mạch 17 s, 112 BPM, thang ngũ cung, trống nhẹ + bass + giai điệu gảy (22,05 kHz). Phát ở màn bắt đầu và trong ván, dừng khi tạm dừng, theo công tắc **Nhạc nền** của Core; tiếng máy/hiệu ứng theo công tắc **Hiệu ứng**.

## H. Màn hình & chữ

Bắt đầu (LEO / NÚI, PEAK RIDER, Kỷ lục, Chơi, Cách chơi) → Cách chơi (lần đầu) → Chơi (điểm, "1.180 m · 62 km/h", thẻ gợi ý 8 s ở 3 ván đầu) → Kết quả (bố cục chung của Core + dòng quãng đường). Bảng chữ VI/EN: `STRINGS` trong `LeoNui.ts`.

## I. Gắn với Core

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **40 điểm Bóng Màu**; game cuối phố, không có game kế.
39. Gửi kèm: thời gian chơi, số lần chạm, `meters`, `perfects`, `jumps`, `flips`, `cleared`, `startMeters`. Điểm hợp lý ≲ 0,5 + 2 × số lần bay mỗi giây.
40. Lưu: `tutorialSeen`, `rounds`.
- **Chế độ nhà phát triển** (`ctx.info.devMode`) và `?lnGod=1`: ngã thì xe dựng lại chạy tiếp.

## Lệnh thử (Preview)

`?play=20` · `?lnStart=M` (bắt đầu ở M mét) · `?lnBike=cao|phuot|codien|tho|dien` · `?lnBg=deo|lua|che|thong` · `?lnWeather=sun|rain|snow` · `?lnGod=1` · `?lnSpeed=x` · `?lnK=` · `?lnD=`.

## J. Để sau

Vật cản động (trâu bò qua đường...), thời tiết ảnh hưởng độ bám, nhiều bản nhạc theo nền.

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `selected` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng.
