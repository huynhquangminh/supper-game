# GameHost — cầu nối giữa Core và từng game (XómGem)

> Bản đầu tiên, viết 2026-11-21. **Chờ người dùng duyệt**: muốn đổi lệnh nào thì sửa ở đây trước rồi mới sửa code.
> Code: `app/assets/core/scripts/gamehost/GameHost.ts` (file **duy nhất** mà game được import từ Core).

## 1. Nguyên tắc

- Mỗi game là **một Asset Bundle** trong `app/assets/games/<tên-bundle>/`. Game tự lo hình ảnh, layer, âm thanh, màn bắt đầu và màn kết quả của mình.
- Game **chỉ** nói chuyện với Core qua GameHost: không gọi `sys.localStorage`, không gọi backend, không import file khác của Core hay của game khác.
- Core lo: bản đồ, nạp game, nút tạm dừng góc trên trái, bảng tạm dừng, đếm ngược 3-2-1, lưu điểm, mở khóa, quảng cáo (sau này), đồng bộ (sau này).
- Game **đăng ký** chính nó khi bundle được nạp: `registerGame('game-01', (ctx) => new MyGame(ctx))`. Core không import code của game.

## 2. Vòng đời một lần chơi

```
Bản đồ: chạm game đã mở
  → Core: màn tải (S5 tạm) → nạp bundle → gọi factory(ctx) → module.start()
  → Game: màn bắt đầu → người chơi bấm Chơi → ctx.roundStarted()
  → ... chơi ...                               (Core có thể gọi pause / resume / restart)
  → Game: hết ván → ctx.roundEnded(result) → nhận RoundOutcome → vẽ màn kết quả
  → Người chơi: "Chơi lại" → ctx.requestRestart() → Core gọi module.restart()
                "Về bản đồ" → ctx.requestExit() → Core gọi module.destroy() rồi xóa root → bản đồ vẽ lại
```

## 3. Core → game (`GameModule`, game phải viết)

| Lệnh | Khi nào Core gọi | Game phải làm |
|---|---|---|
| `start()` | Ngay sau khi nạp | Hiện màn bắt đầu (tên, kỷ lục, nút Chơi) |
| `pause()` | Bấm nút tạm dừng, nút Back, app xuống nền | Dừng mọi thứ: đồng hồ, vật lý, hiệu ứng, âm thanh |
| `resume()` | Sau "Tiếp tục" + đếm ngược 3-2-1 | Chạy tiếp |
| `restart()` | "Chơi lại" (từ bảng tạm dừng hoặc màn kết quả) | Bỏ ván hiện tại, **bắt đầu ván mới ngay** (đang chạy, không dừng). Ngoại lệ: nút "Đổi nhân vật" ở màn kết quả cũng gọi `requestRestart()`, game tự nhớ cờ `wantPick` để `restart()` mở màn bắt đầu thay vì vào ván |
| `onAudioChanged(audio)` *(tùy chọn)* | Người chơi đổi công tắc nhạc nền / hiệu ứng | Bật/tắt âm thanh của game |
| `onLanguageChanged(lang)` *(tùy chọn)* | Đổi ngôn ngữ | Vẽ lại chữ |
| `destroy()` | Thoát game | Hủy timer, listener. Core xóa `root` ngay sau đó |

## 4. Game → Core (`GameContext`, Core đưa cho game)

