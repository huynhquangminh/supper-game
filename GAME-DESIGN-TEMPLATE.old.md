# Khung thiết kế một game (MixMapG)

Dùng khi bắt đầu triển khai một game mới. Trả lời theo từng phần (A, B trước rồi mới tới C–F).
Bản đã điền lưu tại `app/assets/games/game-XX/GAME-DESIGN.md` (mỗi game là một Asset Bundle trong project Cocos chung).

## A. Ý tưởng
1. **Ý tưởng một câu**: game nói về gì?
2. **Thể loại**: endless runner, puzzle, bắn súng, ghép hình, thả rơi, phản xạ...
3. **Bối cảnh & phong cách**: thế giới, nhân vật, tông màu, phong cách hình ảnh.
4. **Game tham khảo**: "giống game X nhưng khác ở Y".

## B. Vòng chơi cốt lõi & phiên chơi
5. **Vòng chơi cốt lõi**: người chơi lặp đi lặp lại hành động gì?
6. **Điều khiển**: chạm, vuốt, giữ, kéo, nghiêng máy... một tay hay hai tay?
    - **Hướng màn hình** của game này: dọc hay ngang? (Core luôn dọc.) Đối tượng từ 13 tuổi, không bạo lực. Mọi chữ trong game phải có bản **tiếng Việt và tiếng Anh**.
7. **Một phiên chơi**: bắt đầu thế nào, điều kiện thua/thắng (hay vô tận), thời lượng một ván.
8. **Tính điểm**: điểm từ đâu, có combo/hệ số nhân không?
9. **Độ khó**: khó dần theo cách nào? (Mục tiêu chung: độ khó trung bình.)

## C. Màn hình
10. **Danh sách màn hình và luồng đi** (vd: Menu → Chơi → Tạm dừng → Kết thúc → Chơi lại / Menu).
11. **Trên mỗi màn hình có gì**: nút, chữ, điểm, máu, thời gian...
    - ⚠️ Chừa trống **góc trên bên trái** cho nút tạm dừng của Core. Màn kết thúc ván cần nút "Về bản đồ". Tạm dừng/Chơi lại/Về bản đồ giữa ván do Core lo, game không tự làm.

## D. Thành phần trong game
12. **Đối tượng**: nhân vật, kẻ địch, chướng ngại, vật phẩm, nền... mỗi thứ làm gì?
13. **Vật lý**: trọng lực, va chạm, nảy, hay chỉ di chuyển đơn giản?
14. **Âm thanh**: nhạc nền, hiệu ứng.

## E. Gắn với MixMapG
15. **Dữ liệu gửi lên**: điểm cuối ván + dữ liệu phụ (thời gian chơi, số thao tác...) để server chống gian lận.
16. **Mốc điểm mở khóa** game tiếp theo: game 1→2, 2→3 là 50 điểm; từ game 3 trở đi cần **mốc điểm khó** (vd 200), song song với điều kiện top 10% bảng xếp hạng (chu kỳ 3 ngày, đang chạy thử).
17. **Lưu trên máy**: điểm cao nhất, cài đặt, tiến độ.

## F. Phạm vi
18. **MVP**: tối thiểu cần gì để chơi được một ván?
19. **Để sau**: ý hay nhưng chưa làm ngay.

## Thứ tự triển khai
1. Chốt `GAME-DESIGN.md`.
2. Bản chơi được nhỏ nhất: một scene, vòng chơi cốt lõi, hình khối đơn giản.
3. Điểm, thua/thắng, chơi lại.
4. Các màn hình (Menu, Kết thúc).
5. Độ khó, âm thanh, hình ảnh thật.
6. Lưu trữ / nộp điểm qua GameHost của Core.

Mỗi bước phải chạy được trên Preview rồi mới làm bước tiếp.
