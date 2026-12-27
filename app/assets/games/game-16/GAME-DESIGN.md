# Game 16 — Tăng Mê Cung (Maze Tanks) — tên tạm

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Ý tưởng người dùng 2026-12-17: một xe tăng người chơi trong mê cung, 3–4 xe tăng địch đi lại và bắn, đạn dội tường; hạ hết trong thời gian quy định thì cổng mở, sang mê cung khác; 3 loại mê cung (tĩnh, khối đá vỡ được → **đổi thành tường gạch** theo người dùng 2026-12-17, tường động).
> Người dùng chốt 2026-12-17: **cần lái ảo + nút bắn**, **đạn dội theo phản xạ thật + lệch nhẹ ngẫu nhiên**, **đạn của mình dội lại trúng mình cũng mất máu** (lúc đầu là tim, sau đổi thanh máu); game này là số 16, Giữ Đồi lùi xuống 17.
> Dòng **[Đề xuất]** = Claude tự chọn, chờ người dùng duyệt / chỉnh sau khi chơi thử. Canvas thiết kế (chờ duyệt): https://claude.ai/artifact/Xs51Zd6GyFXLccExHayaLy (Màn bắt đầu · Màn chơi · Xe tăng · Máu và vật phẩm · 3 kiểu mê cung · Chữ/màu/luật).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-16` |
| Vị trí | **Thứ 16 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-16`) |
| Tên VI / EN | **Tăng Mê Cung** / **Maze Tanks** [Đề xuất, tên tạm] |
| Trạng thái | **Bước 1 đã code 2026-12-17** (`scripts/TangMeCung.ts`), chờ chơi thử |

## A. Ý tưởng & thể loại

1. Lái xe tăng trong mê cung nhìn từ trên xuống (có bóng đêm che từ mê cung 4), tìm và hạ hết xe tăng địch; hạ hết thì cổng mở, lái ra cổng sang mê cung mới. Chơi nối mê cung tới khi hết máu. **Không giới hạn thời gian** (người dùng 2026-12-17).
2. Thể loại: bắn nhau trong mê cung (top-down), theo màn, vô tận.
3. Cảm xúc: căng, phải tính góc dội tường; bắn ẩu trong hành lang hẹp thì đạn dội ngược về mình → cay.
4. Tham khảo lối chơi kiểu "xe tăng bắn đạn dội tường trong mê cung" (dòng game đối kháng 2–3 người). Chỉ giữ lối chơi; **tên, hình, âm thanh tự làm**, không lấy tên/hình game nào.
5. Điểm riêng: 3 kiểu mê cung (tĩnh / tường gạch / tường động) thay nhau; đạn của chính mình cũng nguy hiểm.

**Không bạo lực**: bối cảnh **sa bàn tập trận**, xe tăng bắn **đạn sơn**, không có người. Trúng đạn: vệt sơn loang. **Xe bị hạ thì nổ kiểu hoạt hình** (người dùng 2026-12-17, thay cờ trắng): chớp sáng, cầu lửa hình sao, khói, mảnh văng, rung màn hình, vết cháy trên nền, xác xe đen mờ dần 0,8 s; không cháy kéo dài. Người chơi trúng: vệt sơn trên xe, rung, trừ máu.

## B. Bối cảnh & hình ảnh

6. Bối cảnh [Đề xuất]: bãi tập trận sa bàn — nền cát/bê tông kẻ ô mờ, tường bao cát và bê tông, tường gạch đỏ (nứt, sập thành gạch vụn), cổng rào sắt sơn sọc vàng đen.
7. Nhân vật: xe tăng người chơi nhỏ gọn, thân bo tròn (không phải mẫu xe thật của quân đội nào), 4 mẫu sơn (mục "Nhân vật mở bằng QC").
8. **4 bối cảnh** (người dùng chốt 2026-12-17). Bối cảnh chỉ đổi **nền + vật liệu tường thường**, đi chung với cả 3 kiểu mê cung; kiểu mê cung nhận ra qua **tường gạch đỏ** / **tường thép có đèn vàng** (giữ nguyên ở mọi bối cảnh). **Bốc ngẫu nhiên khi vào ván, rồi mỗi 4 mê cung đổi sang bối cảnh khác (ngẫu nhiên, không lặp lại cái vừa chơi)** (người dùng 2026-12-17: "random background"). **Đã code 2026-12-17 phần hình** (nền + tường + chi tiết nhỏ trên nền); chi tiết riêng có tác dụng (vết xích, vũng băng, cỏ cao, vũng dầu) chưa code. Lệnh thử `?tmBg=sand|snow|jungle|port`.

| Bối cảnh | Nền | Tường thường | Chi tiết riêng [số liệu Đề xuất] |
|---|---|---|---|
| Sa bàn cát | cát `#E3D3A0` kẻ ô | bao cát + bê tông `#A7ACA4` | không |
| Tuyết | tuyết `#EEF3F7`, tuyết rơi lấm tấm | bê tông `#9FB0BC` phủ tuyết trên đỉnh | xe (cả địch) để lại **vết xích mờ dần 5 s** (lần ra địch trong bóng đêm); **vũng băng**: xe trượt thêm ~nửa ô |
| Rừng rậm | cỏ `#8DB255` | hàng rào bụi cây `#3F6B2A` | **bãi cỏ cao** che khuất xe đứng trong đó (cả bạn và địch), đạn vẫn bay qua |
| Cảng container | nhựa đường `#7E868D`, vạch vàng | container nhiều màu (xanh dương, đỏ, xanh lá, vàng) | **vũng dầu**: xe trượt, không phanh gấp |