| Thành phần | Ý nghĩa |
|---|---|
| `info` | `gameId`, `lang`, `trial` (ván chơi thử), `bestScore`, `devMode` (chế độ nhà phát triển: game **không được cho người chơi thua**, bỏ qua mọi điều kiện thua để thử mọi cấp độ; luôn `false` ở bản release — thêm 2026-11-24 theo yêu cầu người dùng) |
| `root`, `width`, `height` | Node toàn màn hình để game vẽ vào (gốc tọa độ ở giữa, trục y hướng lên) |
| `reservedTopLeft` | Kích thước góc trên trái phải chừa trống (nút tạm dừng của Core, đã cộng phần tai thỏ) |
| `safeInsets` | Phần màn hình bị tai thỏ / thanh home chiếm (trên, dưới, trái, phải). Nút bấm của game phải nằm trong vùng an toàn. **Thêm 2026-11-21, chờ duyệt** |
| `bundle` | Bundle của game, để nạp prefab / ảnh / âm thanh riêng |
| `storage` | Kho lưu trữ riêng của game (khóa tự có tiền tố `mmg.game.<id>.`) |
| `audio` | Trạng thái nhạc nền / hiệu ứng hiện tại |
| `registerStrings(tables)`, `t(key, params)` | Bảng chữ VI/EN riêng của game (namespace = tên bundle) |
| `roundStarted()` | Báo đã vào ván tính điểm → bảng tạm dừng sẽ hỏi trước khi bỏ ván |
| `roundEnded(result)` | Nộp điểm. Trả ngay `RoundOutcome` để game vẽ màn kết quả |
| `requestRestart()` | Nút "Chơi lại" ở màn kết quả (sau này Core chèn quảng cáo xen giữa ở đây) |
| `requestExit()` | Nút "Về bản đồ" ở màn kết quả |
| `requestTrialAgain()` | Nút "Xem QC chơi thử thêm 1 ván" (ván chơi thử) |
| `requestRewardedAd(onResult)` | **Thêm 2026-12-05 (người dùng duyệt)**: game xin 1 quảng cáo có thưởng cho phần thưởng trong game (vd mở nhân vật). Core hiện QC (dùng chung đơn vị QC "choi-thu"), tự báo toast "xem hết mới nhận thưởng" / "chưa có QC", rồi gọi `onResult('rewarded' \| 'skipped' \| 'failed')` một lần. Chỉ thưởng khi `'rewarded'`; không gọi khi đang trong ván. Lưu phần thưởng bằng `ctx.storage` của game. |

**`RoundResult`** (game gửi): `score`, `durationMs` (thời gian chơi thật, không tính lúc dừng), `actions` (số thao tác, tùy chọn), `extra` (số liệu khác) → dùng để server chống gian lận.

**`RoundOutcome`** (Core trả): `score`, `best`, `newBest`, `trial`, `unlockedNames` (game vừa mở khóa), `progressText` (vd "Còn 12 điểm để mở Game 2"), `rank` (hạng tạm thời, `null` khi offline).

## 5. Màn kết quả (game tự vẽ, bố cục chung)

Theo `CORE-SCREENS.md` mục 2: điểm ván này + "Kỷ lục mới!" → điểm cao nhất → tiến độ mở khóa (ẩn với ván chơi thử) → hạng tạm thời (khi có) → nút **Chơi lại / Về bản đồ** (ván chơi thử: **Chơi thử thêm / Về bản đồ**) → chừa góc trên trái.

## 6. Chưa có trong bản này (thêm khi cần)

- Hướng màn hình ngang/dọc: đọc từ danh mục game, làm cùng màn xoay máy O1.
- Quảng cáo xen giữa khi "Chơi lại" / "Về bản đồ", quảng cáo có thưởng cho chơi thử.
- Gửi điểm lên server, hạng tạm thời.
- Game xin rung máy, chia sẻ điểm...

## 7. Game mẫu

`app/assets/games/game-00-demo/`: game "Chạm nhanh" 20 giây, làm đúng mọi lệnh ở trên. Dùng làm mẫu khi viết game thật.

## 8. Ghi chú hành vi Core

- Từ lúc game gọi `roundEnded` (màn kết quả hiện) tới khi `requestRestart`: Core **ẩn nút tạm dừng**, nút Back và app xuống nền không mở bảng tạm dừng (ND chốt 2026-11-22: có modal thì nút bên dưới không được bấm). Không đổi lệnh nào của GameHost.
