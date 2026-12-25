# GAME-DESIGN — game-01 · Bird Jump
> **Tên chốt (người dùng 2026-12-15): Chim Đập Tường · Wall Bird** (trước là "Bird Jump"). Nơi khác trong file có thể còn tên cũ.

> Điền theo `GAME-DESIGN-TEMPLATE.md`. Bản 1: 2026-11-21.
> **[ND]** = người dùng đã nói · **[Đề xuất]** = Claude đề xuất, chờ duyệt · `?` = chưa trả lời.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| ⭐ Mã game | `game-01` |
| ⭐ Vị trí trên bản đồ | Game 1 (luôn mở) |
| ⭐ Tên game — Tiếng Việt | Bird Jump **[ND]** |
| ⭐ Tên game — English | Bird Jump **[ND]** |
| Tên tạm hay chính thức? | ? |
| Trạng thái | Đang làm — bước 2 xong code (sâu, vật thể rơi), chờ chơi thử; chưa có hướng dẫn lần đầu. Đã có font riêng Baloo 2 ExtraBold (câu 12) |

## A. Ý tưởng & thể loại

1. ⭐ **Ý tưởng một câu** → Chạm để chú chim nảy lên, bay qua lại giữa hai bức tường, chạm tường được điểm, né gai. **[ND]**
2. ⭐ **Thể loại** → Chạm điều khiển, phản xạ né tránh. **[ND]**
3. **Cảm xúc** → "Cay cú muốn chơi lại": thua vì chạm gai do mình canh sai. **[Đề xuất]**
4. **Game tham khảo** → Cùng kiểu lối chơi các game "chim bay giữa hai tường gai". Chỉ tham khảo lối chơi; chim, hình, âm thanh đều tự làm.
5. **Điểm đặc biệt** → Đổi màu toàn màn hình mỗi 2 điểm. ?

## B. Bối cảnh & phong cách hình ảnh

6. **Bối cảnh** → Một "căn phòng" khung dọc, viền trên/dưới là răng cưa gai, gai mọc từ hai tường bên. **[ND, theo ảnh mẫu]**
7. **Nhân vật** → Chú chim tròn màu đỏ san hô, mào 3 sợi, mắt to, viền đậm. Tự thiết kế, không giống nhân vật game khác. **[Đề xuất, đã vẽ]**
8. **Nhiều bối cảnh** → 8 bảng màu xoay vòng, **đổi mỗi 2 điểm** **[ND]**:
   | # | Tên | Khung + gai | Vùng chơi | Vòng điểm | Số điểm |
   |---|---|---|---|---|---|
   | 1 | Cam đào | `#F0A955` | `#F9D9A9` | `#FDF2E2` | `#6B5B4B` |
   | 2 | Xanh trời | `#BFC6D1` | `#9DB4D6` | `#E3EAF4` | `#5C6370` |
   | 3 | Bạc hà | `#6CC4A1` | `#BDE8D3` | `#EEF9F3` | `#3F6B5A` |
   | 4 | Oải hương | `#A88BD8` | `#D9CBF1` | `#F4EFFC` | `#5B4A7A` |
   | 5 | Hồng | `#F28CA8` | `#FBD0DC` | `#FEF1F5` | `#7A4A57` |
   | 6 | Vàng chanh | `#E3C84B` | `#F6EBB0` | `#FDFAEA` | `#6E6332` |
   | 7 | Ngọc lam | `#4FB6C9` | `#B4E2EA` | `#ECF8FA` | `#33636D` |
   | 8 | Đêm | `#2E3350` | `#4A5280` | `#6A73A8` | `#E8EBFF` |
   Đổi màu bằng hiệu ứng chuyển mượt ~0,3s. **[Đề xuất]**
9. **Cốt truyện** → Không cần.
10. ⭐ **Phong cách** → Phẳng (flat), nền không viền; riêng chim có viền đậm để nổi trên mọi bảng màu. **[Đề xuất]**
11. ⭐ **Màu chính** (vùng bản đồ, màn tải) → `#F0A955` (Cam đào). **[Đề xuất]**
12. **Phông chữ** → **Baloo 2 ExtraBold** (giống bản thiết kế), bản sao riêng trong bundle game: `fonts/Baloo2-ExtraBold.ttf` + `OFL-Baloo2.txt` (SIL OFL). Không dùng file font của Core. **[ND 2026-11-22]**

## C. Lối chơi