Xe người chơi luôn có **vòng sáng vàng dưới gầm** để nổi trên mọi nền (Tăng Tuyết trên tuyết, Rằn Ri trong rừng).

10. Phẳng, viền đen đậm, vẽ bằng Graphics (không dùng ảnh trong ván).
11. Màu [Đề xuất]: **màu chính `#6E8B3D` (ô liu)** · viền `#1E2416` · cát `#E8D9A8` · bê tông `#9AA0A0` · người chơi `#F2C230` · địch `#D9483B` · đạn người chơi vàng `#FFD84A`, đạn địch đỏ cam `#FF6A3D` · cảnh báo `#E5484D`.
12. **Font** (đã kiểm tra đủ dấu tiếng Việt, SIL OFL, lấy từ google/fonts):
    - **Black Ops One 400**: tên game (~64), số điểm (~44), số xe địch còn lại trên HUD (~32), nút Chơi (~26), chữ lớn giữa màn ("MÊ CUNG 3", "CỔNG MỞ!", "DỘI HAY!").
    - **Bai Jamjuree 700 / 600 / 500**: nút phụ 15 (700), nhãn/tiêu đề nhỏ 13–14 (600), chữ thường 13 (500).
    - Đã loại: Russo One, Stardos Stencil, Allerta Stencil (thiếu dấu).

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (thay cho 1,3 giây đứng yên ở mê cung đầu (các mê cung sau vẫn có); cú chạm bắt đầu không bắn). Code: `showWait` / `endWait`.

13. Vòng chơi: lái quanh góc → thấy địch / nghe tiếng bắn → canh góc (bắn thẳng hoặc dội tường) → bắn → né đạn dội lại → hạ hết → chạy ra cổng.
14. **Điều khiển** (người dùng 2026-12-17, sau lần chơi thử đầu: cần lái + nút bắn khó thao tác):
    - **Lái: kéo ở bất kỳ đâu trên màn hình** → cần lái nổi hiện ngay chỗ ngón tay (sau khi ngón kéo ~10 px). Xe **vừa quay vừa chạy** (quay 540°/s), chỉ quay đầu gắt mới quay tại chỗ trước.
    - **Bắn: chạm nhanh bất kỳ đâu** (nhấc trong 0,28 s, không kéo quá 14 px). Đang lái thì chạm bằng ngón thứ hai. **Không còn nút bắn.**
    - Người dùng đề xuất "chạm 2 lần để bắn"; Claude đề xuất chạm 1 lần (nhanh hơn, không phải nhấc ngón đang lái). Đang dùng chạm 1 lần; thử chạm 2 lần bằng `?tmFire=double`.
    - Dải dưới cùng chỉ còn chữ gợi ý + 3 vạch đạn → mê cung to hơn.
    - Máy tính (Preview): WASD/mũi tên lái, Space bắn.
