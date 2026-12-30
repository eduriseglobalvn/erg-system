---
title: "Vượt Bãi Mìn (DIG): nhân vật chạy qua bãi mìn 3D, camera theo sau; hai bản giải đố trước bị chê chán"
author: Vuong
date: 2026-12-30
branch: feat/mine-remake
id: l-6b82845c
scope: repo
status: active
src: agent
touches:
  - src/features/games/dig/engine/dig-stage-3d.ts
  - src/features/games/dig/student/dig-match.tsx
  - src/features/games/dig/engine/start-dig.ts
---

## Decided
- Trò DIG trên màn hình giờ là "Vượt Bãi Mìn": nhân vật đội mũ chạy từng ô qua bãi mìn 3D tới rương, camera đi sau lưng. Chủ dự án chọn trò này ngày 30/12/2026 sau khi chê hai bản giải đố (dời cua, rồi "Dò Mìn Ngược") là không hiểu luật, chán, không thu hút. Cái thiếu là nhân vật, hồi hộp và thấy bạn đang đua; làm đẹp bản giải đố không cứu được.
- Một dòng mục tiêu luôn hiện trên đầu màn chơi ("Chạy tới rương kho báu, đừng đạp mìn!"), bên dưới là câu nói về việc vừa xảy ra.
- Ô đi được (4 ô sát nhân vật) sáng hơn; phím mũi tên đi, Space dùng máy dò, chuột bấm ô sáng. Giữ phím thì đi mỗi 120 ms, không theo tốc độ lặp của bàn phím.
- Mỗi lần chỉ gửi một bước rồi chờ server trả lời (quá 1 giây không thấy thì cho đi tiếp). Gửi dồn hai bước thì bước sau tính từ ô cũ, server từ chối và học sinh thấy thông báo lỗi tiếng Anh; lỗi BAD_MOVE và NO_SCANS vì thế cũng không hiện thành thông báo.
- Sau khi nổ 1,3 giây thì câu hỏi tự hiện; xong bãi 2,6 giây thì tự sang bãi kế.
- Các bạn cùng bãi hiện thành những nhân vật nhỏ khác màu (hai instanced mesh), vị trí lấy từ tin `dig.crowd` của cả phòng.
- Bàn phẳng (2D) được dựng ngay, bàn 3D chỉ thay vào sau khi đã vẽ xong khung hình đầu tiên, vì lần vẽ 3D đầu phải dựng shader, trên máy yếu mất vài giây.

## Tried and ruled out
- Nhìn thẳng xuống cả bãi như bàn cờ: không có cảm giác chạy. Camera theo sau nhân vật và nhìn xa về phía rương.
- Huỷ bàn phẳng ngay khi tạo bàn 3D: để lại màn hình trống vài giây đầu trận.

## Watch out
- Tab trình duyệt nằm nền không chạy requestAnimationFrame, nên ảnh chụp tab nền thấy bàn dừng giữa hoạt cảnh; đó không phải lỗi game.
- Thêm icon MUI mới làm Vite dựng lại gói phụ thuộc, trang trắng vài chục giây ở lần tải đầu trên máy dev.
- Loại vòng câu hỏi là SCAN và dữ liệu `dig` có dạng mới; phải lên cùng bản backend.

In the code: start-dig.ts (startDig), dig-stage-3d.ts (show, hop, boom, sweep, follow), dig-stage-2d.ts, dig-match.tsx (stepTo, scan, askForScan), dig-view.ts (isCamp, beside, describeChange), room-state.ts (dig.crowd).
