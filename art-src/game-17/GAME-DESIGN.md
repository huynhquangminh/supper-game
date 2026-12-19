# Game 17 — Giữ Đồi (Hold the Ridge) — tên tạm

> ⏸ **HOÃN (người dùng 2026-12-12)**; **2026-12-17 lùi từ số 16 xuống 17** (số 16 dành cho game xe tăng). Trước đây là game 16, đã gỡ khỏi code (`app/assets/games/game-16` không còn, không có trong `GameCatalog.ts`). Thiết kế giữ ở đây để làm tiếp sau; khi làm lại thì chuyển file này về `app/assets/games/game-17/`.

> Theo khung `GAME-DESIGN-TEMPLATE.md`. Ý tưởng người dùng 2026-12-07; thiết kế Claude vẽ 2026-12-07, **chờ người dùng duyệt**:
> canvas https://claude.ai/artifact/3L8T5J4uaCzLDLNEXX9pgc (Màn chơi · Màn bắt đầu · 5 vũ khí · Nhân vật & kẻ địch · 4 bối cảnh · Luật/điểm/độ khó/font/màu).
> Dòng **[Đề xuất]** = Claude tự chọn, chỉnh sau khi chơi thử.

## 0. Thông tin chung

| Mục | Trả lời |
|---|---|
| Mã game | `game-16` |
| Vị trí | game thứ 16 (sau Rượt Đuổi) |
| Tên VI / EN | **Giữ Đồi** / **Hold the Ridge** (tạm) |
| Trạng thái | Thiết kế — chờ duyệt |

## A. Ý tưởng

1. Người chơi là một thổ dân đứng trên mỏm đồi giữa hoang mạc châu Mỹ; lính châu Âu (súng dài) và chiến binh bộ lạc đối thủ leo con đường dốc ngoằn ngoèo lên đồi. **Ngắm bằng tia như game Môtô, thả tay để bắn**, đổi giữa 5 vũ khí, giữ đồi qua càng nhiều đợt càng tốt.
2. Thể loại: ngắm bắn / phòng thủ theo đợt, vô tận.
3. Cảm xúc: dồn dập, phải chọn đúng vũ khí cho từng loại địch; thấy vạch đỏ ngắm mà bắn chậm nửa nhịp → cay.
- **Không bạo lực** (quy định chung): trúng đòn = chữ "BỤP!", sao, mũ bay, ngã ngửa lăn xuống dốc rồi tan thành bụi; không máu, không xác. Tên/lao cắm xuống đất.
- **Tôn trọng văn hóa** [Đề xuất]: nhân vật, bộ lạc hư cấu (không tên bộ tộc thật), không mũ lông chiến (vật thiêng), không vẽ kiểu biếm họa; lính mặc quân phục chung chung, không của nước cụ thể.

## B. Bối cảnh & hình ảnh

8. **4 nền**, bốc ngẫu nhiên khi vào ván, **đổi nền mỗi 5 đợt** (bụi cát cuốn qua): Đá Đỏ (trưa, núi bàn đỏ, xương rồng cột) · Hẻm Núi Hoàng Hôn (tím cam, sông dưới chân đồi) · Đêm Trăng (trăng to, xương rồng in bóng, đom đóm) · Đồi Thông Mùa Thu (thông sẫm, bụi lá vàng). Cùng một khung đồi + đường dốc zigzag, chỉ đổi màu/vật trang trí.
10. Phẳng, viền đen đậm, vẽ bằng Graphics.
11. Màu chính `#12868C` (ngọc lam). Viền `#2A1A12`, giấy `#F6E7C8`, kem `#FFF6E2`, tia/nút `#FFC23D`, cảnh báo `#E5484D`, áo lính `#C8372D`, đất `#C97A4E`.
12. **Font** (đã kiểm tra đủ dấu tiếng Việt, SIL OFL): **Alfa Slab One 400** (tên game 76, số điểm 52, chữ khen 18–22, nút Chơi 26, tiêu đề 20) + **Bitter 700/600/500** (nút phụ 15, nhãn ô vũ khí 11, chữ thường 13). Rye đã loại vì không có dấu.

## C. Lối chơi

13. Vòng chơi: địch leo lên → chọn vũ khí → giữ, kéo tia → thả bắn → nạp → lặp. Hết đợt nghỉ 2 s.
14. **Điều khiển**: giữ bất kỳ đâu phía trên thanh vũ khí → tia mọc từ tay; kéo lên/xuống xoay tia trong quạt −30° … +80° (0,45°/điểm kéo); **thả tay = bắn**; đang nạp: tia xám, thả không bắn; kéo ra ngoài màn hình rồi thả = hủy. Chạm ô ở thanh dưới để đổi vũ khí. Người chơi đứng yên. Máy tính: ↑/↓, Space, 1–5.
15. Dọc. Nút tạm dừng của Core đè góc trên trái (để trống), điểm giữa trên, tim góc trên phải.
17. **3 tim**. −1 khi lính bắn trúng, tên/đạn pháo rơi trúng, địch leo tới mép đồi. Bị trúng: rung + miễn 1 s. Mỗi 5 đợt hồi 1 tim (tối đa 3). Mọi đòn của địch đều báo trước (vạch đỏ ngắm, vòng đỏ chỗ rơi, vòng đếm pháo).
18. Người mới 60–90 s (đợt 3–4), người giỏi 4–6 phút.
19. **Điểm**: hạ Lính Áo Đỏ / Chiến Binh Rìu / Cung Thủ +1 · Kỵ Binh, Lính Giáp +2 · Pháo Thủ +3 · trúng đầu "BAY MŨ!" +1 thêm · 1 phát hạ ≥ 2 địch "XÂU CHUỖI!" +2 mỗi địch thêm · xong đợt không mất tim "SẠCH ĐỒI!" +3.

