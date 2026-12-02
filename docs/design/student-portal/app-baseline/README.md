Ảnh chuẩn lớp 3 (ứng dụng): màn cổng học sinh như ứng dụng đang vẽ, chụp trên CI Linux (ubuntu-24.04, Chromium của Playwright) @2x.
Job `student-design` so khớp chặt với các ảnh này (`maxDiffPixelRatio` 0.001) và đỏ khi giao diện đổi.
Ảnh canvas thiết kế (`../baseline-by-id/`) chỉ còn được so để ghi chú (annotation `design-diff`), không làm đỏ job: chưa lần nào khớp (xem `../diff-report.md`).

Cập nhật khi đổi giao diện có chủ đích:
1. Đẩy nhánh, để job `student-design` chạy và đỏ.
2. Tải artifact `playwright-report-student-design`, lấy `test-results/**/app-baseline/<Id>-actual.png` và chép thành `app-baseline/<Id>.png`.
3. Mở ảnh xem, rồi ghi vào mô tả PR: "Chủ dự án đã duyệt thay đổi giao diện: <link canvas bản mới>" (spec 2026-11-12 mục 9.6).

Không chụp trên Windows/macOS: font và khử răng cưa khác Linux nên CI sẽ đỏ.
