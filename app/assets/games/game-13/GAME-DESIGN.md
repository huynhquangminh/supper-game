# GAME-DESIGN — game-13 · Đu Dây
> **Tên chốt (người dùng 2026-12-15): Đu Dây · Roof Swing**. Nơi khác trong file có thể còn tên cũ.

> Thiết kế người dùng duyệt 2026-11-28: canvas https://claude.ai/artifact/YGYLG3CTgYTRGTNxhWSziF
> (bảng Màn chơi · Độ dài dây → kết quả · Luật · Font · Màu · Nền phố · Nhân vật).
> **[ND]** = người dùng đã chốt · **[Đề xuất]** = Claude đề xuất, chỉnh sau khi chơi thử.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-13` (bundle `game-13`, namespace dịch `game-13`) |
| Vị trí | Game 13 |
| Tên VI | **Đu Dây** **[ND 2026-11-28]** |
| Tên EN | Rope Swing **[Đề xuất, tạm]** |
| Trạng thái | Bước 1 đã code 2026-11-28 |

## A. Ý tưởng

1. **Ý tưởng** → Cậu bé thợ cạo ống khói đu dây móc từ đỉnh cột điện để nhảy qua các mái nhà phố cổ châu Âu. **Chạm giữ để dây dài ra, thả tay để đu.** Dây vừa thì đáp lên mái; ngắn quá thì không đủ đà, rớt xuống phố; dài quá thì vòng đu thấp, đâm vào tường. **[ND]**
2. **Thể loại** → Canh lực (giữ – thả), vật lý con lắc, vô tận.
3. **Cảm xúc** → "Cay cú": chỉ chênh vài phần mười giây giữ tay là rớt hay đâm tường.
4. **Tham khảo** → Thể loại đu dây qua mái nhà nói chung. **Không** dùng Người Nhện hay bất kỳ nhân vật, tên, hình của game/phim khác. Nhân vật và hình ảnh tự thiết kế.
5. **Điểm đặc biệt** → Độ dài dây = độ sâu cú đu; có "vùng vừa đủ" hẹp dần.

## B. Bối cảnh & phong cách

6. **Bối cảnh** → Mái nhà phố cổ châu Âu thế kỷ trước, cột điện cao hơn mái nhà. **[ND]**
7. **Nhân vật** — mỗi ván **bốc ngẫu nhiên 1 trong 4** (chỉ khác hình, lối chơi giống nhau) **[ND 2026-11-28: duyệt bảng Nhân vật]**:
   | Mã | Tên | Hình |
   |---|---|---|
   | `boy` | Cậu bé ống khói (nhân vật gốc) | mũ chóp đen, áo khoác than, khăn đỏ, má lấm bồ hóng, chổi cọ sau lưng |
   | `girl` | Cô bé thắp đèn | tóc tết, mũ nồi xanh, áo xanh lá, khăn vàng; móc nằm trên sào thắp đèn có ngọn lửa |
   | `news` | Cậu bé bán báo | mũ lưỡi trai dẹt, áo sơ mi + gi-lê dây đeo, tàn nhang, túi báo đeo chéo |
   | `cat` | Mèo đen mái nhà | đứng hai chân, kính phi công trên trán, khăn tím, đuôi cong |
8. **Nền** — **6 nền phố**, vào ván bốc ngẫu nhiên 1, **cứ 25 mái đổi sang nền khác** (khói ống khói phủ màn hình để chuyển cảnh) **[ND duyệt bảng Nền phố]**:
   | # | Nền | Nét riêng |
   |---|---|---|
   | 1 | Hoàng hôn mái ngói | trời tím → cam, mặt trời, mái ngói đỏ |
   | 2 | Đêm sương mù | rừng ống khói, tháp đồng hồ, dải sương |
   | 3 | Phố kênh ban ngày | nhà hẹp cao đầu hồi bậc thang, kênh nước |
   | 4 | Sáng sớm mái kẽm | mái cong xám xanh, cửa sổ mái, mái vòm xa |
   | 5 | Đêm tuyết | mái đỏ phủ tuyết, hai tháp nhọn, dây đèn lễ hội, tuyết rơi |
   | 6 | Đêm mưa giông | mưa xiên; tia chớp thỉnh thoảng (7–14 s): chỉ bầu trời phía sau phố sáng nhẹ + vệt chớp, **không chớp trắng cả màn hình** (ND 2026-11-28 báo lỗi) |
9. **Kiểu nhà** — mỗi nhà bốc ngẫu nhiên 1 trong 6 kiểu **[ND 2026-11-28: thêm cho phố đa dạng]**; chỉ khác hình vẽ, mặt mái để đáp luôn phẳng nên luật không đổi:
   | Kiểu | Hình |
   |---|---|
   | `basic` | mái nghiêng, 1 ống khói |
   | `gable` | đầu hồi bậc thang nhô sau mái, cửa sổ hẹp cao có song giữa, không ống khói |
   | `mansard` | mái cong có cửa sổ mái, cửa sổ tầng trên nhỏ hơn |
   | `balcony` | ban công sắt dưới mỗi cửa sổ |
   | `twin` | 2 ống khói, cửa sổ tròn ở tầng trên |
   | `shop` | tầng trệt là cửa hàng: tủ kính, cửa ra vào, mái hiên vải sọc đỏ kem |
   Bề ngang, chiều cao mái và khe giữa nhà ngẫu nhiên theo bậc (mục D); màu tường/mái theo nền đang chơi.
10. **Phong cách** → Phẳng, viền đen đậm `#22201F`, nút/thẻ có cạnh dưới dày.
11. **Màu** → màu chính **đồng `#D9922E`** (màu vùng trên bản đồ), mái ngói `#C8553D`, mái đá `#4E5F73`, trời `#5E3B6E`, tường `#EFC9A0`, giấy/nút `#FFF4DC`, viền `#22201F`, đáp đúng `#2F7A4A`.
12. **Font** (Google Fonts, SIL OFL, đủ dấu tiếng Việt; bản tĩnh đã cắt còn Latin + tiếng Việt ở `fonts/` + file giấy phép):
   - **Playfair Display Black 900**: tên game "Đu Dây" (56), số điểm HUD (60), "Chuẩn!" (26), tiêu đề Cách chơi (30), "Rớt rồi!" / "Đâm tường!" (38), điểm màn kết quả (52), nút Chơi (30) / Chơi lại (22).
   - **Playfair Display Bold 700**: tagline (16), tên chip (14).
   - **Alegreya Sans ExtraBold 800**: nút phụ (18–20), nhãn "MÁI NHÀ" (15), dòng hướng dẫn (16), kỷ lục (18), chữ +1/+2 (20).
   - **Alegreya Sans Medium 500**: chữ thường, giải thích (14–16), nhãn chip (11).

