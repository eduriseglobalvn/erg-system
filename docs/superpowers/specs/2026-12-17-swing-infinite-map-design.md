# Vượt vách: map vô hạn, nhân vật nhỏ hơn, khó hơn

> Ngày 17/12/2026 · Trạng thái: **chờ duyệt**.
> Yêu cầu của chủ dự án: "nhân vật nhỏ lại nữa, và cả map cũng vậy, mở rộng map ra và cho game nó khó hơn tí nữa, nếu thật sự là làm map vô hạn cũng được". Chủ dự án đã chọn cách C (map vô hạn).

## 1. Vì sao

- Nhân vật đang chiếm nhiều khung hình, nên nhìn thấy ít vách phía trên để tính đường leo.
- Map 100 m leo vài lần là thuộc đường.
- Sau phần này sẽ làm phòng và màn giáo viên: luật dự kiến là leo trong X phút, ai cao nhất thắng. Muốn vậy, map phải không có đỉnh.

**Không làm lần này:** phòng, màn giáo viên, bảng xếp hạng, lưu điểm. Không đổi luật câu hỏi của Leo núi, không đổi cách điều khiển.
**Thất bại nếu:** chỗ nối hai đoạn vách không leo qua được; vách nhìn bị lặp hoặc có vết nối rõ; trên 3G phải tải nhiều hơn bây giờ.

## 2. Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| A. Chỉ lùi camera, làm map cũ khó hơn | Nhanh nhất | Map vẫn 100 m |
| B. Một map lớn cố định, khoảng 200 m | Có đích để tới | Vẫn thuộc đường; phải vẽ ảnh cho cả 200 m |
| **C. Map vô hạn ghép từ các đoạn (đã chọn)** | Không thuộc đường được; hợp với luật "ai cao nhất"; lượng ảnh cố định | Phải làm chỗ nối; không còn màn "Tới đỉnh" |

## 3. Thiết kế

### 3.1 Nhân vật nhỏ lại

- Khung nhìn cao 720 px thế giới đổi thành **1100 px**; chiều rộng tối thiểu 900 đổi thành **1400 px**.
- Nhân vật còn khoảng 65% cỡ hiện tại, và nhìn thấy vách cao hơn khoảng 50%.
- Không đổi vật lý (`BODY.arm` vẫn 140), nên cảm giác điều khiển giữ nguyên.

### 3.2 Đoạn vách

- Mỗi đoạn rộng **2400 px** (24 đơn vị Blender; map hiện tại rộng 1600) và cao **20 m** (1600 px).
- Có **8 đoạn**. Đoạn chân có mặt biển; các đoạn còn lại thuộc 3 bậc khó:

| Bậc | Số đoạn | Chỗ bám | Đá trơn | Chỗ nghỉ (rest) |
|---|---|---|---|---|
| Chân (đoạn đầu, luôn ở 0–20 m) | 1 | Dày như map cũ | Ít | 3 |
| Dễ | 2 | Như map cũ | Như map cũ | 3 |
| Vừa | 3 | Thưa hơn, khe tới gần 0,85 tầm tay | Nhiều hơn khoảng gấp đôi | 2 |
| Khó | 2 | Khe sát 0,95 tầm tay, nhiều chỗ phải nhảy | Nhiều nhất, có dải trơn chắn ngang | 1 |

- **Nối:** đá không được nằm vắt qua mép trên hoặc mép dưới đoạn. Mỗi đoạn có **3 chỗ bám nối ở x cố định (500, 1200, 1900)**, đặt ở độ cao 0,6 m và 19,4 m. Vì vậy, ghép bất kỳ hai đoạn nào thì khoảng cách qua chỗ nối vẫn khoảng 96 px, dưới tầm tay 133 px.
- Ảnh vách trong suốt ở chỗ không có đá, nên trời và biển phía sau lộ ra. Vì vậy, chỗ nối chỉ cần đá không vắt qua mép.
- **Vẽ:** đặt đá bằng tay trong `scripts/game-art/swing/` (mỗi đoạn một tệp JSON), rồi dùng `world.py` của Blender để vẽ ảnh và mặt nạ bám/trơn. Ảnh của cả 8 đoạn cộng lại **không nặng hơn 10 tấm ảnh hiện tại (khoảng 1 MB)**: vẽ ở độ phân giải thấp hơn, vì camera đã lùi xa.
- **Vẽ thử 1 đoạn để chủ dự án duyệt trước**, rồi mới vẽ 7 đoạn còn lại. Lý do: chủ dự án từng chê hình vẽ phẳng.

### 3.3 Xếp đoạn khi chơi

- Lấy một **seed**: ở bản chơi thử thì ngẫu nhiên; trong phòng sau này thì mọi học sinh dùng chung một seed, để công bằng.
- Đoạn thứ k (k ≥ 1) lấy theo độ cao:
  - 20–60 m lấy bậc Dễ;
  - 60–140 m lấy Dễ hoặc Vừa;
  - 140–240 m lấy Vừa hoặc Khó;
  - trên 240 m lấy Khó hoặc Vừa, mỗi bậc 50%.
- Không lấy cùng một đoạn hai lần liền nhau. Cùng seed thì luôn ra cùng thứ tự.
- `swing-map.ts` trả về một đối tượng vách tạo từ seed, gồm:
  - `surfaceAt(x, h)`: tìm đúng đoạn ở độ cao h rồi tra mặt nạ của đoạn đó;
  - chỗ nghỉ (rest): tạo dần theo độ cao khi cần.
- Câu hỏi đưa người leo tới chỗ nghỉ ở độ cao nào thì tạo đoạn tới đó.
- Màn chơi chỉ giữ ảnh của các đoạn đang trong khung nhìn, cộng thêm 1 đoạn trên và 1 đoạn dưới.

### 3.4 Không còn đỉnh

- Bỏ `SUMMIT_METERS`, bỏ màn "Tới đỉnh", và bỏ giới hạn 100 m của số mét.
- Số mét trên HUD không còn giới hạn. Thêm dòng "Cao nhất: X m".
- Bầu trời đổi **ngày → hoàng hôn → đêm → hoàng hôn → ngày**, mỗi vòng 200 m. Biển chỉ trôi xuống tới khi khuất hẳn.
- Bản chơi thử không có điểm kết thúc. Phòng sau này sẽ kết thúc theo giờ (`phase: "done"` vẫn giữ để dùng khi đó).
- Rơi sâu, tim và câu hỏi vẫn theo luật Leo núi (`ROUND`). Rơi sâu sẽ về chỗ nghỉ gần nhất phía dưới, thường vẫn trong cùng đoạn hoặc đoạn ngay dưới.

### 3.5 Kiểm thử

- Mỗi đoạn: có đường leo từ 3 chỗ bám nối dưới lên 3 chỗ bám nối trên, mỗi bước không quá 0,95 tầm tay. Đây là bài test `swing-route` hiện tại, đổi sang chạy cho từng đoạn.
- Mọi cặp đoạn: chỗ nối leo qua được.
- Cùng seed thì cùng thứ tự; bậc khó đúng theo độ cao; không có hai đoạn giống nhau liền nhau.
- Bot leo được qua 3 đoạn với một seed cố định.
- Sửa các test đang dựa vào đỉnh 100 m.

## 4. Để người làm tự quyết

- Vị trí cụ thể của từng hòn đá trong mỗi đoạn, miễn đúng bảng bậc khó và có đường leo được.
- Độ phân giải vẽ, miễn đúng giới hạn tổng khoảng 1 MB.
- Cách lưu mặt nạ của từng đoạn trong `terrain.json`.