13. ⭐ **Vòng chơi cốt lõi** → Chim bay ngang với tốc độ không đổi; chạm màn hình → chim nảy lên rồi rơi theo vòng cung nhỏ (trọng lực). Chạm tường → +1 điểm, chim quay đầu bay về tường bên kia. **[ND]**
14. ⭐ **Điều khiển** → Chạm bất kỳ đâu trên màn hình, một tay. **[ND]**
15. ⭐ **Hướng màn hình** → Dọc. **[ND]**
16. ⭐ **Bắt đầu ván** → Chim ở giữa màn hình, quay trái hoặc phải ngẫu nhiên **[ND]**; chim lơ lửng nhấp nhô, chạm lần đầu thì bắt đầu bay. **[Đề xuất]**
17. ⭐ **Kết thúc ván** → Thua khi chạm gai (gai hai bên tường, gai trên, gai dưới). Chơi vô tận, 1 mạng. **[ND]**
18. ⭐ **Thời lượng** → Kéo dài tới khi thua **[ND]**. Mục tiêu: người mới ~10–30 giây, người giỏi vài phút. **[Đề xuất]**
19. ⭐ **Tính điểm** → **[ND]**
    | Hành động | Điểm |
    |---|---|
    | Chạm tường (trái hoặc phải) | +1 |
    Số điểm hiện to trong vòng tròn giữa màn hình. **[ND]**
20. **Vật phẩm** → Chưa có (để sau, nếu cần).
21. **Ngẫu nhiên** → Vị trí và khoảng cách gai hai bên tường. Luôn phải chừa ít nhất 1 khe đủ rộng cho chim qua. **[Đề xuất]**
22. **Vật lý** → Tự tính đơn giản (vận tốc + trọng lực), không dùng engine vật lý; va chạm kiểm tra bằng hình học (hình tròn của chim với tam giác gai). **[Đề xuất]**

**Quy tắc sinh gai** **[ND]**
- Chim chạm tường trái → bật ra, quay sang phải → sau **0,5–1 giây (ngẫu nhiên mỗi lần)** gai mới mọc ở tường phải (và ngược lại). (Ban đầu 1 giây cố định; đổi 2026-11-22.)
- Mỗi lần sinh tối đa **4–5 gai** một bên.
- Gai cũ ở tường vừa chạm thì thụt vào. **[Đề xuất]**
- ⚠️ Cần đảm bảo chim bay ngang hết màn hình **lâu hơn 1 giây** khá nhiều (đề xuất ≥ 1,8 giây), để người chơi còn thời gian thấy gai và canh. Độ trễ 1 giây để thành thông số chỉnh được khi chơi thử.

## D. Độ khó

23. ⭐ **Tăng theo** → Điểm. **[ND]**
24. ⭐ **Bậc độ khó** **[ND, chốt lại 2026-11-22]**
    | Điểm | Gai mỗi bên | Thêm gì |
    |---|---|---|
    | 0–4 | 2 | — |
    | 5–10 | 2 | Từ 5: **sâu bò** hai bên tường, 2 lượt mỗi bên (bò đủ dù đã qua 10) |
    | 11–20 | 3 | — |
    | 21–27 | 3 | Từ 21: **sâu bò** hai bên tường, 2 lượt mỗi bên (bò đủ dù đã qua 27) |
    | 28–40 | 4 | — |
    | 41–48 | 4 | **Vật thể rơi** 2 lần |
    | 49+ | ngẫu nhiên 4 hoặc 5 mỗi lần mọc | Cứ mỗi 7 điểm (49, 56, 63...): **1 lượt sâu bò ở 1 bên tường (ngẫu nhiên) + 1 vật thể rơi** |
    - **Tốc độ bay ngang không tăng**, giữ một mức suốt ván. **[ND]**
    - Sâu bắt đầu ở mốc **5** và **21** điểm. **Luôn bò đủ 2 lượt mỗi bên**, kể cả khi điểm đã vượt khỏi bậc (ND chốt 2026-11-22). Nếu bên tường đó còn sâu của đợt trước thì lượt mới xếp hàng chờ, không bao giờ có 2 sâu cùng một bên.
    - Gai mọc sau **0,5–1 giây ngẫu nhiên** kể từ lúc chạm tường.
    - Mỗi khi vào bậc mới (5, 11, 21, 28, 41, 49 điểm): chữ **"Lên trình" / "Level up"** hiện trên vòng điểm, trôi lên và mờ dần trong 0,5 giây (giống game 3). **[ND 2026-11-22]**