## C. Lối chơi

13. **Vòng chơi** → Đứng ở mép mái → chạm giữ (dây thả dài dần từ đỉnh cột điện) → thả tay (nhảy ra, dây căng, đu như con lắc, tự buông ở cuối cú đu) → bay → đáp mái kế → chạy tới mép mái → lặp lại.
14. **Điều khiển** → Một ngón, chạm giữ ở bất kỳ đâu. Máy tính: giữ Space / ↓ / chuột.
   - Chỉ nhận chạm khi nhân vật đã đứng sẵn ở mép mái.
   - Dây dài ra với tốc độ cố định theo bậc (bảng D); chạm tới độ dài tối đa thì dừng dài thêm.
   - Thả tay: nhân vật nhảy ra (vận tốc ngang + lên nhẹ), dây tự căng khi đủ độ dài (dây ngắn hơn khoảng cách thì giật nhân vật lên).
   - **Nhà trôi (từ bậc 2, mái thứ 5) [ND 2026-11-28, sửa lại cùng ngày]**: đáp xong nhân vật vẫn chạy tới mép phải mái như bậc 1. Đứng tới mép được 0,4 s thì **cả dãy phố (nhà, cột điện, nhân vật đứng trên mái) trôi chậm đều sang trái**.
     - Nhân vật bị chở tới **mép trái màn hình** mà chưa giữ tay → bị đẩy rớt xuống khe giữa hai nhà.
     - Tới mép trái màn hình khi **đang giữ tay** → tự thả, đu với độ dài dây lúc đó **[Đề xuất, ND chưa phản đối]**.
     - Cú đu không đổi (nhà và cột trôi cùng nhau). Công bằng: mái kế chỉ được giữ nếu thời gian giữ tay cần để tới khoảng dây đáp được ≤ 90% thời gian trước khi bị chở tới mép trái. Có chữ "Nhà bắt đầu trôi!" ở mái thứ 5.
   - **Tự buông dây** khi đã qua phía trước cột và (góc dây ≥ 50° so với phương thẳng đứng **hoặc** bắt đầu đi xuống) **[Đề xuất]**.
