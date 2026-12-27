# GAME-DESIGN — game-15 · Rượt Đuổi
> **Tên chốt (người dùng 2026-12-15): Rượt Đuổi · Hot Pursuit**. Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-12-01.
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất (người dùng cho làm 2026-12-01, số liệu chỉnh khi chơi thử).
> Thiết kế hình: canvas "XómGem — Game 15 · Rượt Đuổi" (https://claude.ai/artifact/FLgSeTSHyy5pB5f3HamS3g): A · 4 xe người chơi, B · Xe cảnh sát, C · Màn hình game, D · Màn bắt đầu, E · Màn kết quả, F · Vật phẩm/bom/nổ, G · Bối cảnh, H · Luật & độ khó.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-15` |
| Vị trí | **Thứ 3 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-15`) |
| Tên game (VI / EN) | **Rượt Đuổi** **[ND]** / Getaway (tạm) |
| Trạng thái | **Bước 1 đã code 2026-12-01** (`scripts/RuotDuoi.ts`, bundle `game-15`), chờ chơi thử |

## A. Ý tưởng

1. Lái xe né các xe cảnh sát rượt theo; dụ chúng tông nhau cho nổ. **[ND]**
2. Thể loại: né tránh, phản xạ, endless.
4. Tham khảo: kiểu game rượt đuổi nhìn từ trên. Chỉ lấy lối chơi; xe cảnh sát hư cấu, không chữ hay phù hiệu thật.

## B. Phong cách

7. Cỡ xe: hệ số vẽ **0,36** (ND 2026-12-01: nhỏ lại 20% từ 0,5 còn 0,4, rồi nhỏ thêm 10% còn 0,36). **4 xe người chơi** **[ND: "tạo 4 xe"]**, mỗi ván bốc ngẫu nhiên, chỉ khác hình (cùng tốc độ, cùng độ cua) **[Đề xuất]**: ~~Tia Chớp, Mini Cổ~~ (bỏ 2026-12-24). **Từ 2026-12-24 (người dùng chọn, theo thứ tự): Bán Tải (xanh ngọc `#2A9D8F`), Mui Trần (vàng `#FFC93C`), Bọ Cát (xe địa hình khung hở xanh dương `#2F7DFF`), Đua Rừng (hatchback rally cam `#FF9F1C`)**; hình 2 xe mới: `art-src/game-15/cars_new.png` (`cars_new.py`).
8. Vật cản **ít hơn 40%** (ND 2026-12-01, `T.obsDensity` = 0,6). **6 bối cảnh** **[ND: sa mạc, bãi biển, đường phố, ...]**, mỗi ván bốc ngẫu nhiên: Sa mạc (xương rồng, đá), Bãi biển (dừa, lâu đài cát, phao; vũng nước chỉ để trang trí), Đường phố (ô phố bàn cờ: nhà là vật cản, ngã tư, vạch đi bộ, công viên nhỏ có cây), Đồng tuyết (thông, người tuyết, đá; hồ băng chỉ trang trí), Công trường (thùng phuy, nón giao thông, rào chắn sọc), Bến cảng (container xếp hàng).
10. Phẳng, viền đen đậm `#111318`, bóng đổ phẳng, nhìn từ trên xuống.
11. Bảng màu: cam `#FF9F1C` (**màu chính**), vàng `#FFC93C`, mực `#111318`, kem `#FFF6E3`, nền tối `#20232B` / thẻ `#2C303B`, đỏ `#E63946`, xanh `#2F7DFF`, xanh lá `#51CF66`.
12. **Font** (Google Fonts, SIL OFL, có tiếng Việt; bản đã cắt Latin + tiếng Việt ở `fonts/` + file giấy phép):
    - **Anton 400**: "RƯỢT ĐUỔI" (72), số điểm HUD (46), "BÙM! +5" (28), "BỊ BẮT RỒI!" (44), điểm kết quả (88), nút Chơi (30) / Chơi lại (26), tiêu đề "Cách chơi" (34), thông báo loại xe mới (22).
    - **Saira Bold 700**: nút phụ (18), đồng hồ (13), nhãn máu (12), "Kỷ lục mới!" (15), giá trị chip (13), số kỷ lục cạnh chữ (16).
    - **Saira SemiBold 600**: dòng phụ (16), nhãn chip (13), các dòng điểm (15), lý do thua (14), hướng dẫn (12–15).
    - (Saira Medium 500 có sẵn trong `fonts/` nhưng bước 1 chưa dùng.)

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (xe và cảnh sát chưa chạy; cú chạm bắt đầu không bẻ lái). Code: `showWait` / `endWait`.

13. Né xe cảnh sát, dụ chúng tông nhau / vào vật cản / dính bom.
14. **Điều khiển** **[ND: cần điều khiển ảo]**: cần ở giữa dưới màn hình; chạm bất kỳ đâu ở **nửa dưới** màn hình rồi kéo, hướng từ tâm cần tới ngón tay là hướng xe muốn đi; xe **luôn tự chạy**, quay về hướng đó với tốc độ quay giới hạn; thả tay xe đi thẳng. Máy tính: mũi tên / WASD.
15. Dọc. **[ND]** Camera bám xe, hướng bắc luôn ở trên (bản đồ không xoay).
16. Màn bắt đầu → bấm Chơi → bảng "Cách chơi" → chạm để bắt đầu. 3 xe cảnh sát có sẵn quanh màn hình.
17. **Máu** **[ND]**: 100. Bị xe CS tông hoặc tông xe CS: −50; chạm bom (kể cả bom mình rải): −50 **[ND]**. Hết máu = thua.
    - **[ND 2026-12-01]** Chạm xe CS: **hai xe nảy ra**, mình −50 máu, xe CS **không nổ**. **Không có miễn va chạm** (bỏ luật 1,5 giây): xe CS khác tông ngay vẫn mất máu. Xe nhấp nháy 0,4 giây chỉ để báo bị tông. Xe CS vừa tông bị đẩy lùi và chậm còn 35% trong 0,7 giây để một lần chạm chỉ trừ máu một lần **[Đề xuất]**.
    - **[Đề xuất]** Đụng vật cản: xe mình nảy lại, chậm còn 45% trong 0,5 giây, **không mất máu**.
19. **Điểm** **[ND]**: +1 mỗi giây sống, +5 mỗi xe CS nổ (tông nhau, vào vật cản, dính bom, bị Xe Ủi húc).
20. **Vật phẩm** **[ND: máu và bom rải]**:
    - **Hộp máu +50** (tối đa 100): chỉ xuất hiện khi đang thiếu máu, 4–7 giây sau, cách xe 220–320, phía trước/hai bên; mất sau 12 giây (nhấp nháy 3 giây cuối). **[Đề xuất]**
    - **Thùng bom**: thùng đầu ở giây 8, sau đó mỗi 12–18 giây; nhặt là **tự rải 3 quả** sau đuôi xe, cách 0,4 giây **[Đề xuất]**. Bom chưa nổ được trong 0,6 giây đầu (tim xám), sau đó tim cam nhấp nháy; nằm 10 giây rồi tắt. Xe nào chạm bom thì nổ, **mọi xe trong bán kính 46** bị ảnh hưởng.
22. Va chạm: mỗi xe = 2 hình tròn (đầu, đuôi); vật cản = tròn hoặc hộp chữ nhật. Không dùng engine vật lý.

## D. Độ khó

23. **[ND]** Số xe cảnh sát: **lúc đầu 3, cứ 3 giây thêm 1, tối đa 12 cùng lúc** (trần 12: người dùng đồng ý thử 2026-12-01). Xe nổ thì 1–2 giây sau có xe mới vào cho đủ số. Xe mới vào từ ngoài màn hình, phía sau / hai bên xe mình, không bao giờ thẳng phía trước.
24. **Loại xe CS mới mỗi 30 giây** **[Đề xuất]** (chữ "Có …!" hiện khi loại mới xuất hiện). Tốc độ tính theo % tốc độ xe mình (240/giây, màn 390):

| Xe | Từ giây | Tốc độ | Quay (rad/s) | Bám đường | Đặc điểm |
|---|---|---|---|---|---|
| Tuần Tra | 0 | 105% | 2,2 | 8 | đuổi thẳng tới chỗ mình sắp tới |
| Mô Tô CS | 30 | 115% | 3,0 | 10 | nhỏ, nhanh, đuổi sát |
| SUV Chặn Đầu | 60 | 100% | 2,2 | 8 | nhắm trước mũi xe mình 210 |
| Xe Thùng | 90 | 95% | 1,5 | 7 | to, chậm |
| Truy Kích | 120 | 125% | 1,4 | 2,2 | rất nhanh, trượt dài khi cua |
| Xe Ủi | 150 | 90% | 0,9 | 6 | húc xe CS khác thì xe kia nổ, nó không sao; ủi bẹp vật cản tròn; đụng nhà/container hoặc dính bom mới nổ |

   **Tốc độ thật = cột Tốc độ −10%, nhưng không chậm hơn xe mình** (ND 2026-12-01, `COP_SPEED_SCALE` + `copSpeed()`): Tuần Tra 100%, Mô Tô 103,5%, SUV 100%, Xe Thùng 100%, Truy Kích 112,5%, Xe Ủi 100%.
   **Chỉnh sau lần chạy thử đầu (2026-12-01)**: xe CS phần lớn **nhanh hơn xe mình nhưng cua kém** (bản đầu chậm hơn nên chạy thẳng không bao giờ bị bắt); 40% xe mới lao tới từ phía trước chéo (60% từ sau/hai bên, không bao giờ thẳng phía trước); xe CS chạy cùng hướng không tông đuôi nhau (xe sau giảm tốc theo xe trước); xe CS nhìn trước và lách quanh nhà/vật cản (trừ Xe Ủi).
   Tỉ lệ bốc: Tuần Tra 4, Mô Tô 3, SUV 3, Thùng 2, Truy Kích 2, Ủi 1 (trong các loại đã mở).
26. Mục tiêu cân bằng: người mới 30–60 điểm, người giỏi 200+.
27. Mũi tên đỏ ở mép màn hình chỉ xe CS ngoài màn hình; tiếng còi to dần khi xe CS lại gần.

## E. Nhận diện

- Màu chính `#FF9F1C`. Icon + ảnh bìa: `resources/catalog/game-15/`, nguồn `art-src/game-15/gen.py` (xe Bán Tải bị 2–3 xe tuần tra đuổi, vẽ lại 2026-12-24 thay Tia Chớp; vụ nổ, nền sa mạc, chữ "RƯỢT ĐUỔI").

## F. Trong game

- Xe, xe CS, vật cản, vật phẩm, nổ: **vẽ bằng Graphics** đúng hình canvas (A, B, F, G). Không dùng ảnh PNG.
- Nút tạm dừng của Core **nằm đè lên khung game** góc trên trái; HUD: điểm + đồng hồ giữa trên, thanh máu 2 nấc góc trên phải, cần điều khiển giữa dưới.

## G. Âm thanh (`art-src/game-15/sfx.py`, tự tổng hợp)

| Âm thanh | Phát khi |
|---|---|
| `siren` (vòng lặp 2 giây) | trong ván; to dần theo xe CS gần nhất |
| `boom` | xe CS nổ / bom nổ |
| `hit` | xe mình mất 50 máu |
| `pickup` | nhặt hộp máu / thùng bom |
| `drop` | rải 1 quả bom |
| `bump` | đụng vật cản, Xe Ủi ủi bẹp vật cản |
| `lose` | hết máu |
| `button` | bấm nút |

**Nhạc nền** (người dùng 2026-12-24): `music.wav` tự tổng hợp (`art-src/game-15/music.py`), 25,6 s lặp liền mạch, Mi thứ, 150 nhịp/phút: bass dồn, guitar chặt, kèn, trống phá nhịp. Phát ở màn bắt đầu, cách chơi và trong ván; dừng khi tạm dừng, tắt khi hết máu. Theo công tắc Nhạc nền.

## H. Chữ song ngữ

Xem bảng `STRINGS` trong `scripts/RuotDuoi.ts` (vi / en).

## I. Gắn với Core

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **12 điểm Đu Dây**; đạt **130 điểm** ở game này → mở Soi Màu (người dùng 2026-12-27, trước 70).
39. Gửi kèm điểm: thời gian chơi, số lần chạm cần lái, `kills`, `hits`, `pickups`, `maxCops`. Điểm tối đa hợp lý ≈ 1/giây + 5 × số xe nổ.
- `ctx.info.devMode` (và `?rdGod=1`): không thua — hết máu thì hồi lại 100 và hiện "Chế độ dev: không thua".

## J. Phạm vi

42. Bước 1 (đã code): cả 6 loại xe CS, 4 xe, 6 bối cảnh, máu, bom, điểm, màn bắt đầu / cách chơi / kết quả, âm thanh.
43. Để sau: biển là tường ở bãi biển; hồ băng làm trượt; hiệu ứng khói bánh xe; huy hiệu.

Lệnh thử trên Preview: `?rdGod=1`, `?rdStart=60` (đồng hồ độ khó bắt đầu ở giây 60), `?rdBg=desert|beach|street|snow|site|port`, `?rdCar=pickup|convert|bocat|duarung`, `?rdOnly=patrol|moto|suv|van|interceptor|dozer`, `?rdSpeed=240`, `?rdMax=12`.

## Khu phố lưới (người dùng 2026-12-04: "bản đồ có đường phố/vật cản để né có chiến thuật", chọn kiểu "khu phố lưới")

> ⚠️ **2026-12-20 (người dùng bỏ yêu cầu này)**: khu phố lưới **chỉ còn ở bối cảnh Đường phố** (đúng thiết kế ban đầu "ô phố bàn cờ"). 5 bối cảnh còn lại quay về **bãi rộng**: không đường, không khối nhà, mỗi ô 420 có mảng màu + trang trí của bối cảnh và **1–3 vật cản nhỏ** rải ngẫu nhiên (bến cảng: một nửa là chồng 2 container). Các dòng dưới chỉ còn đúng cho Đường phố.

- ~~Áp dụng **cả 6 bối cảnh**~~ (từ 2026-12-20 chỉ Đường phố). Mỗi ô đất 420 = **một khối nhà ở giữa + đường bao quanh** (mỗi cạnh 70, hai ô cạnh nhau thành đường rộng 140, vạch giữa đường). Xe xuất phát ở một **ngã tư**.
- **78 % ô có khối nhà**; trong đó **30 % chia đôi bằng hẻm hẹp 54** (xe mình lọt, xe CS hay quẹt góc); **22 % là bãi trống** có 1–3 vật cản nhỏ của bối cảnh (cây, xương rồng, người tuyết, thùng phuy, rào…).
- Khối nhà theo bối cảnh: phố (mái nhiều màu + máy lạnh), sa mạc (nhà đất mái bằng, bồn nước), biển (chòi mái lá), tuyết (mái tuyết 2 dốc + ống khói), công trường (nhà đang xây: sàn bê tông, lưới cột, giàn giáo cam), bến cảng (chồng container).
- Xe CS vẫn nhìn trước để lách khối nhà nhưng cua kém: **dụ xe CS cua gắt sát góc nhà là chúng tông tường nổ (+5)**; xe ủi đi xuyên vật cản nhỏ nhưng vẫn nổ khi tông khối nhà.
- Thông số **[Đề xuất]** trong `T.roadW`, `T.blockChance`, `T.alleyChance`, `T.alleyW` (`RuotDuoi.ts`).
- ⚠️ Canvas thiết kế chưa có artboard khu phố lưới (hình khối nhà làm theo phong cách sẵn có của game).


## Cập nhật 2026-12-06 (người dùng)
- **Xe mình tông vào 1/4 phía sau của xe cảnh sát → xe cảnh sát nổ (+5), xe mình không mất máu, không bị nảy/chậm** (áp dụng cho mọi loại xe CS, kể cả Xe Ủi). Luật cũ giữ nguyên: xe CS chạm 1/4 đuôi xe mình thì mình không sao; chạm chỗ khác thì mình −50 máu, hai xe nảy ra.
- 2026-12-05: vẽ lại Mui Trần + Mini Cổ (`art-src/game-15/cars_redesign.png`); hàng chọn xe ở màn bắt đầu (Tia Chớp, Bán Tải mở sẵn; Mui Trần, Mini Cổ mở bằng 1 QC có thưởng mỗi xe).

## Cập nhật 2026-12-24 (người dùng)
- Dàn xe người chơi theo thứ tự: **Bán Tải, Mui Trần, Bọ Cát, Đua Rừng** (bỏ Tia Chớp + Mini Cổ). Theo luật chung mở sẵn 2 xe đầu (Bán Tải, Mui Trần); Bọ Cát + Đua Rừng mở bằng 1 QC có thưởng mỗi xe (Claude áp luật cũ, chờ người dùng xác nhận). Người chơi đã mở Mini Cổ bằng QC thì mất xe đó (không còn trong game).

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `selected` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng.

## Cập nhật 2026-12-27 (người dùng)
- **Hộp máu đổi hình**: bỏ trái tim, thay bằng **hộp y tế vuông** (nền trắng, chữ thập đỏ, quai xách trên đầu). Tác dụng giữ nguyên (+50 máu, chỉ xuất hiện khi đã mất máu).
- **Vật phẩm tăng tốc** (mới): ô vuông xanh dương có 2 mũi tên vàng; nhặt được thì **xe chạy nhanh hơn trong 2 giây** (người dùng), có 2 ngọn lửa sau đuôi xe, chữ "TĂNG TỐC!", tiếng "vút" (`sounds/boost.wav`, `art-src/game-15/sfx.py`). **[Đề xuất]**: nhanh hơn ×1,6; xuất hiện lần đầu ở giây 8, sau đó 9–13 s một lần, mỗi lúc chỉ 1 cái trên đường, tồn tại 12 s (`T.boostMul`, `T.boostFirst`, `T.boostEvery`, `T.boostLife`). Xe cảnh sát không nhanh lên theo.
- **Bánh xe lăn**: trên phần bánh xe lộ ra có vân lốp chạy theo tốc độ xe (tăng tốc thì chạy nhanh hơn), chỉ xe người chơi (`T.treadSpace`, `T.treadRate`).
- ⚠️ Canvas thiết kế (artboard F · Vật phẩm) chưa có hộp y tế và vật phẩm tăng tốc.
- **Khiên hất tung** (mới, người dùng): chỉ xuất hiện **khi đạt 200 điểm** trở lên; nhặt được thì trước đầu xe có **viền khiên phát sáng trong 5 giây**, xe cảnh sát chạm viền bị **hất văng xoay vòng rồi nổ** (+5 điểm mỗi xe, như xe CS tông nhau). Viền chỉ che phía trước; bị tông hông/đuôi vẫn theo luật cũ. Giây cuối viền nhấp nháy. Icon: ô vuông xám, đầu xe đỏ + vòng cung xanh. **[Đề xuất]**: vật phẩm khiên ra 2 s sau khi đạt 200 điểm, sau đó 15–20 s một lần (chỉ khi không có khiên đang bật/đang nằm trên đường), tồn tại 12 s, văng xa 70 (`T.shieldDelay`, `T.shieldEvery`, `T.shieldLife`, `T.flingDist`); dùng chung tiếng "vút" của tăng tốc. Lệnh thử `?rdShieldFrom=0` (khiên có từ đầu ván).