### 5 vũ khí (dùng chung cho mọi nhân vật, nạp ngầm khi đổi ô)

| Vũ khí | Đường bay | Băng / nạp | Mạnh ở |
|---|---|---|---|
| Súng lục | thẳng, rất nhanh, tầm 280 | 6 viên, 0,25 s/viên, hết nạp 1,6 s | địch gần, nhiều địch |
| Súng dài | thẳng, cả màn hình, xuyên 2 | 1 viên, nạp 1,4 s | địch xa, 2 địch thẳng hàng |
| Dao ném | cung thấp, xoay, tầm 200 | 3 dao, hồi 1 dao/1,2 s | địch leo sát, dễ trúng mũ |
| Cung tên | vòng cung, chấm quỹ đạo nửa đầu | không giới hạn, kéo dây 0,5 s | rơi từ trên, vượt khiên |
| Lao | cung cao, rơi nhanh, xuyên 3 | 1 cây, hồi 3 s | địch dồn cục, Lính Giáp 1 phát |

### Nhân vật (chỉ khác hình; mỗi ván bốc ngẫu nhiên trong các nhân vật đã mở)

Thợ Săn (mở sẵn) · Nữ Cung Thủ (mở sẵn) · Trưởng Lão (1 QC có thưởng) · Trinh Sát (1 QC có thưởng).

### Kẻ địch

| # | Tên | Từ đợt | Máu | Hành vi |
|---|---|---|---|---|
| 1 | Lính Áo Đỏ | 1 | 1 | leo, dừng ở tầm, ngắm (vạch đỏ + "!") rồi bắn |
| 2 | Chiến Binh Rìu (bộ lạc đối thủ) | 3 | 1 | chạy nhanh gấp đôi, không bắn, tới mép đồi −1 tim |
| 3 | Kỵ Binh | 5 | 2 | phát 1 rớt ngựa (ngựa chạy mất), đi bộ tiếp |
| 4 | Cung Thủ Đối Thủ | 7 | 1 | đứng xa bắn tên vòng cung, vòng đỏ báo 1 s |
| 5 | Lính Giáp | 10 | khiên | khiên chặn đạn thẳng; cung/lao hạ 1 phát, súng 3 phát |
| 6 | Pháo Thủ | 12 | 1 | chân đồi, vòng đếm 4 s rồi bắn quả tròn vòng cung |

**Bước 1 code loại 1–4** [Đề xuất].

## D. Độ khó theo đợt

| Đợt | Số địch | Cùng lúc | Thêm loại | Ngắm | Tốc độ leo |
|---|---|---|---|---|---|
| 1–2 | 4–5 | 2 | Lính Áo Đỏ | 1,6 s | 100% |
| 3–4 | 6–7 | 3 | Chiến Binh Rìu | 1,5 s | 105% |
| 5–6 | 8–9 | 3 | Kỵ Binh | 1,4 s | 110% |
| 7–9 | 10–12 | 4 | Cung Thủ | 1,3 s | 115% |
| 10–11 | 13–14 | 5 | Lính Giáp | 1,2 s | 120% |
| 12+ | +1/đợt, tối đa 20 | 6 | Pháo Thủ | 1,1 → 1,0 s | 125% |

## E–G. Nhận diện, âm thanh

Icon: cây cung giương trước mặt trời lặn trên đồi đỏ. Ảnh bìa: Thợ Săn trên mỏm đồi, tia ngắm vàng, lính leo đường dốc, chữ GIỮ ĐỒI (`art-src/game-16/gen.py`).
Âm thanh tự tổng hợp (`art-src/game-16/sfx.py`, `music.py`): dây cung, súng lục, súng dài + lên đạn, dao vút, lao vù, "bụp", mũ bay, keng khiên, tích tắc cảnh báo, mất tim, trống đợt mới; nhạc nền guitar gảy + sáo.

## I. Gắn với Core

- Mở game 16: kỷ lục Rượt Đuổi **[chưa chốt — đề xuất 60]**.
- `devMode`: không mất tim. Nhân vật khóa: `requestRewardedAd`.
- Lệnh thử [Đề xuất]: `?gdWave=`, `?gdGod=1`, `?gdBg=red|canyon|night|pine`, `?gdChar=hunter|archer|elder|scout`.