15. **Dọc.** Nút tạm dừng của Core đè góc trên trái; điểm đặt giữa phía trên.
16. **Bắt đầu**: màn bắt đầu (Chơi / Cách chơi). Bấm Chơi → bảng Cách chơi → chạm để bắt đầu. "Chơi lại" ở màn kết quả vào thẳng ván mới.
17. **Thua** (1 mạng **[Đề xuất, ND chưa phản đối]**):
   - **Rớt xuống phố**: bay không tới mái, hoặc bay lố qua mái rơi xuống khe sau → "Rớt rồi!".
   - **Đâm tường**: thân chạm tường bên hông nhà kế khi chưa lên được mép mái → "Đâm tường!".
   - Chế độ nhà phát triển (`ctx.info.devMode`) hoặc `?ddGod=1`: không thua, nhân vật về lại mép mái cũ để thử lại.
18. **Thời lượng**: người mới 20–40 s, người giỏi 2–4 phút.
19. **Điểm**:
   | Hành động | Điểm |
   |---|---|
   | Đáp lên mái | +1 |
   | Đáp vào **vùng giữa mái** (40% bề ngang ở giữa, có vạch mờ đánh dấu) | +2 thay cho +1, chữ "Chuẩn!" |
21. **Ngẫu nhiên + công bằng**: mỗi mái kế tiếp sinh ngẫu nhiên (khe, chênh độ cao, bề ngang mái, vị trí + chiều cao cột). Trước khi đặt, game **giả lập mọi độ dài dây** có thể giữ được; chỉ nhận cách xếp có **khoảng độ dài dây cho kết quả "đáp được" ≥ cửa sổ tối thiểu** của bậc (bảng D). Không đạt thì bốc lại.
22. **Vật lý**: trọng lực 1500 U/s², dây là ràng buộc độ dài (chùng thì rơi tự do, căng thì đu tròn), gió (bậc khó) là gia tốc ngang khi bay và đu. U = bề rộng màn hình / 390.

## D. Độ khó **[Đề xuất, chỉnh sau khi chơi thử]** — theo số mái đã đáp

**Bản 2 (ND 2026-11-28: 20 điểm đầu quá dễ → tăng độ khó toàn game, bề ngang nhà giảm 30%).**

| Bậc | Mái | Khe giữa nhà (U) | Chênh độ cao mái | Bề ngang mái | Cửa sổ dây (tối thiểu – tối đa) | Tốc độ dây dài ra | Gió | Nhà trôi |
|---|---|---|---|---|---|---|---|---|
| 1 | 0–4 | 120–150 | ±50 | 112–147 | 44 – 88 | 170 U/s | không | không |
| 2 | 5–9 | 135–170 | ±75 | 98–133 | 38 – 76 | 185 | không | 25 U/s |
| 3 | 10–17 | 150–190 | ±95 | 84–119 | 32 – 64 | 200 | 25% số mái, 10–35 U/s² | 32 |
| 4 | 18–29 | 165–205 | ±115 | 74–105 | 27 – 54 | 215 | 40%, 20–55 | 38 |
| 5 | 30+ | 175–220 | ±130 | 66–95 | 22 – 44 | 230 | 55%, 30–75 | 45 |

(Thời gian đứng ở mép trước khi bị đẩy = 0,4 s + quãng từ nhân vật tới mép trái màn hình ÷ tốc độ trôi: khoảng 2–4 s ở bậc 2, 1,6–2,1 s ở bậc 5.)

