# SupperGame — Tài liệu tổng quan dự án

_Cập nhật: 13/11/2026_

## 1. Ý tưởng

SupperGame là một app mobile (có thể mở rộng lên web/desktop) chứa nhiều mini game bên trong, theo mô hình "super app / mini app".

- Người chơi bắt đầu với **game đầu tiên**.
- Đạt điều kiện ở game hiện tại thì **mở khóa game tiếp theo**.
- Game đã mở khóa **chơi được khi offline**.

## 2. Cơ chế mở khóa và offline

- Điều kiện mở khóa đề xuất: **lọt top 5 bảng xếp hạng tuần** _hoặc_ **đạt mốc điểm X**. Mốc điểm giúp người chơi offline vẫn tiến lên được.
- Điểm chơi offline được lưu trên máy (localStorage / SQLite), đồng bộ lên server khi có mạng.
- Server là nơi quyết định xếp hạng và trạng thái mở khóa. Game đã mở khóa thì lưu trạng thái trên máy để chơi offline.
- Chống gian lận cơ bản: server kiểm tra điểm hợp lý (thời gian chơi vs điểm), lưu thêm dữ liệu ván chơi.

## 3. Kiến trúc

```
App vỏ (Shell): Ionic + Angular/React + Capacitor
├── Đăng nhập, hồ sơ, danh sách game, trạng thái khóa/mở
├── Bảng xếp hạng, hàng đợi đồng bộ điểm khi có mạng
├── Bridge API (postMessage): submitScore(), getUser(), saveProgress(), loadProgress()
└── Mỗi game con = 1 bundle HTML5 chạy trong WebView/iframe
    ├── Game 1: Cocos Creator 3.x (build Web Mobile)
    ├── Game 2: Cocos Creator / Phaser
    └── ...
Backend: Supabase hoặc Firebase (auth, bảng điểm, leaderboard, trạng thái unlock)
```

Phân phối game con: giai đoạn đầu đóng gói sẵn trong app; sau này cân nhắc tải bundle khi mở khóa (cần kiểm tra chính sách App Store / Google Play).

## 4. Công nghệ

| Phần | Công nghệ |
|---|---|
| Game con | Cocos Creator 3.x, TypeScript |
| App vỏ | Ionic + Angular hoặc React, Capacitor |
| Backend | Supabase hoặc Firebase |
| Lưu offline | localStorage / Capacitor Preferences / SQLite |

Kỹ năng hiện có của dev: TypeScript, JavaScript, Angular, React, HTML; backend cơ bản.

## 5. Lộ trình

1. **Làm quen Cocos (2–3 ngày):** cài Cocos Dashboard + Creator 3.x, làm tutorial Quick Start 2D.
2. **Game tập (1–2 tuần):** làm lại Flappy Bird hoặc 2048. Học physics 2D, UI, tween, localStorage, asset bundle.
3. **Build lên điện thoại (2–3 ngày):** Web Mobile trước, sau đó Android.
4. **MVP SupperGame:** app vỏ + 2 game HTML5 + bridge API + lưu offline + luồng mở khóa.
5. **Mở rộng:** backend leaderboard, đồng bộ, chống gian lận, thêm game.

## 6. Câu hỏi còn mở

- "Top 5" tính theo toàn bộ người chơi, theo tuần hay trong nhóm bạn bè?
- Mốc điểm mở khóa cho từng game là bao nhiêu?
- Thể loại của game 1 và game 2?
- Cách kiếm tiền: quảng cáo, mua trong app hay không?
- Đóng gói sẵn game trong app hay tải về khi mở khóa?
