# #584 — Chấm thêm tại trường: thiết kế FE

Ngày 30/12/2026. Theo issue eduriseglobalvn/erg-system#584 (mục 2, 5, 7, 8). Đường dẫn tính từ `src/features/timekeeping/`, đã kiểm trên `origin/dev` (f331faf5). Tên trường dữ liệu là **đề xuất**, chờ so với contract BE.

Nguyên tắc: máy chủ quyết định ngày, khung giờ, trạng thái; FE chỉ hiện. BE chưa trả trường mới → FE y như cũ.

## 1. Admin gán

Màn «Cấu hình chấm công», **tab mới «Chấm tại trường»** (tab «Địa điểm & làm từ xa» đang gắn với form địa điểm, không nhét thêm). Có bộ lọc cơ sở (`SchoolFilter`, `?schoolId=`).

Máy tính:

```
Cấu hình chấm công
Áp dụng theo cơ sở · thay đổi áp dụng ngay từ hôm nay
[Địa điểm & làm từ xa] [Chấm tại trường] [Ca làm việc] [Chính sách công] [Ngày nghỉ & thứ 7]

Cơ sở [ Cơ sở A        v]                                    [+ Gán người]
┌──────────────────────────────────────────────────────────────────────────┐
│ Người        Tiết hằng tuần            Áp dụng              Trạng thái   │
│ Nguyễn A     T2 · 14:00–15:30          01/01/2027–31/03/2027 ● Đang áp dụng  Sửa  Dừng │
│              T4 · 07:30–09:00                                            │
└──────────────────────────────────────────────────────────────────────────┘
```

375 px (mỗi lượt gán một thẻ):

```
Cơ sở [ Cơ sở A      v]
[        + Gán người        ]
┌───────────────────────────┐
│ Nguyễn A   ● Đang áp dụng │
│ T2 14:00–15:30            │
│ T4 07:30–09:00            │
│ 01/01/2027 – 31/03/2027   │
│ [ Sửa ]        [ Dừng ]   │
└───────────────────────────┘
```

Hộp thoại «Gán chấm tại trường» (`ErgDialog`; ở 375 px các ô xếp một cột):

```
Chọn người   [Tìm theo tên hoặc email      ]   (chọn một)
Trường       [ Cơ sở A v ]
Tiết hằng tuần
  [x] Thứ 2 · 14:00–15:30 · Lớp 6A1 · Môn
  [ ] Thứ 4 · 07:30–09:00 · Lớp 7A2 · Môn
Từ ngày [01/01/2027]   Đến ngày [31/03/2027]
                                 [Huỷ] [Lưu lượt gán]
```

| Trạng thái | Chữ hiện |
|---|---|
| Đang tải | khung xương (`ErgSkeleton`) |
| Lỗi | «Có lỗi xảy ra» / «Không tải được danh sách lượt gán.» + «Tải lại» |
| Trống | «Chưa gán ai» / «Người được gán sẽ chấm thêm vào/ra tại trường. Ngày công không đổi.» |
| Trường chưa có địa điểm | «Trường này chưa có địa điểm chấm công.» + nút «Thêm địa điểm» (mở tab «Địa điểm & làm từ xa»); khoá «Gán người» |
| Người không có tiết | «Người này chưa có tiết dạy đã công bố ở trường này.» |
| Người không có quyền chấm công | hiện nguyên câu BE trả về |
| Thiếu dữ liệu | «Chọn một người» · «Chọn ít nhất một tiết» · «Đến ngày phải sau hoặc bằng Từ ngày» |
| Tiết không còn trong lịch | «Tiết này không còn trong lịch» |
| Trạng thái lượt gán | «Đang áp dụng» · «Sắp áp dụng» · «Đã hết hạn» · «Đã dừng» |
| Lưu / dừng xong | toast «Đã lưu lượt gán» · «Đã dừng lượt gán» |
| Xác nhận dừng | «Dừng lượt gán của {tên}?» / «Từ lúc này người này không còn lượt chấm tại trường. Lịch sử đã chấm vẫn giữ nguyên.» — nút «Dừng» |
| BE chưa có API | ẩn tab |

## 2. Khối «Tại trường» trên màn chấm

`PunchTodayPage` dùng chung cổng giáo viên và AMS, cột rộng tối đa 480 px nên máy tính và 375 px cùng một bố cục (máy tính căn giữa). Khi có khối thứ hai, thẻ hiện tại thêm tiêu đề «Công ngày». Hai trường trong ngày → hai khối.