15. Dọc. Bố cục 720×1280: HUD trên (~120: nút tạm dừng Core đè góc trái để trống, "MÊ CUNG n" giữa + ô vật phẩm đang chạy (vd "KHIÊN 7s") ngay dưới, điểm + thanh máu bên phải; không có đồng hồ) · mê cung giữa (~7 cột × 9 hàng, ô ~96) · vùng điều khiển dưới (~260).
16. Bắt đầu: màn bắt đầu → nút Chơi → mê cung hiện, xe địch "thả xuống" từ trên (bóng to dần), đếm "3-2-1-ĐI!" rồi mới chạy.
17. **Kết thúc**: **thanh máu 100** (người dùng 2026-12-17, thay 3 tim để hồi máu ngẫu nhiên được), vẽ chia **4 khúc × 25**. Sát thương [Đề xuất]: đạn Xe Thường / Trinh Sát −25, Xe Pháo / Xe Giáp −35, **đạn mình dội lại −10** (người dùng 2026-12-19, trước là −20); miễn 1,5 s sau khi trúng (xe nhấp nháy). Dưới 25: thanh đỏ nhấp nháy + tiếng bíp. Qua mỗi mê cung +10 máu (tối đa 100). **Hết máu = thua, không có luật hết giờ.**
18. Người mới ~1–2 phút (2–3 mê cung), người giỏi 6–10 phút.
19. **Điểm** [Đề xuất]:

| Hành động | Điểm |
|---|---|
| Hạ xe Trinh Sát / Xe Thường | +1 |
| Hạ xe Pháo / xe Giáp | +2 |
| Hạ bằng đạn đã dội tường "DỘI HAY!" | +1 thêm |
| **LIÊN HOÀN** (người dùng 2026-12-17): hạ xe thứ 2 trong vòng 3 s sau xe trước | +2 (xe thứ 3 trở đi: +4) |
| 1 viên hạ 2 xe | +2 thêm |
| Qua mê cung | +3 |
| Qua mê cung không mất máu "SẠCH SẼ!" | +2 thêm |

20. **Vật phẩm** (người dùng 2026-12-17; số liệu [Đề xuất]): hộp gỗ nằm trong mê cung, lái qua là nhặt, xe địch không nhặt.

| Vật phẩm | Tác dụng | Thời gian |
|---|---|---|
| Sửa Xe | hồi **ngẫu nhiên +15 … +40 máu**, số nổi "+27" | tức thì |
| Khiên | chặn mọi đạn, kể cả đạn mình (đạn tan khi chạm), vòng xanh `#4FC3F7` nhấp nháy 2 s cuối | **10 s** |
| Đạn Ba | bắn 3 tia xòe ±15°, cả 3 đều dội; tính là 1 phát trong giới hạn 3 viên | 6 phát |
| Đèn Pha | soi sáng rộng gấp 3 quanh xe, chỗ đã soi giữ sáng | 10 s (chỉ mê cung có bóng đêm) |
| Radar | hiện chấm đỏ vị trí mọi xe địch trong bóng đêm | 5 s (chỉ mê cung có bóng đêm) |