**Sâu bò** dọc hai bên tường, 2 lượt mỗi bên, chỉ trong bậc này (xem dưới) |
    | 20–21 | 4 | — |
    | 22–34 | 4 | **vật thể rơi** từ trên xuống, 2 lần (xem dưới) |
    | 35+ | 5 (tối đa) | Cứ mỗi 7 điểm (35, 42, 49...): **1 lượt sâu bò ở 1 bên tường + 1 vật thể rơi** |
    - **Tốc độ bay ngang không tăng**, giữ một mức suốt ván. **[ND]**

**Sâu bò (5–10 và 21–27 điểm)** **[ND, 2026-11-21, mốc đổi 2026-11-22]**
- Mỗi bên tường có **2 lượt sâu bò** (giống đá rơi: hết 2 lượt thì thôi). Hai bên không cần bò cùng lúc.
- Một lượt: sâu bò dọc tường **hết chiều tường rồi quay lại**, đủ 1 vòng thì biến mất. Có hiệu ứng bò (đổi khung duỗi/cong).
- Đề xuất: sâu bắt đầu từ dưới bò lên; giữa 2 lượt nghỉ ~2 giây. **[Đề xuất]**
- Hình sâu đã duyệt; **kích thước trong game nhỏ** (~30×62 trên màn rộng 360 sau khi giảm 20% ngày 2026-11-21; chim giảm 10% rồi thêm 5% ngày 2026-11-22, gai giảm 10%), để thành thông số chỉnh được. **[ND]**
- Chim chạm sâu → **chim và sâu cùng rơi xuống** → thua.

**Vật thể rơi (41–48 điểm)** **[ND, 2026-11-21, mốc đổi 2026-11-22]**
- Trong bậc 41–48, rơi **tối đa 2 lần**: rơi lần 1 → chạm đáy → **đợi 2 giây** → rơi lần 2 → xong thì hết.
- Tốc độ rơi vừa phải. Chim chạm vào → thua.
- Mẫu hình: **bóng gai và hòn đá** **[ND]**; mỗi lần thả chọn ngẫu nhiên 1 trong 2, vị trí ngang ngẫu nhiên, chạm đáy thì biến mất. **[Đề xuất]** Bỏ quả thông.

**Từ 49 điểm** **[ND, 2026-11-22]**
- Gai mỗi lần mọc: ngẫu nhiên 4 hoặc 5.
- **Cứ mỗi 7 điểm** (49, 56, 63...): **1 lượt sâu bò ở 1 bên tường (ngẫu nhiên) + 1 vật thể rơi**.

25. **Đường cong** → Tăng theo bậc, có trần (5 gai). **[ND]**
26. **Cân bằng** → Người mới đạt 30 điểm (mở game 2) sau khoảng ? ván. ?
27. **Cảm giác "suýt nữa"** → Vùng va chạm của chim, sâu, vật rơi nhỏ hơn hình vẽ một chút; gai mọc có hoạt ảnh rõ. **[Đề xuất]**
28. **Hướng dẫn lần đầu** → Bàn tay nhấp nháy + chữ "Chạm để bay". Đã có: chữ "Chạm để bay / Tap to fly" + "Kỷ lục" phía dưới vòng điểm lúc chờ bắt đầu. **[Đề xuất]**

## E. Hình ảnh — Nhận diện game (Core dùng)

| # | Hình | Trạng thái |
|---|---|---|
| E1 | Màu chính `#F0A955` | Đề xuất |
| E2 | Icon bản đồ 256×256, nền trong suốt (đặt trên vòng tròn màu game của Core) | **Đã gắn vào bản đồ** (`app/assets/resources/catalog/game-01/icon.png`, nguồn `art-src/game-01/map_icon.*`). Icon vuông có nền `art-src/game-01/icon.png` để dành cho store/chỗ khác |
| E3 | Ảnh bìa 3:2 (1350×900) | **Đã gắn** vào màn tải S5 (cắt vuông) và modal M4 (cắt dải 2:1): `app/assets/resources/catalog/game-01/cover.png`. Nội dung chính nằm trong vùng an toàn 600×450 ở giữa (xem `art-src/game-01/cover_crops.png`) |
| E4 | Trang trí vùng bản đồ | ? (vd vài chiếc lông, gai nhỏ) |

