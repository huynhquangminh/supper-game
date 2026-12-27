# GAME-DESIGN — game-05 · Xe Đôi (tên chính thức 2026-12-04, trước là "2Car")
> **Tên chốt (người dùng 2026-12-15): Xe Đôi · Dual Drive**. Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-22 (ý tưởng + lớp chính: đường, 2 xe, chướng ngại vật). Bản 2: 2026-11-22 (thêm ổ gà). Bản 3: 2026-11-22 (taxi, xe khách, xe máy, đoạn xe ngược chiều). Bản 4: 2026-11-22 (vạch qua đường). Bản 5: 2026-11-22 (thiết kế tổng thể: màn bắt đầu, lúc đâm xe, kết quả, kết quả chơi thử, icon, ảnh bìa).
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất, chờ duyệt · `?` = chưa trả lời.
> Thiết kế hình: canvas "2Car — Lớp chính: đường, 2 xe, chướng ngại vật" (https://claude.ai/artifact/Eq51ZCryc1kythRyez3aPK) — 1 · Màn chơi, 2 · Cách chơi, 3 · Bộ đối tượng, 4 · Đoạn đường 1 chiều, 5 · Màn bắt đầu, 6 · Lúc đâm xe, 7 · Kết quả, 8 · Kết quả chơi thử, 9 · Icon, 10 · Ảnh bìa, 11 · Ảnh bìa khi cắt.
> ⚠️ Ảnh người dùng đưa (đường xanh, 2 xe, vật tròn/vuông) chỉ để tham khảo lối chơi. **Không dùng tên, hình, âm thanh của game khác** (đã có game nổi tiếng tên "2 Cars"; tên "2Car" quá gần → chỉ dùng làm tên tạm, nên đổi trước khi ra store).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| ⭐ Mã game | `game-05` |
| ⭐ Vị trí trên bản đồ | **Thứ 8 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-05`) |
| ⭐ Tên game — Tiếng Việt | **Xe Đôi** (người dùng chốt 2026-12-04, thay tên tạm 2Car) **[ND]** · ~~2Car (tạm)~~ · gợi ý tên riêng: "Song Xa", "Hai Làn Đêm" **[Đề xuất]** |
| ⭐ Tên game — English | **Xe Đôi** (giữ tiếng Việt như Lái Xee, đổi được sau) · ~~2Car (tạm)~~ · gợi ý: "Twin Lanes", "Split Drive" **[Đề xuất]** |
| Trạng thái | **Bước 1 đã code 2026-11-22** (`scripts/TwoCar.ts`, bundle `game-05`): đủ lối chơi cấp độ 1 + 2, mọi vật cản, xi nhan, đoạn xe ngược chiều, vạch qua đường, ngôi sao, màn bắt đầu / cách chơi / đâm xe / kết quả, âm thanh (`art-src/game-05/sfx.py`). Chờ người dùng chơi thử trên Preview |

## A. Ý tưởng & thể loại

1. ⭐ **Ý tưởng một câu** → Điều khiển cùng lúc 2 xe trên 2 nửa con đường: chạm nửa nào thì xe nửa đó đổi làn, né xe khác và vật cản càng lâu càng tốt. **[ND]**
2. ⭐ **Thể loại** → Phản xạ, chia sự chú ý (2 việc cùng lúc), endless. **[ND]**
3. **Cảm xúc** → "Não chia đôi": dễ hiểu ngay, nhưng thua vì mắt chỉ nhìn một bên → cay cú chơi lại.
4. **Game tham khảo** → Lối chơi kiểu "2 xe, 2 nửa màn hình". Khác: vật cản là xe thật và vật thể trên đường (không phải hình tròn/vuông), có **xe xi nhan chuyển làn**, không có luật "bắt buộc nhặt". **[Đề xuất]**
5. **Điểm đặc biệt** → Game duy nhất trong MixMapG điều khiển 2 nhân vật cùng lúc, dùng 2 tay (đa chạm).

## B. Bối cảnh & phong cách hình ảnh

6. **Bối cảnh** → Đường cao tốc trong thành phố ban đêm, nhìn từ trên xuống. **[Đề xuất]**
7. **Nhân vật** → 2 xe con của người chơi: **xe trái cam san hô `#FF6B3D`**, **xe phải xanh ngọc lam `#2BC4E8`** (khác màu để mắt tách 2 nửa). **[Đề xuất]**
8. **Nhiều bối cảnh** → **[Đề xuất]**, làm sau MVP:
   | Bối cảnh | Xuất hiện khi | Khác gì |
   |---|---|---|
   | Phố đêm | 0–49 | đường xanh than, đèn đường |
   | Mưa đêm | 50–149 | hạt mưa, mặt đường bóng, vệt đèn |
   | Bình minh | 150+ | đường xanh tím nhạt dần, trời hồng cam ở mép |
9. **Cốt truyện** → Không cần.
10. ⭐ **Phong cách** → Phẳng, viền đen đậm `#0E1220`, bóng đổ lệch xuống dưới, nhìn từ trên xuống. **[Đề xuất]**
11. ⭐ **Bảng màu** → Đường `#1D2640`, dải phân cách vàng `#FFC845`, vạch làn `#8FA3C7`, xe trái `#FF6B3D`, xe phải `#2BC4E8`, vật cản: tím `#8B7CF6`, xám `#9AA4B8`, cam nón `#FF8A1F`, đỏ rào `#E8384F`. **Màu chính: `#2BC4E8`** (đổi màu `#B197FC` tạm trong danh mục). **[Đề xuất]**
12. **Phông chữ** → **Chakra Petch** (Google Fonts, SIL OFL, có tiếng Việt), theo canvas:
    - **Bold Italic 700**: chữ "2Car" (104 ở màn bắt đầu, 132 trên ảnh bìa; viền đen 7–9 px, bóng đổ xuống 7–9 px; "2" màu xe trái, "Car" màu xe phải), chữ "Đâm xe!" (48), số điểm ở màn kết quả (88).
    - **Bold 700**: số điểm trong ván (56, bóng đổ 4 px), tiêu đề "Cách chơi" (32), nút (Chơi 24, Chơi lại 20, Về bản đồ / Cách chơi 18, Xem QC 16), "Kỷ lục mới!" (15), nhãn "HẾT VÁN" (18, giãn chữ).
    - **SemiBold 600**: dòng phụ, nhãn dòng kết quả (13–15).
    - **Medium 500**: chữ giải thích (13–15). Bản sao đã đặt ở `games/game-05/fonts/` (Medium, SemiBold, Bold, BoldItalic + `OFL-ChakraPetch.txt`), đã kiểm tra đủ dấu tiếng Việt. **[Đề xuất — theo canvas]**

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (cú chạm bắt đầu không đổi làn). Code: `showWait` / `endWait`.

13. ⭐ **Vòng chơi** → Đường cuộn xuống liên tục (xe như chạy lên). Vật cản xuất hiện ở mép trên, trôi xuống. Chạm để xe đổi làn tránh. **[ND]**
14. ⭐ **Điều khiển** → **[ND]** Màn hình chia đôi theo chiều dọc:
    - Chạm **nửa trái** → xe trái đổi sang làn kia (2 làn trái, bật qua lại).
    - Chạm **nửa phải** → xe phải đổi làn (2 làn phải).
    - Chạm 2 nửa cùng lúc được (đa chạm). **[Đề xuất]** Đổi làn ~0,12 s, xe nghiêng 12° rồi thẳng lại; chạm khi đang đổi làn thì quay lại làn cũ ngay. **[Đề xuất]**
15. ⭐ **Hướng màn hình** → Dọc. **[ND]**
16. ⭐ **Bắt đầu ván** → Màn "Cách chơi" lần đầu; chạm để bắt đầu, 1,5 giây đầu không có vật cản. **[Đề xuất]**
17. ⭐ **Kết thúc ván** → Xe nào đâm vào vật cản → **hết ván ngay** (**1 mạng**, chốt **[ND 2026-11-22]**). Hai xe không bao giờ đâm nhau (mỗi xe ở nửa riêng, có dải phân cách).
18. ⭐ **Thời lượng** → Người mới 15–40 s, người giỏi 2–3 phút. **[Đề xuất]**
19. ⭐ **Tính điểm** → **[Đề xuất]**
    | Hành động | Điểm |
    |---|---|
    | Mỗi vật cản trôi qua đáy xe (ở cả 2 nửa) | +1 |
    | Ngôi sao (không bắt buộc nhặt) | **ngẫu nhiên +1 đến +4** (**[ND 2026-12-05]**, trước là +3) |
    | Chạm ổ gà | **−10** **[ND 2026-11-22]** |
    | Chạm nón giao thông | **−5** **[ND 2026-11-22]** |
    Chốt cách tính: **+1 mỗi vật cản vượt qua, ngôi sao +1..+4 ngẫu nhiên (2026-12-05), chạm ổ gà −10, chạm nón −5** **[ND 2026-11-22]**. Ổ gà và nón **không làm hết ván**; đâm xe (mọi loại) hoặc rào chắn mới hết ván.
    Chi tiết ổ gà / nón **[Đề xuất]**: điểm không xuống dưới 0; vật đã chạm thì không được +1 khi trôi qua, né được thì vẫn +1; mỗi vật chỉ trừ 1 lần; xe rung nhẹ + chữ "−10"/"−5" đỏ bay lên; nón bị hất văng sang bên. Độ khó và cấp độ 2 tính theo **điểm cao nhất đã đạt trong ván** (bị trừ điểm không làm đường chậm lại, đã lên cấp độ 2 thì không quay về cấp độ 1).
20. **Vật phẩm** → **Ngôi sao +1 đến +4 điểm, ngẫu nhiên lúc nhặt** (**[ND 2026-12-05]**; trước +3). Tần suất, chỗ đặt: xem mục D.
21. **Ngẫu nhiên & công bằng** → Vật cản ra ngẫu nhiên theo từng nửa. Luật **[Đề xuất]**:
    - Mỗi nửa, mỗi "hàng" chỉ chặn **1 trong 2 làn** (luôn còn đường).
    - Hai vật cản liên tiếp ở làn khác nhau cùng một nửa phải cách nhau đủ xa để đổi làn kịp (≥ thời gian đổi làn + 0,25 s ở tốc độ hiện tại).
    - Hai nửa lệch nhịp nhau một chút để không phải chạm 2 tay đúng cùng lúc quá thường xuyên (sau 60 điểm thì cho phép).
22. **Vật lý** → Không dùng engine; va chạm hộp chữ nhật, hộp va chạm nhỏ hơn hình ~4 px mỗi bên.

## Lớp chính (layer) — **[ND yêu cầu, Claude thiết kế]**

Từ dưới lên:
1. **Đường** — 4 làn (mỗi làn = 1/4 chiều rộng), 2 làn trái + 2 làn phải, vạch đứt giữa 2 làn mỗi bên, **dải phân cách vàng đôi** ở giữa chia 2 nửa, mép trắng hai bên. Ô nền lặp theo chiều dọc, cuộn theo tốc độ.
   - **Vạch qua đường cho người đi bộ** **[ND 2026-11-22]**: vạch kẻ sọc trắng ngang hết 4 làn (dải phân cách vàng ngắt ở đoạn này), có vạch dừng trắng ở 2 bên, để đường nhìn chân thật. **Chỉ trang trí**, xe chạy qua bình thường, không tính va chạm. Xuất hiện ngẫu nhiên mỗi ~8–12 s, không trùng chỗ biển 1 chiều. **[Đề xuất]**
   - Người đi bộ băng qua làm vật cản: **để sau** **[ND 2026-11-22]**.
2. **Vật cản** (mỗi cái chiếm 1 làn; ổ gà nằm sát mặt đường nên vẽ ngay trên lớp đường, dưới các vật cản khác):
   | Vật cản | Kích thước | Hành vi | Xuất hiện từ |
   |---|---|---|---|
   | Nón giao thông | nhỏ (~0,45 làn) | đứng yên; chạm vào **−5 điểm, không hết ván** **[ND 2026-11-22]** | 0 điểm |
   | Rào chắn công trình | gần trọn làn | đứng yên | 0 |
   | **Ổ gà** **[ND 2026-11-22]** | nhỏ ~0,55 làn / lớn ~0,8 làn | đứng yên; chạm vào **−10 điểm, không hết ván** **[ND 2026-11-22]** | nhỏ từ 0, lớn từ 20 |
   | Xe con chạy chậm (tím / xám) | bằng xe người chơi | cùng chiều, chậm hơn → trôi xuống chậm hơn vật đứng yên | 20 |
   | Xe tải nhỏ | dài 1,5 xe | như xe con | 35 |
   | **Taxi** **[ND]** | bằng xe con, vàng, hộp đèn trên nóc | cùng chiều; hay xi nhan đổi làn hơn xe thường | 20 |
   | **Xe khách** **[ND]** | dài ~1,8 xe con | cùng chiều, chậm, chặn 1 làn rất lâu | 50 |
   | **Xe máy** **[ND]** | nhỏ (~0,3 làn), chạy giữa làn | cùng chiều, nhanh hơn xe con một chút; va vào vẫn hết ván | 10 |
   | Xe xi nhan | bằng xe con | nháy xi nhan ~0,8 s rồi **chuyển sang làn bên cạnh** (trong cùng nửa) | 35 (theo bảng mục D) |
   Mọi vật cản dùng màu trung tính / riêng, **không tô theo màu xe người chơi**. **[Đề xuất]**
3. **2 xe người chơi** — đứng cố định ở ~18% từ đáy màn hình, chỉ di chuyển ngang; vệt sáng nhỏ phía sau.
4. **Giao diện trong ván** — điểm to giữa trên (dưới vùng tai thỏ), "Kỷ lục" nhỏ bên dưới.
5. **Đoạn xe ngược chiều** **[ND 2026-11-22]** (canvas "4 · Đoạn xe ngược chiều"):
   - Gặp **biển tam giác "Đường hai chiều"** (viền đỏ, nền vàng, 2 mũi tên ngược nhau — chốt **[ND 2026-11-22]**, thay biển xanh "Đường 1 chiều") thì đi vào **đoạn xe ngược chiều**; trong đoạn này vật cản là **xe đi ngược lại** (xe con, taxi, xe máy quay đầu xuống, đèn pha sáng), lao tới **nhanh hơn** vật đứng yên (~1,5× tốc độ đường). **[ND]**
   - Áp dụng **theo từng nửa**: biển hiện ở mép nửa nào thì nửa đó vào đoạn xe ngược chiều, nửa kia vẫn bình thường. **[Đề xuất]**
   - Báo trước: biển + chữ "Xe ngược chiều!" xuất hiện ~1,5 s trước; đoạn đường có mặt đường ửng đỏ nhẹ và mũi tên trắng sơn trên đường chỉ xuống; vạch trắng ngang đánh dấu chỗ bắt đầu/kết thúc. **[Đề xuất]**
   - Mỗi đoạn dài ~6 s (khoảng 6–8 xe ngược), xuất hiện từ **50 điểm**, cách nhau ít nhất 20 s; không bao giờ cả 2 nửa cùng lúc (theo bảng mục D, đã duyệt). Trong đoạn không có xe xi nhan; luật "luôn còn 1 làn trống" vẫn giữ, khoảng cách tính theo tốc độ xe ngược. **[Đề xuất]**
6. **Nút tạm dừng của Core** — đè lên khung game ở góc trên trái (nằm trên làn trái ngoài cùng). Điểm đặt giữa nên không bị che. **[Đề xuất]**

## D. Độ khó

23. ⭐ **Tăng theo** → Điểm: tốc độ cuộn, khoảng cách vật cản, loại vật cản mới. **[ND 2026-11-22]**
24. ⭐ **Bảng độ khó** — **người dùng duyệt 2026-11-22 để chơi thử; sau lần chơi đầu người dùng thấy khó quá → mọi mốc tốc độ +0,5 s (chậm hơn), kể cả trần 1,4 → 1,9 s** ("tốc độ" = giây một vật trôi hết màn hình):
    | Điểm | Tốc độ | Khoảng cách giữa 2 vật (cùng nửa) | Thêm gì |
    |---|---|---|---|
    | 0–9 | 3,1 s | 0,9–1,2 s | nón, rào chắn, ổ gà nhỏ |
    | 10–19 | 2,9 s | 0,85–1,1 s | + xe máy |
    | 20–34 | 2,7 s | 0,8–1,05 s | + xe con, taxi, ổ gà lớn |
    | 35–49 | 2,5 s | 0,75–1,0 s | + xe tải; xe xi nhan bắt đầu (taxi 20%, xe con 10%) |
    | 50–79 | 2,35 s | 0,7–0,95 s | + xe khách; bắt đầu có đoạn xe ngược chiều |
    | 80–119 | 2,2 s | 0,65–0,9 s | xi nhan: taxi 30%, xe con 20% |
    | 120+ | nhanh thêm 0,05 s mỗi 20 điểm, tối đa 1,9 s | 0,6–0,85 s | — |
    Luôn áp dụng: mỗi nửa chỉ chặn 1 làn cùng lúc; lên bậc hiện "Nhanh hơn!"; đoạn xe ngược chiều báo trước ~1,5 s, dài ~6 s, cách nhau ≥ 20 s, không cả 2 nửa cùng lúc.
    **Ngôi sao +3**: khoảng **15 vật cản có 1 sao** (ngẫu nhiên 12–18), chỉ đặt ở làn trống, thường phải đổi làn mới lấy được **[ND 2026-11-22]**.
    Lệnh thử trên Preview: `?ccSpeed=` (giây/màn hình, ghi đè tốc độ), `?ccStart=` (bắt đầu ở điểm này).
24b. ⭐ **Cấp độ 2 — từ 150 điểm** **[ND 2026-11-22]** (canvas "12 · Lên cấp độ 2", "13 · Cấp độ 2"):
    - **Xe trái quay đầu, chạy ngược chiều xe phải** **[ND]**: xe trái lên sát mép trên (dưới nút tạm dừng, ~96 px từ trên), đầu hướng xuống; nửa trái cuộn ngược lại: vật cản nửa trái xuất hiện ở **mép dưới**, trôi **lên**, đầu xe vật cản cũng quay xuống (cùng chiều xe trái). Nửa phải giữ nguyên như cấp độ 1.
    - Điều khiển không đổi: chạm nửa trái = xe trái đổi làn.
    - **Độ khó chạy lại bảng cấp độ 1 từ đầu** **[ND]**: tới 150 thì tốc độ về 3,1 s; vật cản mới xuất hiện lại ở 160, 170, 185, 200…; tới 270+ thì nhanh dần tới 1,9 s. Điểm vẫn cộng tiếp (không về 0).
    - Chuyển cấp **[Đề xuất]**: khi đạt 150, ngừng sinh vật cản ở cả 2 nửa ~2 s cho đường trống; chữ "Lên trình!" + "Xe trái quay đầu!"; xe trái chạy thẳng lên mép trên và quay đầu ~1 s (không va chạm trong lúc này); xong thì nửa trái cuộn ngược và sinh vật cản lại. Dưới điểm hiện nhãn nhỏ **"LÊN TRÌNH" / "LEVEL UP"** (thay cho "CẤP ĐỘ 2", **[ND 2026-11-22]**).
    - Vượt qua ở nửa trái = vật cản trôi qua **đỉnh** xe trái (+1). Đoạn xe ngược chiều ở nửa trái (cấp độ 2): xe ngược đi từ dưới lên, đầu quay lên. **[Đề xuất]**
    - Lệnh thử: `?ccStart=150` vào thẳng cấp độ 2. Sau cấp độ 2 có cấp độ 3 không: ?
25. **Đường cong** → Tăng theo bậc, có trần. 
26. **Mục tiêu** → Người mới đạt mốc khó sau ~15–25 ván. ?
27. **"Suýt nữa"** → Hộp va chạm nhỏ hơn hình; xe xi nhan báo trước đủ lâu; khi đâm: dừng hình 0,4 s, xe nháy đỏ để thấy rõ mình đâm vào đâu.
28. **Hướng dẫn** → 1 màn (canvas artboard "2 · Cách chơi"): 2 nửa màn hình tô màu 2 xe, 2 vòng chạm, xe mờ → xe đổi làn; thẻ luật ngắn; "Chạm để bắt đầu". Mở lại bằng nút "Cách chơi".

## E. Nhận diện (Core)

| # | Hình ảnh | Trạng thái |
|---|---|---|
| E1 | Màu chính `#2BC4E8` | **[Đề xuất]** |
| E2 | Icon 256 trong suốt: huy hiệu tròn viền trắng + đen, bên trong là đường đêm nhìn từ trên, vạch qua đường phía trên, dải vàng chia đôi, xe cam bên trái và xe xanh nghiêng bên phải | **người dùng duyệt 2026-11-22**, đã xuất `resources/catalog/game-05/icon.png` (nguồn `art-src/game-05/gen.py`) |
| E3 | Ảnh bìa 900×600: đường 4 làn giữa 2 dãy mái nhà + vỉa hè đèn đường, chữ "2Car" lớn, 2 xe ở dưới, taxi / xe khách / xe máy / nón / ổ gà phía trên, vạch qua đường dưới xe. Nội dung chính trong vùng giữa, cắt vuông (S5) và 2:1 (M4) vẫn đủ (canvas 11) | **người dùng duyệt 2026-11-22**, đã xuất `resources/catalog/game-05/cover.png` 1350×900 |
| E4 | Trang trí vùng bản đồ: nón giao thông, đèn đường nhỏ | chưa |
29. Icon, ảnh bìa → giữ phong cách phẳng viền đậm của game.

## F. Hình ảnh trong game

| # | Nhóm | Hình ảnh | Trạng thái |
|---|---|---|---|
| F1 | Xe người chơi | thẳng, nghiêng khi đổi làn, nháy đỏ khi đâm | nháp trên canvas |
| F2 | Vật cản | nón, rào chắn, ổ gà (2 cỡ), xe con tím/xám, taxi, xe khách, xe máy, xe tải, xe xi nhan, xe đi ngược (đầu quay xuống + đèn pha), biển "Đường hai chiều" | nháp trên canvas |
| F3 | Vật phẩm | ngôi sao (tùy chọn) | nháp |
| F4 | Đường | ô lặp 4 làn, vạch qua đường | nháp |
| F5 | Hiệu ứng | vệt sáng sau xe, chữ "+1", chớp khi đâm, mưa (bối cảnh 2) | chưa |
30. **Ai làm ảnh** → Claude vẽ bằng code (Graphics) hoặc PNG sinh từ `art-src/game-05/gen.py`.
31. **Hình động** → tween (đổi làn, nghiêng, nháy xi nhan).

## G. Âm thanh

33. **Hiệu ứng** → "vút" khi đổi làn (trái/phải hơi khác cao độ), ting khi +1 (có thể tắt nếu ồn), ngôi sao, đâm xe, kỷ lục mới, bấm nút. Tự tổng hợp bằng `sfx.py`. **[Đề xuất]** **Tiếng động cơ** (ND 2026-11-24): vòng lặp 2 giây `engine` (máy nổ trầm + tiếng lốp/đường), phát liên tục khi xe đang chạy, im khi ở màn bắt đầu / cách chơi / đâm xe / kết quả / tạm dừng hoặc tắt Hiệu ứng; âm lượng `ENGINE_VOL = 0.35`.
32. **Nhạc nền** → ? · 34. **Rung** → khi đâm (nếu có lệnh rung). ?

## H. Màn hình & chữ

35. ⭐ Bắt đầu → Cách chơi (lần đầu / nút) → Chơi → Lúc đâm xe (~0,4 s) → Kết quả → Chơi lại / Về bản đồ. Ván chơi thử: Kết quả chơi thử.
36. | Màn | Thành phần (canvas) |
    |---|---|
    | Bắt đầu (5) | nền đường mờ tối, chữ "2Car", dòng "HAI XE · HAI NỬA MÀN HÌNH", 2 xe lớn, ô Kỷ lục, nút **Chơi** (tam giác) + **Cách chơi** (dấu hỏi) |
    | Trong ván (1, 4) | điểm giữa trên; nút tạm dừng Core đè góc trái |
    | Lúc đâm xe (6) | hình dừng, tia va chạm vàng, xe bị đâm đổi đỏ + nghiêng, viền màn hình đỏ, chữ "Đâm xe!" |
    | Kết quả (7) | thẻ sáng giữa màn: HẾT VÁN, điểm, "Kỷ lục mới!", kỷ lục, thanh tiến độ mở Game 6, hạng tạm thời; nút **Chơi lại** (mũi tên vòng) + **Về bản đồ** (bản đồ gấp). Core ẩn nút tạm dừng |
    | Kết quả chơi thử (8) | điểm + dòng "không tính hạng, không tính mở khóa"; nút **Xem QC chơi thử thêm 1 ván** (màn hình + nút play) + **Về bản đồ**; nhãn "Chơi thử" của Core góc phải |
37. ⭐ **Bảng chữ** (bổ sung khi code):
    | Khóa | Tiếng Việt | English |
    |---|---|---|
    | `start.play` | Chơi | Play |
    | `howto.title` | Cách chơi | How to play |
    | `howto.left` | Chạm nửa trái: xe trái đổi làn | Tap left half: left car switches lane |
    | `howto.right` | Chạm nửa phải: xe phải đổi làn | Tap right half: right car switches lane |
    | `howto.rule` | Vượt mỗi vật cản +1 · Ngôi sao +3 · Chạm nón −5 · Chạm ổ gà −10 · Đâm xe, rào chắn là hết ván | +1 per obstacle passed · Star +3 · Cone −5 · Pothole −10 · Hitting cars or barriers ends the run |
    | `howto.tap` | Chạm để bắt đầu | Tap to start |
    | `hud.best` | Kỷ lục {n} | Best {n} |
    | `speedUp` | Nhanh hơn! | Faster! |
    | `start.tagline` | Hai xe · Hai nửa màn hình | Two cars · Two halves |
    | `start.best` | Kỷ lục {n} | Best {n} |
    | `crash` | Đâm xe! | Crash! |
    | `result.over` | Hết ván | Game over |
    | `result.trialOver` | Hết ván chơi thử | Trial over |
    | `result.trialNote` | Ván chơi thử không tính hạng và không tính mở khóa. | Trial rounds don't count for ranking or unlocking. |
    | `oneway` | Xe ngược chiều! | Oncoming traffic! |
    | `level2` | Lên trình! | Level up! |
    | `level2.flip` | Xe trái quay đầu! | Left car turns around! |
    | `hud.levelUp` | LÊN TRÌNH | LEVEL UP |

## I. Gắn với MixMapG

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **220 điểm Phi Thuyền** (2026-12-27, trước 150); đạt **65 điểm** ở game này → mở Tí Rơi Tháp (người dùng 2026-12-27, trước 60).
39. **Chống gian lận** → `durationMs`, số lần chạm trái/phải, số vật đã vượt. Điểm tối đa hợp lý ~2,5 điểm/giây ở tốc độ trần.
40. **Lưu trên máy** → đã xem hướng dẫn.
41. **Lệnh GameHost mới** → Không cần.

## J. Phạm vi

42. ⭐ **MVP** → Đường cuộn + 2 xe đổi làn bằng chạm 2 nửa + nón/rào/xe con + đâm là hết ván + điểm +1; hình vẽ bằng code theo canvas.
43. **Để sau** → xe tải, taxi, xe khách, xe máy, đoạn xe ngược chiều, xe xi nhan, ngôi sao, 3 bối cảnh, âm thanh, icon/ảnh bìa.
44. **Kỹ thuật** → Tái sử dụng vật cản (object pool); đa chạm (`Input.EventType.TOUCH_START` xử lý từng touch theo `getUILocation().x`).

## Câu hỏi chờ người dùng

1. Tên: giữ "2Car" làm tên tạm, hay chọn tên riêng ngay?
2. ~~Mạng~~ → 1 mạng. 3. ~~Ngôi sao~~ → có. 4. ~~Mốc mở game 6~~ → 10 điểm (tạm). 5. ~~Bảng độ khó~~ → duyệt để chơi thử.

## Ghi chú khi code (bước 1, 2026-11-22)

- Lệnh thử trên Preview: `?play=8` (vào thẳng game), `?ccSpeed=2` (cố định giây/màn hình), `?ccStart=150` (bắt đầu ở 150 điểm = cấp độ 2). Trên máy tính: phím **A / ←** = xe trái, **D / →** = xe phải.
- Màn kết quả: Core chỉ đưa câu tiến độ mở khóa (`progressText`), không đưa số mốc, nên **chưa vẽ thanh tiến độ** như canvas (chỉ hiện chữ). Muốn có thanh thì cần thêm số liệu vào `RoundOutcome` (phải hỏi trước khi đổi GameHost).
- Xe cùng chiều chạy chậm hơn đường (xe con/taxi 0,8; xe tải 0,75; xe khách 0,72; xe máy 0,88); xe ngược chiều 1,5. Vật đến sau mà đuổi kịp vật trước cùng làn thì chạy chậm lại theo vật trước (không chồng lên nhau).

## Bổ sung 2026-12-04 (người dùng: thêm đường, xe, âm thanh cho đỡ chán)

- **4 kiểu đường, bốc ngẫu nhiên mỗi ván**: đêm thành phố (gốc, `#1D2640`), ban ngày (`#535A66`, vỉa hè đỏ – trắng chạy theo đường), hoàng hôn (`#3E2C4F`, vạch giữa cam), đường quê (`#4A4C47`, lề cỏ xanh có bụi cỏ chạy theo đường, vạch giữa trắng).
- **4 mẫu xe người chơi, bốc ngẫu nhiên mỗi ván** (2 xe cùng mẫu, giữ màu cam / xanh): sedan (gốc), xe thể thao (mũi nhọn, 2 sọc, cánh gió), jeep (vuông, giá nóc, bánh dự phòng), xe mini (tròn, sọc đua). Cùng khung 46 × 82 và vùng va chạm.
- **Âm thanh**: tiếng phố (vòng lặp 8 s: xe cộ ầm ì, còi xa, xe chạy qua xa) phát cùng tiếng động cơ khi đang lái; tiếng "vút" mỗi khi xe khác chạy ngang xe mình; động cơ to hơn (0,35 → 0,45). Nguồn `art-src/game-05/sfx.py` (`street`, `pass`).


## Cập nhật 2026-12-04 (người dùng)
- **Tên chính thức: Xe Đôi.** Chữ trên màn bắt đầu: "Xe" màu xe trái, "Đôi" màu xe phải, Chakra Petch Bold Italic **84** (giảm từ 104 vì tên dài hơn). Ảnh bìa xuất lại (`art-src/game-05/gen.py`, chữ 120). Icon không có chữ, giữ nguyên.
- **10 giây đầu mỗi ván thật chậm**: đường chạy chậm hơn 1,7 lần lúc bắt đầu, tăng dần đều về tốc độ bảng ở giây thứ 10 (`T.easyTime`, `T.easyMul` trong `TwoCar.ts`). Chỉ áp dụng cấp độ 1 (lệnh thử `?ccSpeed=` vẫn bị chậm lại 10 giây đầu).

- **2026-12-05 (người dùng)**: chạm nón **−2** (trước −5), chạm ổ gà (nhỏ và lớn) **−4** (trước −10); vẫn không làm hết ván.


## Cập nhật 2026-12-06 (người dùng)
- **Nhạc nền** tự tổng hợp `art-src/game-05/music.py` (vòng lặp 15,5 s, 124 BPM, kiểu lái xe đêm), theo công tắc Nhạc nền; tạm dừng khi bảng tạm dừng mở.
- **Hiệu ứng xe đang chạy**: khói ống xả xám sau đuôi mỗi xe + vệt gió trắng lướt hai bên (nhiều hơn khi đường nhanh) + xe rung nhẹ.
- **Âm thanh quay đầu** `uturn` (tiếng rít lốp + vút) khi xe trái quay đầu lúc lên cấp độ 2 (150 điểm).
- **4 mẫu xe mới** (bảng `art-src/game-05/cars_redesign.png`): Xe Phố + Thể Thao mở sẵn; Siêu Xe + Xe Đua F đặc biệt, mở bằng 1 quảng cáo mỗi mẫu — **người dùng duyệt 2026-12-06, đã code** (thay sedan/thể thao/jeep/mini cũ). Màn bắt đầu có hàng chọn 4 mẫu (vòng vàng = mẫu ván này, mẫu đặc biệt viền vàng, khóa = mờ + ổ khóa + "Xem QC"); mỗi ván bốc ngẫu nhiên trong các mẫu đã mở; `?ccCar=city|sport|super|formula`.

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `selected` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng.