- "Cửa sổ dây" = khoảng độ dài dây cho kết quả đáp được; mái nào rộng quá mức tối đa (quá dễ) bị bốc lại. Giả lập 60 mái mỗi bậc: thời gian giữ tay "vừa đủ" trung vị ~0,42 s (bậc 1) → 0,34 → 0,21 → 0,17 → ~0,14 s (bậc 5); bản 1 là 0,64 s → 0,19 s.
- Nhà đầu tiên của ván rộng 210 (bản 1: 300).
- Cột điện đứng trong khe (30–70% bề ngang khe), đỉnh cột cao hơn mái cao hơn 100–190 U.
- Gió: lá cờ nhỏ trên đỉnh cột + chữ "GIÓ" kèm mũi tên chỉ hướng.
- Để dành bước sau: ống khói chắn trên mái, dây phơi, bồ câu bay ngang.

28. **Hướng dẫn**: bảng Cách chơi (giữ = dây dài, thả = đu; 3 kết quả ngắn / vừa / dài). 3 mái đầu có dòng nhắc "Giữ để thả dây dài ra · Thả tay để đu" ở đáy màn hình.

## E. Nhận diện game

- Icon `resources/catalog/game-13/icon.png` (256, nền trong) và ảnh bìa `cover.png` (1350×900); nguồn `art-src/game-13/gen.py`.
- Màu danh mục `#D9922E`.

## G. Âm thanh (tự tổng hợp, `art-src/game-13/sfx.py`)

| File | Khi nào |
|---|---|
| `hook` | bắt đầu giữ: móc ném lên cột, kêu "cạch" |
| `reel` | lặp lại mỗi 0,1 s khi dây đang dài ra (tiếng ròng rọc lách cách) |
| `swing` | thả tay: tiếng gió vù |
| `land` | đáp mái (tiếng ngói "cộp") |
| `perfect` | "Chuẩn!" (2 nốt chuông) |
| `fall` | không còn với tới mái: tiếng huýt rơi xuống |
| `thud` | chạm mặt phố: "bịch" |
| `crash` | đâm tường: "bốp" |
| `scene` | đổi nền (khói "phù") |
| `button` | bấm nút |

## H. Màn hình

1. **Bắt đầu**: cảnh phố mờ tối, bảng tên "Đu Dây", tagline "Đu qua mái phố cổ", nhân vật lớn, thẻ "Ván này bốc được" (Nhân vật · Phố), nút Chơi (tam giác), Cách chơi (dấu hỏi), Kỷ lục.
2. **Cách chơi**: thẻ 2 bước (giữ / thả) + 3 kết quả, "CHẠM ĐỂ BẮT ĐẦU".
3. **Trong ván**: điểm (Playfair 60) + "MÁI NHÀ" giữa phía trên; cờ gió; dòng nhắc ở đáy (3 mái đầu).
4. **Kết quả** (bố cục chung của Core): HẾT VÁN, điểm lớn, số mái nhỏ, Kỷ lục mới!, Kỷ lục của bạn, dòng mở khóa, hạng, Chơi lại (mũi tên vòng), Về bản đồ (bản đồ gấp).

## I. Gắn với Core

- **Mốc mở khóa** (chỉ mốc điểm, theo `GameCatalog.ts`, ND chốt 2026-12-05; luật top 10% đã bỏ, sẽ chỉnh sau khi chơi thử): mở game này khi đạt **150 điểm Làm Toán**; đạt **25 điểm** ở game này → mở game 14 (Môtô) (người dùng 2026-12-24, trước 40).
- Tôn trọng `ctx.info.devMode` (không thua).
- Lệnh thử trên Preview: `?ddStart=N` (bắt đầu như đã đáp N mái), `?ddChar=boy|girl|news|cat`, `?ddBg=1..6`, `?ddGod=1`, `?ddGrow=` (U/s), `?ddWind=` (U/s², ép gió mọi mái).

## J. Phạm vi bước 1

Có: luật đầy đủ, 4 nhân vật, 6 nền + đổi nền, gió, âm thanh, màn bắt đầu / cách chơi / kết quả, icon + ảnh bìa.
Chưa có: ống khói chắn, dây phơi, bồ câu, nhạc nền.

## Chọn nhân vật (người dùng 2026-12-25)

Thay luật cũ "mỗi ván bốc ngẫu nhiên": **chạm mẫu đã mở ở màn bắt đầu = chọn**, áp dụng ngay cho ván này và giữ cho các ván sau (khóa `selected` trong `ctx.storage`); mở bằng QC xong thì chọn luôn; chưa chọn lần nào = mẫu đầu hàng.
