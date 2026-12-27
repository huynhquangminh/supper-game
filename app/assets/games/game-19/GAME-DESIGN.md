# Game 19 — Xạ Thủ (Sharpshooter)

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Ý tưởng và thiết kế **người dùng duyệt 2026-12-26**.
> Dòng **[Đề xuất]** = Claude tự chọn, chỉnh sau khi chơi thử. Không có dấu là người dùng đã chốt.
> Canvas thiết kế: https://claude.ai/artifact/GgdAWsVoMsweK4bveJygLV (Màn chơi, ngã ba, đánh trùm bấm chơi thử được · Màn bắt đầu · Kết quả · Bối cảnh · Một lượt bắn · Điểm và độ khó · Nhân vật · Kẻ địch · 9 trùm · Vũ khí · Tia ngắm và quán tính · Ngã ba).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-19` |
| Vị trí | **Thứ 5 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-19`) |
| Tên VI / EN | **Xạ Thủ** / **Sharpshooter** |
| Trạng thái | **Bước 1 đã code 2026-12-26**, chờ chơi thử |
| Code | `scripts/XaThu.ts` (game) · `scripts/Rules.ts` (luật: cầu thang, kẻ địch, đường đạn; không dùng `cc`, chạy thử được bằng Node) · `scripts/Art.ts` (hình vẽ) |
| Lệnh thử | `?xtGod=1` (trượt không chết) · `?xtFloor=N` (bắt đầu ở tầng N) · `?xtScore=N` (bắt đầu với N điểm, để thử tốc độ tia) · `?xtAt=boss\|duo` (vào thẳng trùm / ngã ba) · `?xtGen=gun\|bow\|nin` · `?xtHero=cap\|coi\|non\|san\|ninja\|band`  · `?xtArm=spear\|shotgun\|…` (vũ khí của người chơi). Bàn phím: phím cách = bắn |

## A. Ý tưởng & thể loại

1. Leo cầu thang trái phải luân phiên, mỗi tầng có một kẻ địch. Tia ngắm tự quét từ dưới lên, chạm đúng lúc để bắn trúng.
2. Canh thời điểm, chơi vô tận.
3. Cảm xúc: một phát ăn ngay; trượt là do mình bấm lệch một nhịp.
4. Chỉ dùng lối chơi canh góc bắn nói chung; **tên, hình, âm thanh tự làm**.
5. Điểm riêng: 3 thể loại (hiện đại, cổ trang, Nhật Bản) khác nhau cả vũ khí, kẻ địch, trùm, bối cảnh, âm thanh; đạn có quán tính.

**Không bạo lực**: trúng là vỡ thành mảnh vuông nhỏ như đồ chơi, không máu.

## B. Bối cảnh & hình ảnh

6–8. **3 thể loại, người chơi tự chọn**:

| | Hiện đại (`gun`) | Cổ trang (`bow`) | Nhật Bản (`nin`) |
|---|---|---|---|
| Vũ khí | súng lục giảm thanh, cò xoay, AK, bắn tỉa, **shotgun** (2026-12-27) | cung tên, nỏ, **lao** (2026-12-27) | phi tiêu 4 cánh, phi tiêu 6 cánh, dao kunai |
| Kẻ địch | kính đen, dây đạn | lông vũ, ống tên sau lưng | bịt mặt, đeo kiếm |
| 3 trùm | Ông Trùm, Đặc Nhiệm, Cao Bồi | Tướng Quân, Sơn Tặc, Quan Lớn | Samurai, Mặt Quỷ, Trưởng Lão |
| Tường | nhà cao tầng, cửa sổ sáng đèn | tường thành gạch, lá rơi | hoa văn sóng, cánh hoa anh đào bay |
| Mở | có sẵn | QC có thưởng | QC có thưởng |

Hạ trùm xong thì **đổi màu** bối cảnh (3 bộ màu mỗi thể loại, `THEMES` trong `Art.ts`).

10. Hình khối phẳng, không viền: **thân vuông, đầu tròn luôn trắng**. Vũ khí có viền trắng mảnh để nổi trên mọi nền.
11. Màu: **màu chính `#8A3FA0`** [Đề xuất] · nền tối `#1B1030` · vàng `#FFD23F` · đỏ `#FF4D5E` / `#FF6B74` · thẻ `#4A2A6B` · mực `#14101F`. **Bộ 12 màu thân địch**: `#FF4D5E #FF9130 #FFD23F #C6E83A #3DDC84 #23D5C3 #3EC6FF #5B8CFF #A07CFF #FF7AC6 #C98A5B #A9B8D0`.
12. **Font** (theo canvas, SIL OFL, đủ dấu tiếng Việt, bản cắt Latin + Việt, tên PostScript riêng): **Unbounded 800** (tên game 58, điểm 52 / 84, chữ khen 36, nút 19–24) · **Plus Jakarta Sans 700** (nhãn 14–17, nút phụ) · **Plus Jakarta Sans 600** (chữ thường 15–16).

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (tia chưa quét; cú chạm bắt đầu không bắn). Code: `showWait` / `endWait`.

