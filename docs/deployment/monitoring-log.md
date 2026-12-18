# Nhật ký hệ thống giám sát (Grafana / Prometheus / Loki)

Grafana: `https://monitor.erg.edu.vn`. Toàn bộ cấu hình nằm trong repo backend `erg-spring`, thư mục
`ops/docker/monitor/` và file `ops/docker/compose.monitor.yml`. Trên server không có cấu hình nào sửa tay:
dựng lại máy mới chỉ cần deploy backend như thường lệ.

## Cách dựng lại từ đầu

1. Deploy backend production bằng `ops/docker/deploy.sh` (xem `dedicated-server.md`). Script tự gộp
   `compose.monitor.yml` cho production và mỗi lần deploy đều tạo lại `alertmanager`, `prometheus`, `grafana`,
   `node-exporter`, nên cấu hình mới trong repo có hiệu lực ngay sau deploy.
2. Biến bắt buộc trong `.env.production`: `GRAFANA_PASSWORD`. Tuỳ chọn: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
   (thiếu thì cảnh báo vẫn tính nhưng không gửi đi đâu).
3. Dashboard nạp từ `ops/docker/monitor/grafana/dashboards/*.json` vào thư mục «ERG Operations», quét lại mỗi 30 giây.
   Xoá file thì dashboard tương ứng cũng bị xoá. Sửa dashboard = sửa file JSON rồi mở PR; không sửa tay trên Grafana.
4. Cảnh báo: `ops/docker/monitor/prometheus/alerts.yml`. Mục tiêu scrape: `ops/docker/monitor/prometheus/prometheus.yml`.
5. Staging (`/opt/erg-stg`) không có bộ giám sát riêng; backend staging không được scrape. cAdvisor và node-exporter
   của production vẫn thấy container và tài nguyên của staging vì chạy chung máy.

## 18/12/2026: mở rộng giám sát toàn hệ thống

PR backend: nhánh `ops/monitoring-full` của `erg-spring`. Không thêm container nào, không cài gì lên server.
Thay đổi chỉ có hiệu lực sau khi PR được merge và backend production được deploy.

Khảo sát trước khi làm (chỉ đọc, qua giao diện Grafana):

- 6 dashboard trên Grafana đều ở version 1, khớp với file trong repo, chưa ai sửa tay.
- Đang cháy 1 cảnh báo có từ trước: `NotificationOutboxDeadLetters` (có thông báo hết lượt gửi lại). Chưa xử lý trong đợt này.

Thay đổi:

| Hạng mục | Trước | Sau |
|---|---|---|
| WebSocket `/ws` | không có metric | backend xuất `erg_realtime_*`: số kết nối, lượt theo dõi, kết nối mới, ngắt theo lý do, message vào/ra, ghi thất bại, lỗi theo mã |
| Dashboard | 6 cái, 2 cái tiếng Anh trùng nội dung | 7 cái: «Tổng quan» (trang chủ, thay 2 cái cũ), «API chi tiết», «Backend», «Dữ liệu», «Sức chứa», «Giờ cao điểm», «Log»; có thanh liên kết qua lại |
| JVM, job nền, hàng đợi, Postgres chi tiết, Redis chi tiết, MongoDB, nginx | metric đã có nhưng không có panel | có panel ở «Backend», «Dữ liệu», «Tổng quan» |
| Cảnh báo | khoảng 30 rule | thêm 16 rule: WebSocket rớt hàng loạt, ghi WebSocket thất bại, job nền lỗi/đứng, GC, log ERROR tăng vọt, hết giờ chờ kết nối DB, deadlock, transaction treo, outbox tồn đọng, sự kiện bị cách ly, chuỗi audit hỏng, container bị OOM, Alertmanager gửi lỗi, rule lỗi, log không về |
| Tự giám sát | Prometheus không scrape bộ giám sát | scrape thêm Prometheus, Alertmanager, Loki, Promtail, Grafana (60 giây/lần) |
| Trang chủ Grafana | `server-upgrade-metrics.json` | `erg-overview.json` |

Ảnh hưởng tài nguyên máy production: thêm khoảng vài nghìn chuỗi số liệu trong Prometheus (giới hạn RAM 768 MB,
đang dùng khoảng 160 MB lúc khảo sát). Không thêm tiến trình.

Dashboard bị xoá: `erg-backend-slo` («ERG Backend SLO & Student Activity») và `erg-server-upgrade`
(«ERG Server Upgrade & Operations»). Nội dung đã chuyển sang «Tổng quan», «Backend», «Dữ liệu». Đường dẫn cũ tới
hai dashboard này sẽ không còn mở được. Muốn lấy lại: khôi phục hai file JSON từ lịch sử git của `erg-spring`.

Kết quả sau deploy (18/12/2026, PR erg-spring-boot#197 đã merge và deploy production, kiểm qua giao diện Grafana):

- Trang chủ Grafana là «ERG · Tổng quan»; ba dashboard mới hiện số liệu.
- Backend xuất `erg_realtime_*` (lúc kiểm có 1 kết nối, 1 lượt theo dõi).
- 5 job scrape mới (`prometheus`, `alertmanager`, `loki`, `promtail`, `grafana`) đều UP; 8 nhóm rule nạp không lỗi.
- Hai dashboard cũ **chưa biến mất**: `deploy.sh` chép đè `ops/docker` lên server mà không xoá file đã gỡ khỏi repo, nên
  hai file JSON cũ vẫn nằm ở `/opt/erg/ops/docker/monitor/grafana/dashboards/`. Đã sửa `deploy.sh` (PR erg-spring-boot#198) để
  xoá file dashboard không còn trong commit; hai dashboard cũ sẽ mất ở lần deploy chạy bằng script mới.
- Cảnh báo mới `ModuleEventsQuarantined` kêu ngay: log backend ghi «Quarantined 16 Modulith event publication(s)» mỗi 30 giây,
  lần nào cũng đúng 16. Đây là lỗi có sẵn của backend mà trước giờ không ai thấy, chưa xử lý trong đợt này.
- `NotificationOutboxDeadLetters` vẫn kêu (49 thông báo hết lượt gửi lại), có từ trước.

Bổ sung cùng ngày (PR erg-spring-boot#198):

- Dashboard thứ 8 «ERG · Khi học sinh làm bài»: bắt đầu / lưu câu trả lời / nộp bài mỗi phút, p95, tỷ lệ lỗi, và các nút thắt
  (pool DB, Postgres, MongoDB, CPU, heap, WebSocket) trên một màn hình. Chỉ dùng metric đã có.
- Bỏ panel trùng: 2 biểu đồ ở «Tổng quan» (đã có ở «API chi tiết»), pool HikariCP ở «Sức chứa» (đã có ở «Backend»).
- «Giờ cao điểm»: panel «Phiên Tomcat đang mở» đổi thành «Kết nối realtime đang mở (đỉnh mỗi giờ)».
- Thanh liên kết giữa các dashboard gộp thành một menu «ERG».

Việc còn lại:

- Ngưỡng `RealtimeDisconnectStorm` (trên 70% và từ 30 kết nối đứt bất thường trong 10 phút) là ước lượng ban đầu;
  chỉnh lại sau một tuần có số liệu thật.
- Tìm nguyên nhân 16 sự kiện module bị cách ly lặp lại (xem `ModuleEventRecoveryJob`).

Chưa làm, để sau nếu cần:

- Truy vấn SQL chậm theo câu lệnh (`pg_stat_statements`): phải đổi cấu hình và khởi động lại Postgres production.
- Lỗi JavaScript và tốc độ tải trang phía trình duyệt.
- Scrape backend staging.