```
Chấm công                                    [📅]
┌ Công ngày ─────────────────────────────────┐
│        (đồng hồ, nút tròn như hiện nay)    │
└────────────────────────────────────────────┘
┌ Tại trường Cơ sở A ────────────────────────┐
│ Tiết 14:00–15:30                           │
│ Chấm vào  từ 13:30      Chưa chấm          │
│ Chấm ra   15:30–16:00   Chưa chấm          │
│ ✓ Trong vùng · cách 35 m                   │
│ [        Chấm vào tại trường        ]      │
└────────────────────────────────────────────┘
Hôm nay …  Công của tôi …  [Tạo đơn]
```

- Chấm ngay trong khối, không sang màn khác, không chụp ảnh.
- Chỉ xin vị trí khi máy chủ nói đang tới lượt chấm (không xin khi chưa tới giờ / đã xong).
- Nút của khối là `outlined`; nút `contained` duy nhất vẫn là nút tròn «Công ngày». Khi công ngày không còn gì để bấm (nút tròn bị khoá) và khối trường đang tới lượt, nút của khối là `contained`.

| Trạng thái | Chữ hiện (trong khối) | Nút |
|---|---|---|
| Không được gán / BE chưa có trường mới | không có khối, không đổi tiêu đề thẻ cũ | — |
| Đang tải, lỗi tải | dùng chung với cả màn («Đang tải…», «Tải lại») | — |
| Chưa tới giờ vào | «Chấm vào mở từ 13:30» | khoá |
| Đang xin vị trí | «Đang xác định vị trí…» | khoá |
| Từ chối quyền vị trí | «Bật quyền vị trí cho trình duyệt để chấm công» | «Thử lại vị trí» |
| Không phải HTTPS | «Cần mở trang bằng HTTPS để lấy vị trí» | khoá |
| Quá lâu / không đọc được | «Lấy vị trí quá lâu, ra chỗ thoáng rồi thử lại» · «Không đọc được vị trí, kiểm tra GPS rồi thử lại» | «Thử lại vị trí» |
| GPS yếu (> `maxAccuracyM`) | «GPS chưa chính xác (±{n} m), ra chỗ thoáng rồi thử lại» | khoá |
| Ngoài vùng | «Ngoài vùng {địa điểm} · cách {n} m (tối đa {r} m)» | khoá |
| Trong vùng, chưa vào | «Trong vùng {địa điểm} · cách {n} m» | «Chấm vào tại trường» |
| Trong vùng nhưng đã trễ | thêm dòng «Đã qua giờ vào tiết {hh:mm}, lượt này sẽ ghi trễ» | «Chấm vào tại trường» |
| Đã vào | «Đã vào lúc 13:52» hoặc «Đã vào lúc 14:05 · trễ 5 phút»; chờ ra: «Chấm ra mở từ 15:30» | khoá tới giờ |
| Tới giờ ra | như «Trong vùng» | «Chấm ra tại trường» |
| Đã đủ | «Đã chấm đủ tại trường · 13:52 – 15:41» | không có nút |
| Hết giờ vào / ra | «Đã hết giờ chấm vào» · «Đã hết giờ chấm ra» (ô lượt đó ghi «Thiếu») | không có nút |
| Kỳ đã chốt | «Kỳ công đã chốt, không chấm được» | khoá |
| Mất mạng | «Cần có mạng để chấm tại trường» (không lưu lại giờ bấm, khác công ngày) | khoá |
| Đang gửi | — | `loading` |
| Gửi xong | toast «Đã chấm vào tại trường» / «… trễ 5 phút» / «Đã chấm ra tại trường» | — |
| Không rõ đã gửi được chưa | «Không kết nối được máy chủ. Bấm lại để thử lại, lượt chấm sẽ không bị trùng.» (giữ nguyên `Idempotency-Key`) | bấm lại |
| Máy chủ từ chối | hiện câu của máy chủ, tải lại `today` | theo trạng thái mới |

## 3. Popup nhắc

```
┌ Bạn chưa chấm vào tại trường ─────┐     375 px: cùng hộp thoại,
│ Cơ sở A · tiết 14:00–15:30        │     rộng gần hết màn hình
│              [Để sau] [Chấm ngay] │
└───────────────────────────────────┘
```