13. Tia quét lên → chạm để bắn → trúng thì địch vỡ, nhân vật nhảy từng bậc lên chỗ địch, quay lại → tầng mới.
14. **Chạm bất kỳ đâu** để bắn, một tay. **Tia lên hết tầm mà chưa chạm thì tự bắn.**
    - Tia ngắm: cung vạch chia độ, tia quét tới đâu vạch sáng tới đó; **một tia mỏng dừng ngay trước cung**, không kéo tới kẻ địch, không có tâm dấu +. Màu đổi trắng → vàng → đỏ. Quét từ −20° tới 65°.
    - **Quán tính**: tia đang đi lên nên đạn bay cao hơn hướng tia lúc bấm, lệch = tốc độ quét × 0,055 giây [con số Đề xuất]. Trúng thân hay đầu tính theo đường đạn thật; đạn hướng vào đầu mà sượt góc thân trước vẫn là trúng đầu.
15. Dọc. Nút tạm dừng của Core đè góc trên trái.
16. Màn bắt đầu → Chơi → (lần đầu) Cách chơi → tầng 1.
17. **1 mạng: trượt một phát là kẻ địch bắn lại, hết ván.**
18. [Đề xuất] Người mới 30–60 giây, người giỏi 3–5 phút.
19. **Điểm** [Đề xuất]:

| Phát bắn | Điểm |
|---|---|
| Trúng thân | +1 |
| Trúng đầu | +2, trúng đầu liên tiếp +3, +4, tối đa +5 |
| Hạ trùm | thêm +5 |

   Trúng đầu hiện lần lượt "QUÁ ĐỈNH!", "QUÁ GIỎI!", "CHÍNH XÁCCCCC!" + quay chậm một nhịp.
20. Không có vật phẩm.
21. **Ngẫu nhiên**: màu, chiều cao, vũ khí, chỗ đứng của địch; vũ khí của người chơi (**bốc một lần lúc vào ván, giữ nguyên cả ván**, người dùng 2026-12-26); số bậc và độ cao cầu thang. Thử 18.000 tầng bằng máy: tên địch nào cũng bắn trúng được.

### Kẻ địch

| Loại | Xuất hiện [Đề xuất] | Cách hạ |
|---|---|---|
| Lính Thường | từ đầu | 1 phát; thân cao 24–66 (trước khi thu nhỏ) |
| Tí Hon | từ tầng 3 | 1 phát, cỡ 0,72 so với Lính Thường |
| Mũ Sắt | từ tầng 5 | phát đầu tiên vào đầu chỉ văng mũ, bắn thân hạ ngay |
| **Trùm** | **sau 5–8 địch thường** | trúng 3 phát, trùm sau 4, từ trùm thứ ba 5 [số phát Đề xuất]; trúng đâu cũng mất 1 máu, trúng đầu được nhiều điểm hơn |

- **Trùm trúng đạn mà chưa gục thì chạy lên tầng trên, người chơi leo đuổi theo** (người dùng 2026-12-26: đứng yên bắn thì nhàm); mỗi phát trúng là một tầng.
- **Kích thước** (người dùng 2026-12-26: đang to nên dễ): người chơi và địch **nhỏ hơn 15%** so với canvas; trùm cỡ trung bình, 1,0 (trước 1,4), **trúng phát đầu tiên thì tự nhỏ đi 20%** (một lần, còn 0,8). `SIZE`, `SIZE_SMALL`, `SIZE_BOSS` trong `Rules.ts`. Canvas chưa vẽ lại theo cỡ mới.
- **Bắn trượt**: trên đầu kẻ địch hiện "hehe" / "haha" / "kaka" (người dùng 2026-12-27); ở ngã ba cả hai tên cùng cười, mỗi tên một kiểu.
- Shotgun bắn ra chùm đạn nhưng chỉ để nhìn: vẫn tính một phát, một đường đạn như súng khác [Đề xuất].
- Mũ Sắt văng mũ mà chưa gục thì được bắn tiếp, không bị bắn lại.
- **Ngã ba**: sau 4–8 địch thường. Người chơi đứng giữa, hai bên hai kẻ địch; hạ một bên thì tự xoay qua, tia quét lại từ đầu; hạ cả hai thì leo tiếp. Tính là 2 địch khi đếm tới trùm.

## D. Độ khó

