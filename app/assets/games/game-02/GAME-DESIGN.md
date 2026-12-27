# GAME-DESIGN — ColorFind (game-02)
> **Tên chốt (người dùng 2026-12-15): Soi Màu · Color Spot** (trước là "ColorFind"). Nơi khác trong file có thể còn tên cũ.

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Ý tưởng của người dùng, chốt qua trao đổi 2026-11-21.
> Ký hiệu: **[Chốt]** = người dùng đã chốt · **[Đề xuất]** = Claude đề xuất, chờ xác nhận / chỉnh khi chơi thử · `?` = chưa có.
> Phác thảo layout (bản đầu, **một số màn chưa cập nhật theo luật mới**, xem mục 11): canvas "Game màu — Phác thảo layout (hướng Nhật)" (https://claude.ai/artifact/LgPLhbesAcUMhWEkjeoHi8).

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-02` |
| Vị trí trên bản đồ | **Thứ 4 trên con phố** (người dùng 2026-12-26; mã vẫn là `game-02`) |
| Tên — Tiếng Việt | **ColorFind** [Chốt] |
| Tên — English | **ColorFind** [Chốt] |
| Tên tạm hay chính thức? | Chính thức (theo người dùng) |
| Ngày bắt đầu | 2026-11-21 |
| Trạng thái | Đang làm — **bước 1 xong (2026-11-21)**: chương 1 chơi được; **bước 2 xong (2026-11-24)**: chương 2 (`scripts/ColorFind.ts`) |

## A. Ý tưởng & thể loại

1. **Một câu**: nền hiện một màu; chạm đúng chấm tròn có màu **trùng hệt** màu nền, giữa các chấm màu gần giống. [Chốt]
2. **Thể loại**: phản xạ / tinh mắt, có đếm giờ, chơi liên tục tới khi sai. [Chốt]
3. **Cảm xúc**: "suýt nữa" — thua vì lệch rất ít, muốn chơi lại ngay.
4. **Điểm đặc biệt**: chế độ 2 nền từ cấp 8 (đổi luật giữa ván để tránh nhàm). [Chốt]

## B. Bối cảnh & phong cách hình ảnh

- **Hướng Nhật** [Chốt]: giấy washi (kem), nét mực đen, dấu mộc đỏ (hanko: 正 / 終), vòng ensō.
- **Màu nền mỗi vòng**: lấy từ bảng **màu truyền thống Nhật** (山吹 #F8B500, 浅葱 #00A3AF, 藤 #BBA1CB, 茜 #B7282E, 紺 #223A70...). Chế độ 2 dùng **cặp màu** (gợi ý: lối phối màu kasane no irome). **Không hiện tên màu** khi chơi và ở màn kết quả. [Chốt]
- **Vùng chơi là màu phẳng tuyệt đối**, không hoa văn (hoa văn làm lệch cảm nhận màu). Trang trí Nhật chỉ ở dải trên, thẻ, nút.
- **Bảng màu UI** [Đề xuất]: washi `#F3EEE3`, mực `#1B1B1B`, son đỏ `#C8372D`, vàng kintsugi `#D4A83A`.
- **Màu chính (vùng bản đồ, màn tải)** [Đề xuất]: son đỏ `#C8372D` (khác cam của Bird Jump).
- **Phông** [Đề xuất]: Noto Serif JP (chữ Hán trang trí), Noto Serif + Be Vietnam Pro (chữ Việt/Anh) — cần kiểm tra giấy phép OFL và cắt bớt ký tự khi đưa vào bundle.

## C. Lối chơi

> **"Chạm để chơi"** (người dùng 2026-12-27): sau Chơi, Cách chơi và Chơi lại, cảnh chơi đứng yên chờ chạm rồi mới bắt đầu (nền giấy trơn, chưa hiện màu và chấm để không ai soi trước). Code: `showWait` / `endWait`.

13. **Vòng chơi**: nhìn nền → tìm chấm trùng màu → chạm. Đúng → vòng tiếp ngay. [Chốt]
14. **Điều khiển**: chạm, một tay.
15. **Hướng màn hình**: **dọc** [Chốt]
16. **Bắt đầu ván**: màn bắt đầu → nút Chơi → vào vòng 1 (lần đầu có hướng dẫn ngắn).
17. **Kết thúc ván**: **chọn sai 1 chấm** hoặc **hết giờ** → thua. Không có mạng/máu. Chơi vô tận. [Chốt]
19. **Tính điểm** [Chốt]: `điểm vòng = cấp + số giây còn lại (làm tròn xuống)` [làm tròn: Đề xuất].
    - Hiện số **"+điểm"** bay lên rồi mờ dần khi qua vòng; chế độ 2 chỉ hiện khi đã chọn xong **cả 2 chấm**. [Chốt]
21. **Ngẫu nhiên**: màu nền, màu chấm nhiễu, vị trí chấm. Chấm không chồng nhau, cách mép và cách đường chia (chế độ 2) một khoảng tối thiểu.
22. **Vật lý**: không. Chỉ tween + hạt.

### Chế độ 1 — một nền (cấp 1–7) [Chốt]

Trong một cấp: số chấm giữ nguyên, **màu sát dần** mỗi vòng; lên cấp thì thêm chấm và nới độ lệch một chút (độ khó răng cưa) [Đề xuất].

| Cấp | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Số chấm | 2 | 3 | 5 | 7 | 8 | 10 | 12 |
| Số vòng | 2 | 2 | 3 | 3 | 3 | 3 | 3 |
| Thời gian/vòng | 3,0s | 3,3s | 3,6s | 4,0s | 4,4s | 4,8s | 5,2s |

Thời gian: +0,3s/cấp tới cấp 3, sau đó +0,4s/cấp — chỉnh khi chơi thử.

### Chế độ 2 — hai nền (từ cấp 8) [Chốt]

- Màn hình chia **2 vùng màu** (dọc / ngang / chéo). Mỗi vùng có 1 chấm trùng màu nền của vùng đó; **chấm của vùng nào nằm trọn trong vùng đó**.
- Chọn 2 chấm **theo thứ tự tự do**. Chấm đúng thứ nhất **vỡ ngay**, đồng hồ vẫn chạy; đúng chấm thứ hai → sang vòng. **Sai 1 chấm là thua.**
- Trước cấp 8: màn chuyển "第二章 · Chương 2" + hướng dẫn ngắn (chạm để bỏ qua) [Đề xuất].

| Cấp | Chấm | Kiểu chia | Số vòng | Thời gian |
|---|---|---|---|---|
| 8 | 2+2 | dọc | 3 | 4,0s |
| 9 | 3+3 | ngang | 3 | 4,4s |
| 10 | 4+4 | dọc/ngang ngẫu nhiên | 3 | 4,8s |
| 11 | 4+4 | chéo | 3 | 5,2s |
| 12 | 5+5 | chéo | 3 | 5,6s |
| 13 | 6+6 | ngẫu nhiên + **chấm bẫy** | 4 | 6,0s |
| 14+ | 6+6 | ngẫu nhiên + chấm bẫy | vô tận | 6,0s, màu sát dần tới mức tối thiểu |

**Chấm bẫy**: chấm trong vùng A mang đúng màu nền vùng B.

## D. Độ khó

23. Tăng theo **cấp** (số vòng mỗi cấp như bảng trên).
24. Thông số: số chấm, độ lệch màu, thời gian, kiểu chia (chế độ 2), chấm bẫy.
- **Đo độ lệch màu theo cảm nhận của mắt (OKLab / ΔE)**, không dùng HSL, để công bằng giữa các màu [Đề xuất]. Độ lệch tối thiểu cụ thể: chỉnh khi chơi thử.
- **Mù màu đỏ–lục**: chấm nhiễu nên khác chủ yếu về độ sáng / độ rực, hạn chế chỉ khác sắc đỏ–lục [Đề xuất].
26. **Mục tiêu cân bằng**: người chơi bình thường (còn ~2s mỗi vòng) đạt **50 điểm** khoảng **đầu cấp 5**:

| Cấp | Điểm/vòng (ước) | Số vòng | Cộng dồn |
|---|---|---|---|
| 1 | 3 | 2 | 6 |
| 2 | 4 | 2 | 14 |
| 3 | 5 | 3 | 29 |
| 4 | 6 | 3 | 47 |

27. **"Suýt nữa"**: khi sai, khoanh đỏ chấm đúng + đặt "Bạn chọn" cạnh "Màu nền".
28. **Hướng dẫn lần đầu**: 1 màn ảnh động ngắn (chạm để bỏ qua); thêm 1 màn khi vào chế độ 2.

## E. Nhận diện game (Core)

| # | Mục | Trả lời |
|---|---|---|
| E1 | Màu chính | `#C8372D` [Đề xuất] |
| E2 | Icon | **Hình tròn chia 5 miếng như pizza, 5 màu, 1 miếng nứt vỡ; vết nứt là đường vàng kiểu kintsugi** [Chốt]. PNG trong suốt `assets/resources/catalog/game-02/icon.png` — đã làm 2026-11-22 (`art-src/game-02/gen.py`) |
| E3 | Ảnh bìa | Đã làm 2026-11-22: nền vàng 山吹, các chấm gần màu + 1 chấm vỡ, thẻ washi "ColorFind · 色探し" + dấu 色. `assets/resources/catalog/game-02/cover.png` (1350×900), tạo bằng `art-src/game-02/gen.py` |
| E4 | Trang trí vùng bản đồ | ? (gợi ý: vài mẫu giấy màu xòe như quạt) |

## F. Hình ảnh trong game

| Nhóm | Mô tả |
|---|---|
| Chấm | Tròn, **viền mảnh 2px màu mực trong suốt ~32%** (nhạt, hòa theo màu chấm) [Chốt 2026-11-21], **bóng đổ nhẹ, ngắn, lệch xuống, giống hệt nhau ở mọi chấm** |
| Hiệu ứng đúng | **Vỡ tan thành nhiều hạt li ti màu của chấm** [Chốt]. Vì chấm trùng màu nền: hạt sáng/tối hơn ±10% xen kẽ + vài mảnh mực từ viền để nhìn thấy được; ~0,4s, chạy song song với vòng mới [Đề xuất] |
| Hiệu ứng sai | Chấm nứt + rung; khoanh đỏ chấm đúng |
| Dải trên | Cấp/vòng, điểm (khung dấu mộc đỏ), thanh thời gian (đỏ khi sắp hết) |
| Đường chia (chế độ 2) | Nét cọ mực |

ℹ️ Chừa góc trên trái (nút tạm dừng Core) và vùng an toàn.

## G. Âm thanh [Đề xuất]

Nhạc cụ Nhật: koto, shamisen, chuông gió fūrin, mõ gỗ, trống taiko, chuông rin. Nguồn: tự tạo bằng code (như `sfx.py` của Bird Jump) hoặc thư viện CC0. Chỉ dùng riêng cho ColorFind.

- **Nhạc nền**: nhẹ, âm giai ngũ cung Nhật; **thêm lớp nhạc cụ theo cấp**; chế độ 2 thêm trống taiko.

| Âm thanh | Phát khi |
|---|---|
| Nốt koto + tiếng hạt vỡ lách tách | Chạm đúng; **mỗi vòng đúng liên tiếp nốt cao lên 1 bậc** |
| Nốt thấp / nốt cao | Chế độ 2: chấm 1 / chấm 2 |
| Shishi-odoshi "cộc" hoặc mõ + chuông rin ngắn | Lên cấp |
| Tích tắc mõ gỗ nhanh dần | ~30% thời gian cuối |
| Gốm rạn + taiko trầm | Chọn sai |
| Chuông rin ngân dài | Hết giờ |
| Chuỗi koto đi lên + chuông gió | Kỷ lục mới |
| Taiko + tiếng gió | Vào chương 2 |
| Gõ gỗ nhẹ | Bấm nút |

- **Rung máy**: nhẹ khi đúng, mạnh khi sai — cần lệnh GameHost mới, **hỏi trước khi thêm**.

## H. Màn hình & chữ

35. Màn bắt đầu → (Hướng dẫn lần đầu) → Chơi → (Màn chuyển Chương 2) → Màn kết quả.
36. Màn kết quả theo bố cục chung của Core (điểm, Kỷ lục mới!, kỷ lục, tiến độ mở khóa, hạng tạm, Chơi lại / Về bản đồ). Không có "Màu đã gặp trong ván". [Chốt]
37. Bảng chữ (bản đầu):

| Khóa | Tiếng Việt | English |
|---|---|---|
| `start.play` | Chơi | Play |
| `start.best` | Kỷ lục · {n} | Best · {n} |
| `start.hint` | Chạm vào chấm trùng màu nền | Tap the dot that matches the background |
| `hud.level` | Cấp {n} | Level {n} |
| `hud.round` | Vòng {n} | Round {n} |
| `tutorial.mode1` | Tìm chấm cùng màu nền | Find the dot matching the background |
| `tutorial.mode2` | Mỗi vùng có 1 chấm cùng màu — chọn đủ 2 chấm | Each area hides one matching dot — find both |
| `chapter2.title` | Chương 2 | Chapter 2 |
| `over.wrong` | Lệch một chút! | So close! |
| `over.time` | Hết giờ! | Time's up! |
| `over.yourPick` | Bạn chọn | Your pick |
| `over.background` | Màu nền | Background |

## I. Gắn với MixMapG

38. **Mốc mở khóa** (người dùng 2026-12-26, theo `GameCatalog.ts`): mở khi đạt **130 điểm Rượt Đuổi** (2026-12-27, trước 70); đạt **45 điểm** ở game này → mở Xạ Thủ (2026-12-27, trước 30).
39. **Dữ liệu chống gian lận**: `durationMs`, số vòng qua, cấp cao nhất, thời gian từng vòng. Server kiểm: tổng điểm ≤ Σ(cấp + thời gian vòng) theo số vòng đã qua; mỗi vòng ≥ ~0,25s.
40. **Lưu trên máy** (`ctx.storage`): đã xem hướng dẫn chế độ 1, chế độ 2.
41. **Lệnh GameHost mới**: rung máy (để sau, cần duyệt).

## J. Phạm vi

42. **MVP**: chế độ 1 (cấp 1–7, rồi lặp cấp 7 vô tận), điểm + "+điểm", thua khi sai/hết giờ, màn bắt đầu + kết quả, hình khối đơn giản.
43. **Để sau**: chế độ 2, hiệu ứng hạt, âm thanh, icon/ảnh bìa thật, rung máy.
44. **Kỹ thuật**: tối đa 12 chấm + hạt — nhẹ. Thuật toán sinh màu (OKLab) viết thuần TS trong bundle game.

## 11. Việc kéo theo

- Canvas phác thảo cần cập nhật: bỏ thẻ tên màu ở màn "Chọn đúng", đổi thành hạt vỡ + "+điểm"; "Vòng" → "Cấp/Vòng"; viền mỏng + bóng đổ; bỏ "Màu đã gặp" ở màn kết quả; thêm màn chế độ 2.
- ~~`GameCatalog.ts`: đổi game-02 sang bundle `game-02`...~~ → đã làm 2026-11-21.
- Canvas đã cập nhật theo luật mới (2026-11-21).

## 12. Tiến độ code

- **Bước 1 (2026-11-21)**: màn bắt đầu (icon vẽ bằng code, nút Chơi, Cách chơi), modal hướng dẫn lần đầu (lưu `tutorialSeen`), cấp 1–7 theo bảng (cấp 7 lặp vô tận), màu sinh bằng OKLab (độ lệch giảm theo cấp/vòng, thông số trong `T`), chạm theo hình tròn, vỡ hạt + "+điểm", thua khi sai/hết giờ (khoanh đáp án, so màu), màn kết quả theo bố cục chung. Gửi kèm `extra: { level, rounds }`.
- **Bước 1b (2026-11-21, người dùng yêu cầu)**: hiệu ứng âm thanh tự tạo bằng `art-src/game-02/sfx.py` → `sounds/`: `pick_0..7` (gảy kiểu koto theo âm giai Nhật + tiếng vỡ lách tách, cao dần mỗi lần đúng, về nốt đầu khi lên cấp), `levelup`, `tick` (mõ gỗ, từ 35% thời gian cuối, mỗi 0,5s; giây cuối mỗi 0,25s), `wrong` (gốm rạn + taiko), `timeup` (chuông rin), `button`. Chưa có nhạc nền.
- **2026-11-22 (người dùng yêu cầu)**: ảnh bìa + icon cho danh mục. **Luật chấm "gần nhất"**: mỗi vòng ít nhất 40% tổng số chấm là chấm nhiễu sát màu nền nhất (ΔE 0,85–1,0 × độ khó của vòng), không ít hơn 1 (cấp 1–2), 2 (cấp 3–4), 3 (cấp 5+); các chấm nhiễu còn lại lệch nhiều hơn (1,25–1,8 ×). Thông số `nearShare`, `nearMin`, `nearBand`, `farBand` trong `T`. Số chấm gần nhất theo cấp: 1, 2, 2, 3, 4, 4, 5.
- **Bước 2 (2026-11-24, người dùng yêu cầu)**: chương 2 theo bảng mục C (cấp 8–13, cấp 14+ vô tận, đồng hồ hiện "Vòng n"). Hai vùng màu chia dọc / ngang / chéo bằng nét mực; mỗi vùng 1 chấm đúng, chấm nằm trọn trong vùng và cách nét mực; chọn 2 chấm thứ tự tùy ý, chấm đầu vỡ ngay (nốt thấp), chấm thứ hai mới cộng điểm "+điểm" (nốt cao); sai 1 chấm / hết giờ là thua (khoanh cả chấm đúng còn lại, ô "Màu nền" là màu vùng của chấm đã chọn). Cấp 13+: 1 **chấm bẫy** (chấm ở vùng này mang màu nền vùng kia). Dải trên đổi 第二章 (đỏ); thẻ dưới "Đã tìm n/2 · mỗi vùng 1 chấm" + 2 vòng tròn. Lần đầu vào cấp 8: modal 第二章 theo canvas (ensō, hình minh họa, 3 dòng luật, nút **Tiếp tục** có icon tam giác), lưu `chapter2Seen`; các lần sau: dải "第二章 · Chương 2" 1,2 s. Đồng hồ dừng trong lúc này. Âm thanh `chapter2` (2 tiếng taiko + gió) trong `sfx.py`. Hai màu vùng cách nhau ΔE ≥ 25. Độ lệch màu chương 2 **[Đề xuất]**: bắt đầu 6,0, −0,5 mỗi cấp, −0,4 mỗi vòng, tối thiểu như chương 1 (`T.c2*`). Lệnh thử `?cfLevel=8`.
- **Bảng màu nền (2026-11-24, người dùng thấy màu lặp nhiều)**: tăng từ 12 lên **30 màu truyền thống Nhật**, bốc kiểu xào bài (đi hết 30 màu mới lặp lại; không trùng màu vòng trước).
- **Sau đó**: âm thanh, font riêng, icon/ảnh bìa PNG cho danh mục.
- **Thời gian mỗi vòng giảm 10% ở mọi cấp** (người dùng 2026-11-25): thời gian thật = số trong bảng × 0,9 (`TIME_MUL`), vd cấp 1: 3,0 → 2,7 s; cấp 7: 5,2 → 4,68 s; cấp 14+: 6,0 → 5,4 s.

## Cập nhật 2026-12-04 (người dùng: "Dùng font thiết kế, chưa có nhạc")
- **Font theo canvas thiết kế** (artboard "Màn bắt đầu"), bản sao riêng trong `fonts/` (SIL OFL, đã cắt còn Latin + tiếng Việt; bản JP chỉ giữ các chữ Hán/kana game dùng):
  - **Noto Serif JP 700 / 500**: chữ Hán, kana (色探し, 第一章, 得点, 終, 結果, 遊び方…).
  - **Noto Serif 700 / 600**: chữ serif Latin (tên "ColorFind", nút, cấp, điểm, số điểm màn kết quả).
  - **Be Vietnam Pro 600 / 400**: chữ thường (gợi ý, "Kỷ lục", dòng hướng dẫn, thẻ).
  - Game chờ font nạp xong (tối đa 2,5 s) rồi mới vẽ màn bắt đầu; Arial / Times chỉ là dự phòng.
- **Nhạc nền** tự tổng hợp `art-src/game-02/music.py` → `sounds/music_base|music_layer|music_taiko.wav` (vòng lặp 8 ô nhịp, 84 BPM, ~22,9 s, âm giai hirajoshi Rê): 3 lớp cùng độ dài phát cùng lúc, **thêm lớp theo cấp** như mục 9:
  - `music_base` (đàn koto + nền trầm + chuông gió fūrin): từ cấp 1.
  - `music_layer` (shamisen gảy phách lẻ + mõ gỗ): từ **cấp 4**.
  - `music_taiko` (trống taiko): **chương 2** (cấp 8+).
  - Lớp mới vào/ra từ từ (~1 s). Theo công tắc Nhạc nền của Core; dừng khi tạm dừng, tắt khi thua. Âm lượng trong `T.music*`.

## Chỉnh 2026-12-15 (người dùng)

- Bỏ thẻ dưới bảng: không còn "Tìm chấm cùng màu nền" (1 nền) lẫn "Đã tìm n/2" (2 nền).
