# Vượt vách: phòng chơi và màn giáo viên

## Vì sao

Vượt vách hiện chỉ chơi thử được ở `/student/games/swing` (bản dev, câu hỏi mẫu). Muốn dùng trong lớp thì nó phải chạy như Leo núi:
- giáo viên mở phòng từ danh sách game (có logo);
- học sinh vào bằng mã phòng;
- giáo viên xem trực tiếp từng em đang ở đâu, ai cần giúp;
- cuối giờ có bảng kết quả.

## Cách làm đã chọn: A – tách phần chung

User chọn A (17/12). Phương án B (chép màn GV của Leo núi sang `swing/`) bị loại vì lặp khoảng 900 dòng và sửa lỗi phải sửa hai nơi.

Màn GV của Leo núi được tách thành **bộ khung dùng chung** trong `src/features/games/teacher/host/`. Mỗi game chỉ cắm vào phần riêng của mình.

| Phần chung (chuyển ra `teacher/host/`) | Phần riêng của từng game |
|---|---|
| Khung màn hình kính (`HostStage`, `GlassPanel`, style) | Tên, logo, ảnh nền |
| Phòng chờ: danh sách học sinh, nhóm, ghép đội, nút Bắt đầu | Cài đặt trong phòng chờ (Leo núi: chế độ + map; Vượt vách: chế độ + phút) |
| Theo dõi: đồng hồ, tạm dừng, thêm giờ, bảng học sinh, cảnh báo, câu sai nhiều, top | Hình xem tổng quan (Leo núi: ngọn núi; Vượt vách: vách đứng) |
| Kết quả: top, nhóm, danh sách, câu cần ôn | Các chế độ chơi có (Leo núi: Đơn/Đôi/Đội; Vượt vách: Đơn/Đội) |
| Đọc trạng thái phòng (`read-room`), xếp hạng, nhóm, cảnh báo (`climb-room.ts`) | |

Leo núi phải trông và chạy **y như trước** sau khi tách. Test của Leo núi (`climb-room.test.ts` và các test khác trong `climb/`) phải vẫn xanh.

## Học sinh

`src/features/games/swing/student/`:
- `swing-room.tsx`: giống `ClimbRoom`, gồm socket, phòng chờ, đếm ngược, chơi, tạm dừng, mất kết nối, kết quả, phòng hủy.
- Các màn chờ, thông báo và kết quả dùng ảnh nền biển và vách của Vượt vách, không dùng ảnh núi.
- Câu hỏi lấy từ server qua `useRounds` (import từ Leo núi, hook này không phụ thuộc game). Các vòng của Vượt vách là START, QUICK, HEARTS, FALL, đều nằm trong `RoundKind`.
- Gửi tiến độ 2 lần/giây theo cùng hợp đồng `progress`:
  - `value` = số mét hiện tại;
  - `lives` = số tim;
  - `activity` = trạng thái (đang leo, đang trả lời, đứng yên).
- Seed của vách: mỗi phòng một seed, lấy từ id phòng, để cả lớp leo cùng một vách và so sánh công bằng. Lúc nối lại, học sinh leo tiếp từ độ cao cũ, giống Leo núi.
- Không có dây nối, không có lên màn. Vách là vô hạn.

### Màn trả lời câu hỏi (user chốt 17/12)

- **Dùng màn trả lời câu hỏi của LMS**, không làm màn riêng cho game. Đó là `QuestionCard` (`climb/ui/question-card.tsx`), bên trong là `QuestionRenderer` và `PracticeFeedbackPanel`, giống bài tập học sinh vẫn làm. Mọi dạng câu hỏi GV chọn đều hiện đúng như trong LMS.
- `swing/ui/swing-question.tsx` (màn câu hỏi riêng tự vẽ) bị **xoá**. Bản chơi thử `preview-swing` cũng chuyển sang `QuestionCard`.
- `QuestionCard` chuyển sang chỗ dùng chung `games/ui/`. Dòng tiêu đề và gợi ý của từng vòng do game truyền vào, vì gợi ý của Leo núi nói về "máy bắn đá". Vượt vách viết gợi ý riêng, ví dụ "Đúng càng nhiều, càng được đưa lên cao".
- Khi màn câu hỏi hiện lên:
  - mọi thứ phía sau bị **làm mờ** (blur) và tối đi, game dừng lại;
  - màn câu hỏi **nằm giữa màn hình** và **to**: trên máy tính rộng khoảng 960px, chữ câu hỏi to; trên điện thoại gần như kín màn hình, chỉ chừa mép nhỏ.
