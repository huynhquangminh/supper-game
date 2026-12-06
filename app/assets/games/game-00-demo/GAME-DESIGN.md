# game-00-demo — "Chạm nhanh" (game mẫu, không phát hành)

Mục đích: thử GameHost và làm mẫu cho game thật. Không xuất hiện trong bản phát hành.

- **Vòng chơi**: chạm vòng tròn càng nhanh càng tốt trong 20 giây. Chạm liên tục (cách nhau ≤ 0,6 giây) để nhân điểm: x2 sau 10 lần, x3 sau 20 lần.
- **Hướng màn hình**: dọc. **Phong cách**: nền xanh đen, xanh ngọc, hồng (khác Core để thấy rõ game tự vẽ).
- **Màn hình**: bắt đầu (tên, kỷ lục, hướng dẫn, nút Chơi) → chơi (điểm, đồng hồ góc phải, combo) → kết quả theo khung bố cục chung.
- **Gửi lên Core**: điểm, thời gian chơi thật, số lần chạm.
- **Chữ**: bảng VI/EN riêng, namespace `game-00-demo`.