**Đã code 2026-12-17** (người dùng: làm ngay): Sửa Xe, Khiên, Đạn Ba; chip trạng thái dưới số xe địch ("KHIÊN 7s", "ĐẠN BA ×5"); khiên cũng chặn đạn của mình. Đèn Pha + Radar làm cùng bóng đêm. Cách rơi: mỗi mê cung có sẵn 1–2 hộp (ưu tiên ngõ cụt; có bóng đêm thì bị che); hạ xe địch 20% rơi thêm 1 hộp; máu thấp thì Sửa Xe ra nhiều hơn; nhặt cùng loại đang chạy thì làm mới thời gian, không cộng dồn.
21. **Ngẫu nhiên**: mê cung sinh ngẫu nhiên mỗi màn (thuật toán đào mê cung + đục thêm vòng lặp để không quá nhiều ngõ cụt). Bảo đảm: luôn có đường từ chỗ xuất phát tới mọi xe địch và tới cổng; xe địch xuất phát cách người chơi ≥ 4 ô và không nhìn thẳng thấy người chơi lúc bắt đầu.
22. **Vật lý (không dùng engine vật lý, tự tính)**:
    - Xe: hình hộp ~56×56, trượt dọc tường khi chạm (không kẹt góc).
    - Đạn: tròn r=6, tốc độ ~420/s. **Dội tường = phản xạ theo pháp tuyến + lệch ngẫu nhiên ±12°** (người dùng chốt "phản xạ thật + lệch nhẹ"). Đạn sống tối đa **5 lần dội hoặc 4 giây** rồi tan.
    - Đạn người chơi: tối đa **3 viên** cùng lúc trên màn, hồi 0,35 s giữa 2 phát. **Viên đạn vừa bắn không trúng chính mình trong 0,15 s đầu** (tránh tự trúng khi đứng sát tường).
    - Đạn chạm đạn: cả hai tan (bắn chặn đạn được).
    - **Đạn địch không hại xe địch** (người dùng 2026-12-17: tránh địch tự bắn chết nhau, không cần lái cũng thắng): đạn địch bay xuyên qua xe địch, chỉ hại người chơi. Chỉ đạn của người chơi mới hạ được xe địch.
    - **Bóng đêm** (người dùng 2026-12-17) [chi tiết: Đề xuất]: từ mê cung 4, mê cung bị bóng đêm phủ ~2/3 (chỉ sáng vùng quanh chỗ xuất phát, ~1/3). Xe người chơi đi tới đâu sáng tới đó (bán kính ~1,5 ô, mép mờ) và **giữ sáng luôn**. Trong bóng đêm vẫn thấy: đạn (phát sáng), nòng nháy đỏ + dấu "!" của địch sắp bắn, viền vàng mờ của cổng. Xe địch trong bóng đêm bị che hẳn. Hạ hết địch → bóng đêm tan hết. Cách vẽ: lưới ô sương (mỗi ô 1 độ mờ, giảm dần khi lộ ra), không cần shader.
    - Tường gạch (người dùng 2026-12-17, thay khối đá; **đã code**: ~22% tường bên trong ở mê cung số chẵn từ 2): một số đoạn tường xây bằng gạch đỏ, **2 phát sập** (phát 1 nứt), để lại gạch vụn (đi qua được) → mở lối mới cho cả người chơi và địch. Viên làm sập tường thì tan, không dội.
    - Tường động: đoạn tường thép **trượt** qua lại giữa 2 ô hoặc **xoay** 90° quanh một chốt (như cửa quay), nhịp 2–3 s, có đèn vàng nháy 0,5 s trước khi chạy. Không bao giờ chặn kín đường tới cổng; tường động gặp xe thì dừng lại chờ (không đè xe).

### Xe địch

| # | Tên [Đề xuất] | Từ mê cung | Máu | Hành vi |
|---|---|---|---|---|
| 1 | Xe Thường | 1 | 1 | đi tuần hoặc truy đuổi; thấy người chơi trong tầm thẳng → quay nòng, **nòng nháy đỏ 0,5 s** rồi bắn |
| 2 | Xe Trinh Sát | 2 | 1 | nhanh gấp 1,5, bắn chậm, hay đổi hướng |
| 3 | Xe Pháo | 4 | 1 | đứng gác một chỗ (không tuần, không đuổi), tháp xoay, bắn đạn **có tính 1 lần dội** tới người chơi |
| 4 | Xe Giáp | 6 | 2 | chậm, phát 1 bay lớp giáp (vệt sơn), luôn truy đuổi |

Mọi phát bắn của địch đều báo trước (nòng nháy đỏ + chấm "!" trên xe).

**Luật bắn của địch** [Đề xuất 2026-12-17, chỉnh khi chơi thử]:
- Chỉ bắn khi **thấy** người chơi: đường thẳng không bị tường chắn, trong tầm ~5 ô (Xe Pháo: tính thêm đường có 1 lần dội). Không thấy thì không bắn bừa.
- Thấy lần đầu: **phản ứng 0,6 s** → **báo trước 0,5 s** (nòng đỏ + "!") → bắn. Người chơi luôn có ~1,1 s để núp.
- **Nạp đạn** (từ lúc bắn tới lần báo trước kế tiếp), cộng ngẫu nhiên ±0,3 s để các xe không bắn cùng nhịp:

| Xe | Nạp đạn | Viên tối đa trên màn | Độ lệch ngắm |
|---|---|---|---|
| Xe Thường | 1,8 s | 1 | ±6° (đi tuần) / ±3° (truy đuổi) |
| Trinh Sát | 2,6 s | 1 | ±8° |
| Xe Pháo | 2,2 s | 1 | ±2°, biết bắn dội 1 lần |
| Xe Giáp | 2,0 s | 2 | ±3° |

  → một xe đang thấy bạn bắn khoảng **2,3–3,1 s một viên** (nạp + báo trước).
- Toàn màn tối đa **5 viên đạn địch** cùng lúc (người dùng 2026-12-19, trước 4). Đạn địch cũng dội tường (±12°), tan sau 5 lần dội hoặc 4 s.
- Tăng khó: nạp đạn −5% mỗi mê cung, trần −40% (Xe Thường nhanh nhất ~1,1 s); thời gian báo trước không bao giờ dưới 0,35 s.

**Xe cuối** (người dùng 2026-12-17): khi chỉ còn 1 xe, xe đó chuyển sang truy đuổi + chữ "XE CUỐI!" (khỏi đi tìm).

**Đi tuần / truy đuổi** (người dùng 2026-12-17): mỗi mê cung chia đôi số xe di chuyển được, **một nửa đi tuần** (đi ngẫu nhiên theo hành lang; thấy người chơi thì đuổi, mất dấu 3 s thì tuần tiếp), **một nửa truy đuổi** (tìm đường BFS tới chỗ người chơi, cập nhật mỗi 0,5 s, giữ khoảng cách ≥ 1,5 ô để bắn chứ không lao vào). Số lẻ thì phần dư là đi tuần. Xe Giáp luôn truy đuổi, Xe Pháo đứng gác.

## D. Độ khó

23. Tăng theo **số mê cung đã qua**.
24. Bảng [Đề xuất, chỉnh sau khi chơi thử]:

| Mê cung | Kiểu | Lưới (ô trên iPhone 390 pt) | Số xe địch | Bóng đêm | Ghi chú |
|---|---|---|---|---|---|
| 1 | Tĩnh | **4×6** (nhỏ, chơi ~20 s; người dùng 2026-12-17) | **2** (Thường) | không | có đường ngắm (chưa code) |
| 2 | **Tường gạch** (người dùng 2026-12-17: gạch từ mê cung 2) | 5×7 | 3 (+Trinh Sát) | không | |
| 3 | Tĩnh | 5×7 | 3 | không | |
| 4 | Tường gạch | 6×8 | 4 (+Pháo, chưa code) | có (chưa code) | |
| 5 | Tĩnh (sau: tường động) | 6×8 | 4 | có | |
| 6–9 | tĩnh / tường gạch xen kẽ (sau: thêm tường động) | 7×9 | 4 (+Giáp, chưa code) | có | |
| 10+ | như trên | **8×11 (trần)** | 4–5 | có | thêm vòng lặp; địch bắn nhanh +5%/mê cung, trần +40% |

**Cỡ xe theo cỡ ô** (người dùng 2026-12-17): lưới càng lớn thì xe càng nhỏ (xe ≈ 60% bề ngang ô); tốc độ xe, tốc độ đạn, cỡ đạn cũng tính theo ô để độ khó đều. Trần 8×11 (xe ~27 pt) để còn nhìn rõ và lái được; quá trần thì tăng khó bằng cấu trúc mê cung, kiểu tường và xe địch, không thu nhỏ thêm.