- Tiêu đề: «Bạn chưa chấm vào tại trường» / «Bạn chưa chấm ra tại trường».
- Dùng lại `PunchReminderDialog` (đã lo: không hiện khi đang làm quiz, toàn màn hình, «Để sau»). Khoá «Để sau» tính riêng theo trường.
- Mỗi lần một popup; tại trường hiện **trước** công ngày (khung giờ ngắn hơn).
- «Chấm ngay» mở `/timekeeping#tai-truong` và cuộn tới khối đó. Thông báo đẩy của BE nên trỏ cùng địa chỉ.
- ⚠️ BE **không được** dùng lại `today.reminder` cho lượt tại trường: FE bản cũ sẽ hiện «Bạn chưa chấm vào» (công ngày).

## 4. Admin theo dõi

Thẻ mới «Chấm tại trường» trong `AdminTodayPage`, dưới danh sách chấm công, dùng chung bộ lọc cơ sở và ngày đang có. Ngày hoặc cơ sở không có lượt gán nào → ẩn thẻ.

```
Chấm tại trường
[Tất cả 6] [Đủ 3] [Thiếu 2] [Trễ 1]                     [Tìm nhân sự]
Nhân sự     Cơ sở      Tiết          Vào     Ra      Kết quả
Nguyễn A    Cơ sở A    14:00–15:30   14:05   15:41   ● Trễ 5 phút
Trần B      Cơ sở A    14:00–15:30   —       15:35   ● Thiếu vào
Lê C        Cơ sở B    07:30–09:00   07:10   —       ● Thiếu ra
```

375 px:

```
[Tất cả 6] [Đủ 3]
[Thiếu 2]  [Trễ 1]
[Tìm nhân sự            ]
┌───────────────────────────┐
│ Nguyễn A     ● Trễ 5 phút │
│ Cơ sở A · 14:00–15:30     │
│ Vào 14:05 · Ra 15:41      │
└───────────────────────────┘
```

| Trạng thái | Chữ hiện |
|---|---|
| Kết quả | «Đủ» · «Trễ {n} phút» · «Thiếu vào» · «Thiếu ra» · «Thiếu vào và ra» · «Chưa tới giờ» · «Đang chờ» · «Nghỉ có phép». Vừa trễ vừa thiếu ra: hai chip |
| Lọc «Thiếu» / «Trễ» | một người có thể nằm cả hai; chỉ tính «Thiếu» khi đã hết hạn lượt đó |
| Đang tải / lỗi | khung xương · «Không tải được dữ liệu chấm tại trường.» + «Tải lại» (lỗi thẻ này không làm hỏng cả trang) |
| Lọc không ra ai | «Không có nhân sự phù hợp.» |

## 5. Dùng lại

| Việc | Có sẵn |
|---|---|
| Vị trí | `hooks/use-geolocation.ts`; `components/punch/punch-checks.ts` (`nearestSite`, `geoErrorDetail`) |
| Thẻ, dòng | `components/punch/punch-card.tsx` (`PunchCard`, `CardRow`); giờ: `punch-format.ts` (`hhmm`) |
| Gửi chống trùng | `newIdempotencyKey`, `noAnswer` (`api/`); theo cách của `components/punch/use-punch-attempt.ts` |
| Popup | `components/punch/punch-reminder-dialog.tsx` |
| Chọn người | `admin/settings/person-picker.tsx` (thêm tuỳ chọn chọn một) |
| Lọc cơ sở, URL | `admin/school-filter.tsx`, `admin/use-admin-search.ts` |
| Danh sách lọc + thẻ/bảng | theo `admin/today-people-card.tsx`, `today-people-list.tsx` |
| Hộp thoại, xác nhận, ngày, trạng thái | `components/erg-mui/` (`ErgDialog`, `ErgConfirmDialog`, `ErgSkeleton`, `ErgErrorState`, `ErgEmptyState`, `ErgStatusChip`, `ErgTable`); `DatePicker` như `admin/admin-today-page.tsx` |
| Câu lỗi BE | `components/requests/request-model.ts` (`requestErrorText`) |

**File mới** (mỗi file < 300 dòng): `components/punch/school-punch-card.tsx`, `school-punch-state.ts` (+ test), `use-school-punch.ts`; `admin/settings/school-punch-tab.tsx`, `school-punch-dialog.tsx`; `admin/school-punch-today-card.tsx`; `api/school-punch-api.ts`, `school-punch-query.ts`.

**File sửa:** `punch-today-page.tsx` (151), `punch-reminder-dialog.tsx` (76), `timekeeping-settings-page.tsx` (58), `admin-today-page.tsx` (109), `person-picker.tsx` (54), `timekeeping-types.ts` (119) — đều còn dưới 300. `src/lib/api/api-endpoints.ts` đã **419 dòng** từ trước, chỉ thêm vài dòng đường dẫn, không tách trong ticket này.

