# Vượt vách, bản chơi thử: kế hoạch

**Spec:** `docs/superpowers/specs/2026-12-17-swing-game-design.md` (chủ dự án duyệt 17/12/2026). Làm luôn trong phiên này, từng phần có test.

**Ràng buộc:** mọi thứ nằm trong `src/features/games/swing/` và `scripts/game-art/swing/`; không sửa `climb/`; trang thử chỉ có khi `import.meta.env.DEV`; không push, không mở PR.

| # | Phần | File | Xong khi |
|---|---|---|---|
| 1 | Map: danh sách khối đá, cành, xích, cột buồm, điểm treo | `scripts/game-art/swing/map.json`, `world.py`, `pack.py` | Ra 10 tấm vách và `terrain.json` (lưới ô: đá bám được, đá trơn, trống) |
| 2 | Đọc map | `engine/swing-map.ts` | Test: mọi điểm treo nằm trên đá bám được |
| 3 | Luật chuyển động | `engine/swing-physics.ts` | Test: tay không vượt tầm với; không tự tăng đà; 30 và 60 hình/giây như nhau; đá trơn thì tuột; nhả hai tay thì rơi; nhảy tối đa hai lần |
| 4 | Luật tim và câu hỏi | `engine/swing-run.ts`, dùng `climb-rounds.ts` | Test: rơi 12 m mất 1 tim và hỏi; khiên đỡ một lần; hết tim; mỗi 45 giây; game chờ tới khi giữ lại một tay |
| 5 | Leo được cả map | `engine/swing-route.test.ts` | Máy tự leo từ mặt biển tới 100 m bằng đúng luật ở mục 3 |
| 6 | Hình | `engine/climber-view.ts`, `engine/swing-scene.ts`, `engine/start-swing.ts` | Giống màn 01 đã duyệt |
| 7 | Trang thử | `dev/preview-swing.tsx`, `ui/`, một dòng trong `student-game-room-page.tsx` | Chơi từ đầu tới đỉnh trong trình duyệt, console không lỗi |

**Dễ hỏng cho người chơi:** giữ chuột rồi câu hỏi hiện lên; chuột ra ngoài cửa sổ khi đang giữ; bấm chuột phải hiện menu; chuyển tab; màn hình điện thoại dài hơn 16:9.