25. Tăng theo bậc; đầu mỗi mê cung có ~2 s "thả xe" để thở. Không có đồng hồ.
26. Mục tiêu: người mới qua mê cung 2 sau ~3 ván; điểm thường ~20–35; người giỏi 80+.
27. "Suýt nữa": mọi phát bắn địch báo trước; đạn mình có màu khác đạn địch; khi chết hiện **đường bay của viên đạn trúng mình** mờ 1 s (người chơi thấy mình bị dội vào thế nào).
28. Hướng dẫn lần đầu: màn "Cách chơi" (nút dấu hỏi) 3 thẻ: kéo để lái · chạm để bắn · đạn dội tường, cẩn thận đạn của mình.

## E. Nhận diện (Core)

- E1 màu chính `#6E8B3D`.
- E2 icon (**đã có 2026-12-17**): xe tăng vàng nghiêng, đạn dội vào bức tường bê tông (tia sáng chỗ dội), nền trong suốt.
- E3 ảnh bìa 3:2 (**đã có 2026-12-17**): mê cung nền cát, xe vàng bắn dội tường hạ 1 xe đỏ (vụ nổ), 1 xe đỏ đang nháy "!", tường gạch, chữ "TĂNG / MÊ CUNG" Black Ops One. Nguồn: `art-src/game-16/gen.py` (cần rsvg-convert + font Black Ops One).

## F. Hình trong game

Vẽ bằng Graphics: xe (thân, xích, tháp, nòng), đạn, tường, tường gạch (3 mức: nguyên/nứt/gạch vụn), tường thép động, cổng (đóng/mở), vệt sơn, khói, cờ trắng, chữ nổi "+1", "DỘI HAY!".

### Nhân vật mở bằng QC (bắt buộc, CLAUDE.md mục 6) [Đề xuất]

Mẫu xe người chơi (chỉ khác hình): **Tăng Vàng** (mở sẵn) · **Tăng Rằn Ri** (mở sẵn) · **Tăng Tuyết** (trắng xám, 1 QC) · **Tăng Đêm** (đen, đèn xanh, 1 QC). Mỗi ván bốc ngẫu nhiên trong các mẫu đã mở; lưu trong storage của game.

## G. Âm thanh (tự tổng hợp `art-src/game-16/sfx.py`)

**Nhạc nền** (người dùng 2026-12-17): 1 bài lặp 16 s, nhịp hành quân 120 bpm, Rê thứ (trống snare + bass + giai điệu pulse), tự tổng hợp (`sounds/music.wav`). Phát ở màn bắt đầu, màn Cách chơi và trong ván; dừng khi tạm dừng, khi bị hạ, ở màn kết quả, và khi tắt công tắc Nhạc nền của Core. Âm lượng 0,32.

**Hiệu ứng**: 
bắn "pụp" · đạn dội tường "tinh" (cao độ ngẫu nhiên nhẹ) · gạch nứt / tường gạch sập · tường động chạy "rè rè" · địch nạp đạn (tiếng bíp ngắn khi nòng nháy đỏ) · địch bị hạ (tiếng nổ `boom`) · mình trúng · cổng mở (chuông + rào kéo) · kỷ lục mới.

## H. Màn hình & chữ

35. Màn bắt đầu (tên game, kỷ lục, hàng nhân vật, Chơi, Cách chơi) → Cách chơi → Chơi → Kết quả (Chơi lại / Về bản đồ, theo bố cục chung).
36. Trong ván (người dùng 2026-12-17: **bỏ chữ "MÊ CUNG n"**, cả trên HUD lẫn chữ to khi vào mê cung mới): giữa trên = **số xe địch còn lại + 1 icon xe tăng đỏ** (vd "3 🛡"), số nảy lên khi hạ 1 xe; phải trên = điểm + thanh máu; **không ghi kiểu mê cung / bối cảnh** (người dùng 2026-12-17 bỏ dòng "TĨNH · SA BÀN CÁT"); ô vật phẩm đang chạy (sau). Chữ giữa màn chỉ còn "CỔNG MỞ!". Không có đồng hồ.
37. Chữ song ngữ (namespace `game-16`) [Đề xuất]:

| Khóa | VI | EN |
|---|---|---|
| `title` | TĂNG MÊ CUNG | MAZE TANKS |
| `start.play` | Chơi | Play |
| `start.how` | Cách chơi | How to play |
| `hud.maze` | Mê cung {n} | Maze {n} |
| `msg.go` | ĐI! | GO! |
| `msg.gateOpen` | CỔNG MỞ! | GATE OPEN! |
| `msg.clean` | SẠCH SẼ! | FLAWLESS! |
| `hud.fog` | BÓNG ĐÊM | DARKNESS |
| `item.heal / shield / triple / lamp / radar` | Sửa Xe / Khiên / Đạn Ba / Đèn Pha / Radar | Repair / Shield / Triple Shot / Floodlight / Radar |
| `msg.bank` | DỘI HAY! | NICE BANK! |
| `msg.double` | MỘT ĂN HAI! | DOUBLE! |
| `how.1` | Kéo bên trái để lái | Drag left side to drive |
| `how.2` | Chạm nút để bắn | Tap the button to fire |
| `how.3` | Đạn dội tường — cẩn thận đạn của chính bạn! | Shots bounce — watch out for your own! |
| `maze.static / brick / moving` | Tĩnh / Tường gạch / Tường động | Classic / Bricks / Shifting |

## I. Gắn với Core

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **100 điểm Lái Xee**; đạt **50 điểm** ở game này → mở Né Gai.
40. Lưu trên máy: đã xem hướng dẫn, nhân vật đã mở.
41. Không cần lệnh GameHost mới (dùng `requestRewardedAd` sẵn có).

## J. Phạm vi

42. **Bước 1 (MVP)**: mê cung tĩnh sinh ngẫu nhiên, cần lái + nút bắn, đạn dội (kể cả trúng mình, đạn địch không hại địch), Xe Thường + Xe Trinh Sát (đi tuần / truy đuổi), thanh máu, cổng mở → mê cung kế, điểm, thua.
    **Bước 2**: bóng đêm, vật phẩm, mê cung tường gạch + tường động, Xe Pháo + Xe Giáp, độ khó theo bảng.
    **Bước 3**: màn bắt đầu/kết quả/cách chơi, nhân vật QC, âm thanh, icon + ảnh bìa, catalog.
43. Để sau: Đạn Xuyên (xuyên tường gạch), thêm vật phẩm khác.
44. Kỹ thuật: va chạm đạn–tường bằng tính toán trên lưới ô (nhanh, chính xác, không lọt tường khi đạn nhanh: chia bước nhỏ); địch tìm đường bằng BFS trên lưới.

## Lệnh thử (dự kiến) — tiền tố `?tm…`

Đã có (bước 1): `?tmMaze=N` (bắt đầu ở mê cung N, thử lưới lớn) · `?tmEnemies=N` (số xe địch mỗi mê cung) · `?tmGod=1` (không mất máu). Sẽ thêm: `?tmType=static|brick|moving` · `?tmFog=0|1`. Phím: WASD / mũi tên lái, Space bắn. Âm thanh: `art-src/game-16/sfx.py`.

### Cập nhật 2026-12-19 (người dùng, sau khi chơi thử)
- **Đạn Ba** sửa lỗi: 3 viên cùng xuất phát nên tự triệt tiêu nhau (luật đạn chạm đạn) → nay 3 viên cùng 1 lượt bắn không triệt tiêu nhau.
- **Khiên không hiện chữ đếm giây** (chỉ vòng khiên nhấp nháy 2 s cuối). Chip "ĐẠN BA ×n" giữ.
- **Đạn của người chơi sống 7 s**, dội không giới hạn ("tạo ra sự hỗn loạn"); bay ra ngoài qua cổng thì tan. Giới hạn lượt bắn trên màn tăng 3 → **5** [Đề xuất của Claude, vì đạn sống lâu hơn]. Đạn địch giữ 4 s / 5 lần dội.
- **Chỉ dẫn ra cổng**: cổng mở sáng nhấp nháy + 2 mũi tên hướng ra ngoài; mũi tên vàng cạnh xe chỉ ô kế tiếp trên đường ngắn nhất tới cổng.
- **Cổng đóng sau 10 s**: chip "CỔNG ĐÓNG SAU n s" (đỏ 3 s cuối, tiếng bíp); hết giờ chưa ra → cổng đóng, "CỔNG ĐÓNG! ĐỢT MỚI", một đợt xe địch mới rơi xuống (cùng số lượng, xa người chơi, không nhìn thấy ngay); hạ hết thì cổng mở lại 10 s. Điểm đợt mới tính như thường → ở lại để kiếm thêm điểm, đổi lại rủi ro.
- **HUD dưới** (người dùng 2026-12-19): bỏ chữ "KÉO Ở ĐÂU CŨNG LÁI ĐƯỢC" và "CHẠM NHANH ĐỂ BẮN"; dải dưới cùng = chip Đạn Ba (**icon hộp Đạn Ba + "×n"**) và vạch đạn bên dưới. Chip **"CỔNG ĐÓNG SAU n s" nằm bên trái cổng**, cùng hàng ngay trên mê cung (cổng luôn ở giữa; không che mũi tên ra cổng).
- **Số xe địch mỗi mê cung** (người dùng 2026-12-19; cũng là số xe của mỗi đợt mới khi cổng đóng):

