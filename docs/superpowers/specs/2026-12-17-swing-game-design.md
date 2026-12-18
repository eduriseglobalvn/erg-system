# Game "Vượt vách" (tên tạm): thiết kế ngắn

> Ngày 17/12/2026 · Trạng thái: **đã duyệt**.
> Yêu cầu: làm game như video https://www.youtube.com/watch?v=BonldC9qWq4, lồng luật của game Leo núi.

## 1. Video có gì

Video 10:32, kênh ManDk chơi "A Difficult Game About Climbing". Đã xem hình ở khoảng 80 mốc trải đều cả video và đọc phụ đề tự động đoạn 0:12 đến 2:19. Không xem liên tục từng giây.

**Thấy hoặc nghe được trong video**

| Mục | Nội dung |
|---|---|
| Mục tiêu | Leo từ mặt hồ lên cao bằng hai tay (0:16). |
| Điều khiển | Chuột trái là tay trái, chuột phải là tay phải. Phải giữ chuột liên tục, buông là rơi (0:40 đến 0:48, 1:14). |
| Nhịp chơi | Bám, với, đu người, bám tiếp. Chậm, căng, vài giây một nhịp. |
| Vật cản | Chính là bề mặt: đá xanh rêu trơn, không nắm được (1:00); cành cây, bụi hoa tím, xương; đá nhỏ trên thác nước (6:15); cột vàng (8:50); bánh răng và thanh thép (9:05 đến 10:00). |
| Thua | Không có màn "thua". Rơi từ trên cao về tận mặt hồ (2:44 đến 2:51). Ở khu bánh răng thì rơi xuống hồ của khu cột vàng (10:10). |
| Góc nhìn | Nhìn ngang, thấy lưng nhân vật, máy quay bám theo. |
| Hình | 3D kiểu thật, ánh sáng hoàng hôn, mỗi khu một tông màu. |

**Suy đoán, video không cho thấy:** đích cuối (video dừng ở khu bánh răng); bánh răng quay nhanh chậm ra sao; điều khiển trên điện thoại. Không thấy thanh máu, điểm hay đồng hồ ở các mốc đã xem.

## 2. Giữ gì, lồng gì

Chủ dự án chốt ngày 17/12: hình và giao diện phải giống video ít nhất 90%, không tự đoán, không dùng map của game khác, không theo Leo núi về hình.

| Từ video (đo trên khung hình) | Từ Leo núi (chỉ lấy luật) |
|---|---|
| Nhìn từ sau lưng, người cao khoảng 40% khung hình | 3 tim |
| Trời `#1F5180` xuống `#F8A457`, đá xám sáng tròn cạnh, đá rêu ướt, cành cây, bụi xanh tím, khối tối phía sau | Câu hỏi lấy từ LMS, mỗi lượt 3 câu |
| Chuột nào tay nấy, giữ để bám, nhả là rơi | Trả lời đúng thì được cứu về chỗ cũ |
| Màn hình gần như trống, không bảng thông tin | Nhảy hai lần |
| Rơi là mất độ cao thật | Map 100 m |

**Khác video, có chủ ý:** người leo là Tôn Ngộ Không tự dựng (chủ dự án đổi ngày 17/12 sau khi duyệt, vì ngại bản quyền của nhân vật gốc; hình tượng Tây Du Ký là của chung, tạo hình của mình), bố cục đá là map riêng (có xích và mỏ neo tàu đắm), không dùng tên, logo, âm thanh. Lý do: đó là tài sản của game gốc. Thêm ba trái tim và độ cao dạng chữ trắng nhỏ, vì luật 3 tim cần nhìn thấy.

## 3. Cách chơi

- **Máy tính, như video:** giữ chuột trái là tay trái bám, giữ chuột phải là tay phải bám. Rê chuột để đưa tay đang nhả. Nhả cả hai là rơi. Bàn di chuột dùng phím A và D thay hai nút.
- **Điện thoại (video không có, đây là đề xuất):** giữ ngón trái là tay trái bám, giữ ngón phải là tay phải bám. Kéo ngón đang giữ để đưa tay kia.
- Bám được mọi chỗ trên đá xám, cành cây, xích. Đá rêu ướt thì tuột.
- **Nhảy hai lần:** Space bật người, bấm thêm một lần khi đang bay.
- **Khi câu hỏi hiện ra, game đứng yên.** Trả lời xong, game chờ tới khi người chơi giữ lại một tay rồi mới chạy tiếp, nên không bị rơi oan.

## 4. Câu hỏi quyết định tiến độ

Dùng nguyên `climb-rounds.ts`, không đặt thêm con số mới.

| Lúc nào | Trả lời 3 câu thì được gì |
|---|---|
| Bắt đầu | Đúng 0/1/2/3 câu: xuất phát khoảng 4/12/18/24 m |
| Mỗi 45 giây | Đúng 1/2/3 câu: được đẩy lên thêm 6/12/20 m |
| Hết 3 tim | Đúng bao nhiêu câu hồi bấy nhiêu tim. Sai hết: còn 1 tim, tụt 12 m |
| Rơi quá 12 m | Đúng ít nhất 1 câu: được đưa về chỗ bám cũ. Sai hết: rơi tiếp tới chỗ đỡ bên dưới |

Đúng cả 3 câu thì được khiên đỡ một lần va. Trong lúc hỏi, game đứng yên. Thắng khi chạm cờ ở 100 m.

## 5. Bản chơi thử

- Một người, một map riêng 100 m, bắt đầu từ mặt biển. Cả vách đã vẽ xong sau khi cảnh mẫu được duyệt ngày 17/12.
- Vào ở `/student/games/swing`, chỉ có ở máy dev, dùng câu hỏi mẫu của Leo núi.

Chưa làm: phòng chơi chung, đua đội, buộc dây, màn giáo viên, âm thanh, lưu điểm, map thứ hai.

Hỏng nếu: nhìn vào không nhận ra giống video; học sinh nhỏ không hiểu điều khiển sau một phút.

## 6. Cách điều khiển đã cân nhắc

| Cách | Kết quả |
|---|---|
| **Giống video: giữ để bám, bám mọi mặt đá** | Chọn, theo yêu cầu giống video |
| Giữ để với, thả để bám | Bỏ: ngược với video |
| Bấm vào mấu, nhân vật tự trèo | Bỏ: mất phần đu người |

## 7. Kỹ thuật

- Thư mục mới `src/features/games/swing/` chia như Leo núi: `engine/` (luật thuần, cảnh Phaser, một hàm mở game), `assets/`, `dev/`. Script hình: `scripts/game-art/swing/`.
- Luật chuyển động tự viết, thuần, bước thời gian cố định, không dùng Phaser physics, để test được và không phụ thuộc tốc độ khung hình.
- Dùng lại bằng import: `climb-rounds.ts` và câu hỏi mẫu. Hình, map và bảng câu hỏi là của riêng game này. Không sửa gì trong `climb/`.
- File ngoài thư mục mới: chỉ thêm một dòng nối trang thử trong `student-game-room-page.tsx`.
- Test: tay với tới mấu, đu không tự tăng đà, kết quả giống nhau ở 30 và 60 hình/giây, đá trơn thì tuột, đường chính leo được từ đầu tới đích.