23–25. Tăng theo **điểm** (người dùng 2026-12-26, thay cách tính theo tầng): tốc độ tia 48°/giây, **cứ mỗi 10 điểm nhanh thêm 5%, tối đa thêm 20%** (người dùng): từ 40 điểm trở đi giữ 57,6°/giây. Tia càng nhanh đạn càng trôi: 2,6° → 3,2°.
26. [Đề xuất] Người mới 10–20 điểm, bình thường 30–60, giỏi 120+.
28. Màn "Cách chơi" 5 dòng ở lần đầu; dòng gợi ý "Chạm để bắn" tới phát bắn đầu tiên.

## E. Nhận diện game

| # | Mục | Trả lời |
|---|---|---|
| E1 | Màu chính | `#8A3FA0` [Đề xuất] |
| E2 | Icon | nhân vật Lưỡi Trai ngắm lên kẻ địch trên cầu thang |
| E3 | Ảnh bìa | 3 khung hiện đại / cổ trang / Nhật Bản, chữ "XẠ THỦ" |

Nguồn: `art-src/game-19/gen.py`, hình lấy từ chính `Art.ts` qua `export-sprites.js`.

## F. Hình ảnh trong game

Vẽ bằng Graphics (`Art.ts`), mỗi hình vẽ một lần vào node riêng rồi chỉ di chuyển / xoay. Mỗi đoạn thang có 2 lớp: màu (vẽ lại khi đổi màu) và hoa văn (vẽ một lần). Đã chạy trên Preview 2026-12-26: cả 3 thể loại tới tầng 22, trung bình 2–3 ms mỗi khung hình.

## G. Âm thanh

Tự tổng hợp bằng `art-src/game-19/sfx.py` (cần numpy), **tách riêng 3 thể loại** (người dùng):

| | Hiện đại `gun_` | Cổ trang `bow_` | Nhật Bản `nin_` |
|---|---|---|---|
| Vào trận `start` | lên đạn + hợp âm điện tử | 3 hồi trống, chiêng, vuốt đàn tranh | phách gỗ, taiko, koto, sáo trúc |
| Bắn | `shot_pistol` `shot_revolver` `shot_ak` `shot_sniper` `shot_shotgun` | `shot_bow` `shot_crossbow` `shot_spear` | `shot_star` `shot_kunai` |
| Trúng thân / đầu | vỡ giòn / + chuông | gỗ, trống / + vuốt đàn tranh | chém, phách / + koto |
| Trùm ra / hạ trùm | hợp âm đe dọa / kèn điện tử | trống dồn, chiêng / vuốt đàn + chiêng | taiko dồn, sáo / koto + taiko |
| Nhạc nền `music` | bass + trống điện tử, 112 nhịp/phút, 17 s | đàn tranh + sáo + trống cái, 92 nhịp, 21 s | koto + sáo shakuhachi + taiko, 100 nhịp, 19 s |

Dùng chung: button, step (nhảy bậc), helmet, miss, lose, unlock. Đổi thể loại ở màn bắt đầu thì nhạc đổi theo và phát tiếng vào trận.

## H. Màn hình & chữ

35. Màn bắt đầu (tên, kỷ lục, **chọn thể loại**, **chọn nhân vật**, Chơi, Cách chơi) → Cách chơi (lần đầu) → Chơi → Kết quả → Chơi lại / Về bản đồ.
36. Trong ván: điểm + "Kỷ lục n" ở giữa phía trên.
37. Chữ song ngữ: bảng `STRINGS` trong `XaThu.ts`.

## Nhân vật mở bằng QC

Nhân vật và thể loại **chọn riêng nhau**. Chạm = chọn, dùng ngay và giữ cho các ván sau. Khóa trong `ctx.storage`: `heroes`, `heroSel`, `genres`, `genreSel`.

| Nhân vật | Mở |
|---|---|
| **Lưỡi Trai** · Cap, **Nón Cối** · Helmet (có cờ Việt Nam) | Có sẵn |
| **Nón Lá** · Leaf Hat, **Thợ Săn** · Hunter, **Ninja** · Ninja, **Băng Đô** · Headband | QC có thưởng |

## I. Gắn với Core / GameHost

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **45 điểm Soi Màu** (2026-12-27, trước 30); đạt **55 điểm** ở game này → mở Ghép Tranh (2026-12-27, trước 50).
39. Gửi kèm: số phát bắn, tầng, số phát trúng đầu, số trùm đã hạ.
40. Lưu trên máy: thể loại / nhân vật đã mở và đang chọn, đã xem cách chơi.
41. Không cần lệnh GameHost mới.

## J. Phạm vi

42. **Bước 1 (đã code)**: toàn bộ luật chơi, 3 thể loại, 9 trùm, 6 nhân vật + QC, âm thanh, nhạc nền, icon + ảnh bìa, các màn hình.
43. Để sau: chỉnh số liệu sau khi chơi thử; đo khung hình trên iPhone.