| Mê cung | Số xe | Trinh Sát [Đề xuất: ~1/3] | Truy đuổi / đi tuần |
|---|---|---|---|
| 1 | 2 | 0 | 1 / 1 |
| 2–3 | 5 | 1 | 2 / 3 |
| 4–5 | 6 | 2 | 3 / 3 |
| 6–9 | 8 | 2 | 4 / 4 |
| 10+ | ngẫu nhiên 9–11 | 3 | một nửa / phần còn lại |

  Bảng "Độ khó" ở mục D (cột Số xe địch) đã cũ, theo bảng này. Toàn màn tối đa **5** viên đạn địch cùng lúc (người dùng 2026-12-19, trước 4).
- **Bóng đêm đã code** (người dùng 2026-12-19: **bắt đầu từ mê cung 5**, thiết kế cũ ghi 4): ~1/3 ô quanh chỗ xuất phát sáng sẵn, còn lại tối; xe đi tới đâu sáng tới đó (bán kính 1,5 ô), chỗ đã sáng giữ sáng; **bóng tối đen kín 100%** (người dùng 2026-12-19: không nhìn xuyên được); trong tối vẫn thấy đạn, nòng đỏ + "!" của địch, viền cổng, vụ nổ; xe địch bị che; cổng mở → bóng đêm tan. **Đèn Pha** (bán kính ×3 trong 10 s) và **Radar** (lộ mọi xe địch 5 s) chỉ rơi ở mê cung còn bóng đêm. Lệnh thử `?tmFog=0|1`.
- **Hàng chọn xe đã code** (CLAUDE.md quy ước 6): màn bắt đầu có 4 xe — Vàng, Rằn Ri (mở sẵn), Tuyết, Đêm (khóa: mờ + ổ khóa + "Xem QC"); chạm xe khóa → `requestRewardedAd`; xem hết → mở vĩnh viễn (storage `skins`) và dùng ngay ván đó. Mỗi ván bốc ngẫu nhiên trong các xe đã mở (vòng vàng = xe ván này). Lệnh thử `?tmSkin=vang|ranri|tuyet|dem`.
- **Xe Giáp đã code** (người dùng 2026-12-20: **từ mê cung 5, tối đa 2 xe mỗi mê cung**; Claude chia: 1 xe ở mê cung 5–6, 2 xe từ mê cung 7; thay chỗ Xe Thường, tổng số xe giữ nguyên): 2 máu, **thanh máu 2 khúc trên đầu xe** (trong bóng tối bị che, trừ khi đã trúng hoặc đang có Radar); tấm giáp xám 2 bên hông. Trúng phát 1: tia lửa + 2 tấm giáp văng, chữ "VỠ GIÁP!", xe khựng 0,5 s, miễn trúng 0,3 s (một viên dội không tính 2 lần). Phát 2: nổ, +2 điểm (+1 nếu đạn dội). Chạy 1,1 ô/s (chậm), luôn truy đuổi, nạp 2,0 s, 2 viên trên màn, đạn −35 máu.

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `selected` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng.
- **Tốc độ xe người chơi** (2026-12-27): giảm 10%, còn 1,98 ô/s (`T.playerSpeed`); tốc độ xoay nòng/thân giữ nguyên.