- Leo núi dùng chung nên cũng được làm mờ và to lên như vậy.
- Làm mờ dùng `backdrop-filter` có tiền tố `-webkit-` cho Safari 15. Nếu iPhone 7 bị giật thì chỉ để lớp tối, không làm mờ.

## Giáo viên

- `swing/teacher/swing-host-room.tsx`: nối socket với bộ khung chung, giống `ClimbHostRoom`.
- Hình tổng quan **vách đứng**:
  - một dải vách dọc, mỗi học sinh là một chấm đặt theo độ cao;
  - trục mét tự giãn theo người cao nhất, vì vách vô hạn;
  - bấm vào chấm thì mở hộp chi tiết, giống Leo núi.
- Xếp hạng theo độ cao cao nhất, sau đó đến số câu đúng.
- Chế độ: Đơn, Đội. Đội tính độ cao trung bình, giống Leo núi.

## Danh sách game và loại game

- `GameType` thêm `"SWING"`. Danh mục `GAMES` thêm Vượt vách gồm logo, ảnh nền, mô tả và các thông tin ngắn.
- Hai trang phòng (học sinh, giáo viên) chọn component theo `gameType === "SWING"`, lazy-load.
- Route `/teacher/games/new?game=SWING` được nhận.
- Các câu chữ đang kiểm tra `game === "CLIMB"` trong `settings-step` được viết lại cho đúng với Vượt vách.
- **Logo** Vượt vách: render bằng Blender (khỉ đu trên vách), webp, cùng khổ với `climb.webp`. Không dùng SVG phẳng.

## Backend (`erg-spring`, nhánh `claude/game`)

Thêm `src/main/resources/games/SWING.json`, không sửa code Java:

```json
{ "type": "SWING",
  "rounds": { "START": 3, "HEARTS": 3, "FALL": 3, "QUICK": 3 },
  "progress": { "perSecond": 20, "burst": 100 },
  "modes": { "SOLO": {}, "TEAM": { "sizes": [4, 3, 5] } },
  "options": {} }
```

Thêm một test ở backend: tạo phòng SWING được. Thông tin seed lấy từ id phòng nên server không cần biết.

## Thiết kế trước khi code

Vẽ vào artifact game (trang "Vượt vách"), trên khung thật của màn GV Leo núi, phần mới gắn nhãn "Mới":
1. phòng chờ GV có logo Vượt vách;
2. màn theo dõi với hình vách đứng;
3. màn kết quả.

User duyệt rồi mới code màn GV.

## Không làm

- Chơi đôi nối dây, chọn map và nhiều màn cho Vượt vách.
- Đổi hợp đồng API, sửa code Java.
- Đổi giao diện Leo núi, trừ màn câu hỏi dùng chung (mờ nền, to hơn).
- Làm màn trả lời câu hỏi riêng cho game.

## Quyết định sau khi đọc kiểm tra (Claude tự chọn, user xem lại)

- **Dạng câu hỏi:** mọi dạng LMS chấm được, vì dùng `QuestionCard` (user chốt). `SWING.json` không giới hạn `questionKinds`.
- **Vào lại giữa chừng:** khôi phục độ cao và số tim. Nếu server còn một vòng hỏi đang dở, vòng đó hiện lại qua `useRounds`, giống Leo núi. Cần thêm vào engine một cách bắt đầu ở độ cao cho trước (`SwingRun` nhận `startMeters`, `hearts`), kèm test.
- **Thứ tự làm:** chỉ các màn GV mới (hình vách đứng, logo, phòng chờ và kết quả Vượt vách) phải chờ duyệt thiết kế. Các phần sau làm trước được:
  - tách khung chung (Leo núi không đổi gì nhìn thấy được);
  - phía học sinh;
  - danh mục game;
  - `SWING.json`.
- **Giới hạn tốc độ của server:** một lần với tay đi khoảng 14 m/s, nên `progress.perSecond` của Vượt vách đặt là 20, `burst` là 100. Như vậy server không cắt bớt độ cao học sinh gửi lên, và bảng GV hiện đúng như màn học sinh. Sẽ kiểm bằng cách đo khi chơi thử.

## Phần để người làm tự quyết

- Tên file và cách chia file trong `teacher/host/`, miễn mỗi file dưới 200 dòng.
- Cách truyền phần riêng của game vào khung (prop object hoặc slot), miễn Leo núi không đổi.
- Seed lấy từ id phòng bằng hàm băm nào cũng được, miễn cố định theo phòng.
