---
title: "Dò Mìn Ngược (DIG): một luật luôn hiện trên màn, bàn phẳng đứng trước cho tới khi 3D vẽ xong khung đầu"
author: Vuong
date: 2026-12-30
branch: feat/mine-remake
id: l-e55f9d0f
scope: repo
status: active
src: agent
touches:
  - src/features/games/dig/engine/start-dig.ts
  - src/features/games/dig/student/dig-match.tsx
  - src/features/games/dig/engine/dig-stage-3d.ts
---

## Decided
- Trò DIG trên màn hình giờ là "Dò Mìn Ngược": chỉ một luật, luôn hiện trên đầu màn chơi ("Dời mìn để mọi con số đều là 1"). Chủ dự án chê bản dời cua là không hiểu luật và chán, nên bỏ: mỗi ô khi đó có hai con số, và câu hỏi cắt ngang giữa lúc chơi.
- Ô số chỉ có hai màu: xanh khi là 1, đỏ khi lớn hơn 1. Khi đang cầm một quả mìn, bàn vẽ luôn kết quả nếu đặt xuống ô đang chọn, để học sinh thấy số đổi trước khi quyết định.
- Câu hỏi chỉ hiện sau khi xong màn (lấy chìa khoá mở màn kế) hoặc khi học sinh tự xin gợi ý; không chen vào lúc đang dời mìn.
- Bàn phẳng (2D) được dựng ngay, bàn 3D chỉ thay vào sau khi đã vẽ xong khung hình đầu tiên. Lý do: lần vẽ 3D đầu phải dựng shader, trên máy yếu mất vài giây, và trước đây màn hình chỉ có trời với biển trong lúc đó.

## Tried and ruled out
- Huỷ bàn phẳng ngay khi tạo bàn 3D: để lại màn hình trống vài giây đầu trận.

## Watch out
- Tab trình duyệt nằm nền không chạy requestAnimationFrame, nên ảnh chụp tab nền thấy bàn dừng giữa hoạt cảnh; đó không phải lỗi game.
- Loại vòng câu hỏi là UNLOCK và dữ liệu `dig` có dạng mới; phải lên cùng bản backend.

In the code: start-dig.ts (startDig, onShown), dig-stage-3d.ts (paint, preview), dig-match.tsx (hint, onward), dig-view.ts (around, preview).