## 6. Dữ liệu cần từ API

Mốc giờ là ISO có múi giờ như `serverTime` hiện nay; ngày là `yyyy-MM-dd`.

**a. `GET /me/today` — thêm `schoolPunches[]`** (vắng hoặc rỗng = không hiện gì; người nghỉ phép/công tác/ngày lễ/tiết huỷ: không trả mục)

| Trường | Dùng để |
|---|---|
| `schoolId`, `schoolName` | tiêu đề khối, khoá gửi |
| `sites[]` (`SiteView`: id, name, lat, lng, radiusM) | đo khoảng cách để hiện |
| `periodStart`, `periodEnd` | đầu tiết đầu, cuối tiết cuối |
| `inOpensAt`, `inClosesAt`, `outOpensAt`, `outClosesAt` | câu «mở từ», «đã hết giờ» |
| `in`, `out`: `serverTime`, `lateMinutes` (ở `in`) | trạng thái đã chấm |
| `nextDirection` (`IN`/`OUT`/vắng) | có nút không, nút gì |
| `blockCode`, `blockReason` | lý do khoá nút |
| `reminder` (`IN`/`OUT`/vắng) | popup — **tách khỏi** `today.reminder` |

`maxAccuracyM` dùng trường sẵn có ở `today`.

**b. Chấm** — `POST` riêng, header `Idempotency-Key`. Gửi: `schoolId`, `direction`, `lat`, `lng`, `accuracyM`, `mockReported`. Nhận: `direction`, `serverTime`, `lateMinutes`. Lỗi: `code` + câu tiếng Việt, trong đó có số mét khi ngoài vùng (`OUTSIDE_PUNCH_ZONE`, `GPS_TOO_WEAK`, `OUTSIDE_PUNCH_WINDOW`, `PERIOD_LOCKED`, `ASSIGNMENT_NOT_FOUND`).

**c. Admin gán**

| API | Trường |
|---|---|
| Danh sách theo `schoolId` | `id`, `userId`, `userName`, `schoolId`, `from`, `to`, `status` (`ACTIVE`/`UPCOMING`/`ENDED`/`STOPPED`), `slots[]`: `slotId`, `weekday` (1–7), `start`, `end` (`HH:mm`), `className`, `subjectName`, `missing` (không còn trong lịch) |
| Tiết để chọn theo `userId` + `schoolId` | `hasSite`, `slots[]` như trên |
| Tạo / sửa | `userId`, `schoolId`, `slotIds[]`, `from`, `to` |
| Dừng | theo `id` |

Không dùng được `admin/teaching/periods` có sẵn: trả từng buổi theo ngày, không phải tiết hằng tuần, không có khoá tiết.

**d. Admin theo dõi** — `GET ?date=&schoolId=` (bỏ `schoolId` = mọi trường trong quyền): `rows[]` gồm `userId`, `name`, `schoolId`, `schoolName`, `periodStart`, `periodEnd`, `inAt`, `outAt`, `lateMinutes`, `inState` (`ON_TIME`/`LATE`/`MISSING`/`PENDING`), `outState` (`DONE`/`MISSING`/`PENDING`), `onLeave`. `MISSING` do máy chủ quyết khi hết hạn; `PENDING` hiện «Chưa tới giờ» (trước giờ mở) hoặc «Đang chờ».

## 7. Kiểm thử (đợt 2)

Test trước: bảng trạng thái của `school-punch-state.ts`; không được gán → màn và popup y như cũ; chấm trường không đụng công ngày và ngược lại; gửi lại giữ khoá. Kiểm UI thật ở 375 px và máy tính: từ chối vị trí, ngoài bán kính, mất mạng. API trình duyệt dùng không vượt quá Safari 15.

## 8. Cần chủ dự án chốt

| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Nhận lượt vào trễ tới khi nào? | Tới lúc hết tiết cuối |
| 2 | Không chấm vào thì có cho chấm ra không? | Có; admin thấy «Thiếu vào», phân biệt được với không tới |
| 3 | Nhắc lúc nào? | Vào: lúc mở chấm vào (trước tiết 30 phút). Ra: lúc hết tiết. Mỗi loại một lần/ngày |
| 4 | Admin có cần xem theo khoảng ngày ngay đợt này? | Chưa; xem từng ngày trước, khoảng ngày/xuất file làm sau (BE và issue đang ghi có cả khoảng ngày) |
| 5 | Chấm tại trường có cần ảnh khuôn mặt không? | Không; chỉ vị trí |