Ảnh nhận diện (Core cần trước khi nạp bundle) để trong bundle `resources` của Core: `assets/resources/catalog/<game-id>/`.

## F. Hình ảnh — Trong game

| # | Nhóm | Hình | Cách làm |
|---|---|---|---|
| F1 | Chim | 3 khung vỗ cánh + 1 khung thua, quay mặt phải, 256×256 | PNG `textures/bird_*.png`; bay trái thì lật ngang bằng `scale.x = -1` |
| F2 | Gai | Gai tường bên, răng cưa trên/dưới | **Vẽ bằng code** (Graphics) để đổi màu theo bảng màu |
| F1b | Chim thêm | **ND 2026-12-05 (thiết kế `art-src/game-01/weather_preview.png`, đã duyệt)**: 4 chim — Mặc định + **Phi công** (xanh dương, kính phi công) mở sẵn; **Vua / King** (tím, vương miện vàng viền đỏ, ria mép) + **Hoàng hậu / Queen** (hồng, vương miện nhỏ đá hồng, lông mi, vòng ngọc trai) **khóa, mỗi con mở bằng 1 quảng cáo có thưởng**, mở rồi giữ vĩnh viễn (khóa `birds` trong storage của game). Đã xóa Ngầu + Hoàng gia. Mỗi ván bốc ngẫu nhiên trong các chim đã mở; mở xong thì đổi ngay sang chim vừa mở cho ván đó. Màn chờ có hàng 4 chim dưới "Kỷ lục" (vòng viền = chim ván này; chim khóa mờ + ổ khóa + "Xem QC"). | PNG `textures/skins/<pilot|king|queen>/bird_*.png` + `feather.png` cùng màu; nguồn `art-src/game-01/gen.py` |
| F1c | Thời tiết | **ND 2026-12-05**: bốc ngẫu nhiên mỗi ván **Tuyết rơi / Mưa / Nắng** (chỉ để nhìn, giữ suốt ván); Nắng gặp bảng màu Đêm thì thành trăng + sao | Vẽ bằng code (lớp trên tường, dưới số điểm và chim) |
| F3 | Sâu | 3 khung bò + 1 khung rơi, 128×256, bò lên, chân bám tường trái | PNG `textures/worm_*.png`; tường phải thì lật ngang |
| F3b | Vật thể rơi | Bóng gai, hòn đá, 192×192 (đã chốt) | PNG `textures/drop_spikeball.png`, `drop_stone.png` |
| F4 | Nền | Khung + vùng chơi + vòng điểm | Vẽ bằng code |
| F5 | Hiệu ứng | Lông vũ bung ra khi va chạm/chạm tường | PNG `textures/feather.png` ; **chấm trắng** bung sau đuôi chim mỗi lần chạm rồi mờ dần (~0,4 s, vẽ bằng code, thêm 2026-11-22) |
| F6–F9 | Giao diện, màn bắt đầu, hướng dẫn, kết quả | | Làm ở bước màn hình |

30. **Nguồn ảnh** → Claude vẽ bằng SVG (file nguồn + script `gen.py` trong `art-src/game-01/`), tự do dùng thương mại.
31. **Hoạt ảnh** → Đổi khung vỗ cánh + tween (nghiêng chim theo hướng bay, gai trồi ra/thụt vào).

## G. Âm thanh

Không dùng âm thanh của Flappy Bird (bản quyền game khác). **Tự tạo** âm thanh kiểu 8-bit bằng code **[ND đồng ý 2026-11-21]**: script `art-src/game-01/sfx.py`, file trong `sounds/`.

| Âm thanh | Phát khi |
|---|---|
| `flap` | chạm màn hình (chim vỗ cánh) |
| `score` | chạm tường, +1 điểm |
| `swoosh` | chạm tường và đổi bảng màu |
| `hit` | va gai |
| `fall` | chim rơi sau khi va |
| `button` | bấm nút ở màn kết quả |

Nhạc nền: chưa có. ?

## H–K
38. **Mốc mở khóa** (chỉ mốc điểm, theo `GameCatalog.ts`, ND chốt 2026-12-05; luật top 10% đã bỏ, sẽ chỉnh sau khi chơi thử): đạt **30 điểm** ở game này → mở game 2 (ColorFind).


Làm ở các bước sau (màn hình, bảng chữ song ngữ, mốc mở khóa = 30 điểm (xem câu 38), kiểm thử).

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `selected` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng.
