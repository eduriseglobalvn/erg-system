# #584 — Chấm thêm tại trường: thiết kế FE

Ngày 30/12/2026. Theo issue eduriseglobalvn/erg-system#584 (mục 2, 5, 7, 8). Đường dẫn tính từ `src/features/timekeeping/`, đã kiểm trên `origin/dev` (f331faf5). Tên trường dữ liệu theo contract BE đã đồng bộ (`contracts/backend/`). Khi khác ticket thì ticket (mục 8) đúng.

Nguyên tắc: máy chủ quyết định ngày, khung giờ, trạng thái; FE chỉ hiện. BE chưa trả trường mới → FE y như cũ.

## 1. Admin gán

Màn «Cấu hình chấm công», **tab mới «Chấm tại trường»** (tab «Địa điểm & làm từ xa» đang gắn với form địa điểm, không nhét thêm). Có bộ lọc cơ sở (`SchoolFilter`, `?schoolId=`).

Một danh sách ở mọi bề rộng (không dùng bảng): mỗi lượt gán là một dòng gồm tên + trạng thái, các tiết, khoảng ngày; «Sửa» / «Dừng» nằm bên phải (xuống dòng ở màn hẹp).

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
Trường       [ Cơ sở A v ]
Chọn người   [ gõ tên v ]   (giáo viên đang dạy ở trường đó)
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
| Trường chưa có địa điểm | «Trường này chưa có địa điểm chấm công.» + nút «Thêm địa điểm» (mở tab «Địa điểm & làm từ xa»); khoá «Gán người». Trong hộp thoại, chọn trường chưa có địa điểm cũng có nút đó (mở đúng trường đang chọn) và khoá «Lưu lượt gán» — kể cả khi chỉ đổi «Đến ngày», vì máy chủ từ chối mọi lần sửa (`SCHOOL_HAS_NO_SITE`) |
| Không tải được người hoặc tiết trong hộp thoại | câu lỗi + «Tải lại» |
| Đổi tiết của lượt đã bắt đầu | «Đổi tiết áp dụng từ ngày mai. Hôm nay vẫn theo các tiết cũ.»; khoá «Từ ngày» |
| Người không có tiết | «Người này chưa có tiết dạy đã công bố ở trường này từ ngày đã chọn.» |
| Người không có quyền chấm công | hiện nguyên câu BE trả về |
| Thiếu dữ liệu | «Chọn một người» · «Chọn ít nhất một tiết» · «Ngày bắt đầu phải từ hôm nay» · «Đến ngày phải từ hôm nay» · «Đổi tiết áp dụng từ ngày mai, nên Đến ngày phải từ ngày mai» · «Đến ngày phải sau hoặc bằng Từ ngày» |
| Tiết không còn trong lịch | «Tiết này không còn trong lịch» |
| Trạng thái lượt gán | «Đang áp dụng» · «Sắp áp dụng» · «Đã hết hạn» · «Đã dừng» |
| Lưu / dừng xong | toast «Đã lưu lượt gán» · «Đã dừng lượt gán» |
| Xác nhận dừng | «Dừng lượt gán của {tên}?» / «Từ lúc này người này không còn lượt chấm tại trường. Lịch sử đã chấm vẫn giữ nguyên.» — nút «Dừng». Lượt «Sắp áp dụng»: «Lượt gán này sẽ không được áp dụng.» |
| Đổi «Từ ngày» làm rơi tiết đã chọn | «Không có trong lịch từ ngày đã chọn nên sẽ không được lưu: {các tiết}» |
| Không tải được địa điểm của trường | «Không tải được địa điểm của trường.» + «Tải lại» |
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
│ Chấm vào  từ 13:00      Chưa chấm          │
│ Chấm ra   15:30–16:30   Chưa chấm          │
│ ✓ Trong vùng · cách 35 m                   │
│ [        Chấm vào tại trường        ]      │
└────────────────────────────────────────────┘
Hôm nay …  Công của tôi …  [Tạo đơn]
```

- Tải lại `today` khi tới mỗi mốc `inOpensAt`, giờ hết tiết, `outClosesAt`.
- Chấm ngay trong khối, không sang màn khác, không chụp ảnh.
- Chỉ theo dõi vị trí khi đang tới lượt chấm; mỗi lần xin lại (kể cả khi quay lại trang) thì bỏ vị trí cũ.
- Nút của khối là `outlined`; nút `contained` duy nhất vẫn là nút tròn «Công ngày». Khi công ngày không còn gì để bấm (nút tròn bị khoá) và khối trường đang tới lượt, nút của khối là `contained`.

| Trạng thái | Chữ hiện (trong khối) | Nút |
|---|---|---|
| Không được gán / BE chưa có trường mới | không có khối, không đổi tiêu đề thẻ cũ | — |
| Đang tải, lỗi tải | dùng chung với cả màn («Đang tải…», «Tải lại») | — |
| Chưa tới giờ vào | «Chấm vào mở từ 13:00» | khoá |
| Đang xin vị trí | «Đang xác định vị trí…» | khoá |
| Từ chối quyền vị trí | «Bật quyền vị trí cho trình duyệt để chấm công» | «Thử lại vị trí» |
| Không phải HTTPS | «Cần mở trang bằng HTTPS để lấy vị trí» | khoá |
| Quá lâu / không đọc được | «Lấy vị trí quá lâu, ra chỗ thoáng rồi thử lại» · «Không đọc được vị trí, kiểm tra GPS rồi thử lại» | «Thử lại vị trí» |
| GPS yếu (> `maxAccuracyM`) | «GPS chưa chính xác (±{n} m), ra chỗ thoáng rồi thử lại» | khoá |
| Ngoài vùng | «Ngoài vùng {địa điểm} · cách {n} m (tối đa {r} m)» | khoá |
| Trong vùng, chưa vào | «Trong vùng {địa điểm} · cách {n} m» | «Chấm vào tại trường» |
| Trong vùng nhưng đã trễ (`lateMinutesIfNow` > 0) | thêm dòng «Đã qua giờ vào tiết {hh:mm}, lượt này sẽ ghi trễ» | «Chấm vào tại trường» |
| Đã vào | «Đã vào lúc 13:52» hoặc «Đã vào lúc 14:05 · trễ 5 phút»; chờ ra: «Chấm ra mở từ 15:30» | khoá tới giờ |
| Tới giờ ra | như «Trong vùng» | «Chấm ra tại trường» |
| Đã đủ | «Đã chấm đủ tại trường · 13:52 – 15:41» | không có nút |
| Hết giờ vào / ra | «Đã hết giờ chấm vào» · «Đã hết giờ chấm ra» (ô lượt đó ghi «Thiếu») | không có nút |
| Kỳ đã chốt | «Kỳ công đã chốt, không chấm được» | khoá |
| Mất mạng | «Cần có mạng để chấm tại trường» (không lưu lại giờ bấm, khác công ngày) | khoá |
| Đang gửi | — | `loading` |
| Gửi xong | toast «Đã chấm vào tại trường» / «… trễ 5 phút» / «Đã chấm ra tại trường» | — |
| Không rõ đã gửi được chưa | «Không kết nối được máy chủ. Bấm lại để thử lại, lượt chấm sẽ không bị trùng.» (giữ nguyên `Idempotency-Key`) | bấm lại |
| Máy chủ từ chối | toast câu của máy chủ (khối có thể biến mất), tải lại `today` | theo trạng thái mới |
| Máy chủ không đọc được lịch dạy (503 `SCHEDULE_UNAVAILABLE`) | hiện câu của máy chủ trong khối, giữ `Idempotency-Key` | bấm lại |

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
- «Chấm ngay» mở `/timekeeping#tai-truong-<schoolId>` và cuộn tới thẻ của trường đó; `#tai-truong` trơn hoặc trường không còn thì cuộn tới khối đầu. Thông báo đẩy của BE dùng cùng địa chỉ.
- Máy chủ quyết định lúc nào còn nhắc: nhắc vào còn hiệu lực tới 90 phút sau khi tiết đầu bắt đầu (hoặc tới hết tiết cuối nếu sớm hơn); hệ thống quét 5 phút một lần.
- ⚠️ BE **không được** dùng lại `today.reminder` cho lượt tại trường: FE bản cũ sẽ hiện «Bạn chưa chấm vào» (công ngày).

## 4. Admin theo dõi

Thẻ mới «Chấm tại trường» trong `AdminTodayPage`, dưới danh sách chấm công, dùng chung bộ lọc cơ sở và ngày đang có. Ngày hoặc cơ sở không có lượt gán nào → ẩn thẻ. Xem từng ngày (khoảng ngày làm sau). Người đã nghỉ việc hoặc mất quyền chấm công không hiện «Thiếu» (máy chủ lọc). Chip lọc và ô tìm cao 44 px.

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
| Kết quả | «Không phải chấm» (cả hai lượt không bắt buộc) · «Đã vào» / «Đã ra» (lượt kia không bắt buộc) · «Đã vào, chờ giờ ra» · «Đã vào, chưa ra» · «Đủ» · «Trễ {n} phút» · «Thiếu vào» · «Thiếu ra» · «Thiếu vào và ra» · «Chưa tới giờ» · «Đang chờ» · «Nghỉ có phép». Vừa trễ vừa thiếu ra: hai chip |
| Lọc «Thiếu» / «Trễ» | một người có thể nằm cả hai; chỉ tính «Thiếu» khi đã hết hạn lượt đó |
| Đang tải / lỗi | đang tải: không hiện gì · «Không tải được dữ liệu chấm tại trường.» + «Tải lại» (lỗi thẻ này không làm hỏng cả trang) |
| Lọc không ra ai | «Không có nhân sự phù hợp.» |

## 5. Dùng lại

| Việc | Có sẵn |
|---|---|
| Vị trí | `hooks/use-geolocation.ts`; `components/punch/punch-checks.ts` (`nearestSite`, `geoErrorDetail`) |
| Thẻ, dòng | `components/punch/punch-card.tsx` (`PunchCard`, `CardRow`); giờ: `punch-format.ts` (`hhmm`) |
| Gửi chống trùng | `newIdempotencyKey`, `noAnswer` (`api/`); theo cách của `components/punch/use-punch-attempt.ts` |
| Popup | `components/punch/punch-reminder-dialog.tsx` |
| Chọn người | MUI `Autocomplete` trên `candidates`; tìm bỏ dấu bằng `matchesStudentName` |
| Lọc cơ sở, URL | `admin/school-filter.tsx`, `admin/use-admin-search.ts` |
| Danh sách lọc + thẻ/bảng | theo `admin/today-people-card.tsx`, `today-people-list.tsx` |
| Hộp thoại, xác nhận, ngày, trạng thái | `components/erg-mui/` (`ErgDialog`, `ErgConfirmDialog`, `ErgSkeleton`, `ErgErrorState`, `ErgEmptyState`, `ErgStatusChip`, `ErgTable`); `DatePicker` như `admin/admin-today-page.tsx` |
| Câu lỗi BE | `components/requests/request-model.ts` (`requestErrorText`) |

**File mới** (mỗi file < 300 dòng): `components/punch/school-punch-card.tsx`, `school-punch-state.ts` (+ test), `use-school-punch.ts`; `admin/settings/school-punch-tab.tsx`, `school-punch-dialog.tsx`; `admin/school-punch-today-card.tsx`; `api/school-punch-api.ts`, `school-punch-query.ts`.

**File sửa:** `punch-today-page.tsx` (151), `punch-reminder-dialog.tsx` (76), `timekeeping-settings-page.tsx` (58), `admin-today-page.tsx` (109), `timekeeping-types.ts` (119) — đều còn dưới 300. `src/lib/api/api-endpoints.ts` đã **419 dòng** từ trước, chỉ thêm đường dẫn chấm của giáo viên. Đường dẫn phần admin nằm ở `src/lib/api/school-punch-endpoints.ts` để không vào chunk `shell` (đang sát giới hạn).

## 5b. Ba mốc giờ (chủ dự án chốt 31/12/2026)

«Cấu hình chấm công» → «Chính sách công», nhóm riêng «Chấm tại trường», áp dụng toàn công ty, tách khỏi giờ công ngày.

| Trường API | Nhãn | Mặc định (máy chủ) | Khoảng |
|---|---|---|---|
| `schoolInOpensBeforeMin` | Mở chấm vào trước tiết đầu | 60 phút | 5–240 |
| `schoolInRemindBeforeMin` | Nhắc chấm vào trước tiết đầu | 30 phút | 0 đến mốc mở |
| `schoolOutClosesAfterMin` | Đóng chấm ra sau tiết cuối | 60 phút | 5–240 |

- Dùng ô số, kiểm khoảng, «có thay đổi» và nút lưu sẵn có. Nhắc sớm hơn giờ mở: «Nhắc chấm vào không được sớm hơn giờ mở chấm vào», khoá lưu.
- Ví dụ sống dưới nhóm: «Tiết 14:00–15:30: chấm vào từ 13:00, nhắc lúc 13:30, chấm ra tới 16:30». Một mốc đang sai thì ẩn dòng ví dụ.
- Đổi mốc áp dụng ngay từ hôm nay, ngày đã qua giữ nguyên. Khung giờ không lấn sang ngày khác (mở sớm nhất 00:00, đóng muộn nhất 23:59:59) — máy chủ tính.
- BE cũ không trả trường: ẩn cả nhóm, không gửi trường nào.
- Thẻ, popup và bảng theo dõi chỉ hiện giờ máy chủ trả về, không tự cộng trừ.

## 6. Dữ liệu từ API

Theo mục 3 của thiết kế BE (`erg-spring-boot`, `docs/superpowers/specs/2026-12-30-584-cham-them-tai-truong-design.md`), không chép lại ở đây. Những điểm FE dựa vào:

- Hộp thoại gán: `candidates?schoolId=` (chọn trường trước, rồi người), `period-options` (`hasSite`, `slots[]`, `slotId` là chuỗi mờ).
- Sửa lượt đã bắt đầu: chỉ đổi «Đến ngày» thì sửa tại chỗ; đổi tiết thì áp dụng từ ngày mai, có `id` mới. Sau mỗi lần ghi FE tải lại danh sách.
- Người chấm: `schoolPunches[]` trong `today` (có `lateMinutesIfNow`, `reminder` riêng).
- Theo dõi: `inState`/`outState` có thêm `NOT_OPEN` (hiện «Chưa tới giờ»; `PENDING` hiện «Đang chờ»); `onLeave: true` thì cả hai là `null`; lượt không bắt buộc cũng `null` (chữ hiện theo mục 4).

## 7. Kiểm thử (đợt 2)

Test trước: bảng trạng thái của `school-punch-state.ts`; không được gán → màn và popup y như cũ; chấm trường không đụng công ngày và ngược lại; gửi lại giữ khoá. Kiểm UI thật ở 375 px và máy tính: từ chối vị trí, ngoài bán kính, mất mạng. API trình duyệt dùng không vượt quá Safari 15.

## 8. Chủ dự án đã chốt (30/12/2026)

1. Vào trễ được nhận tới hết tiết được gán cuối, ghi «trễ X phút».
2. Chưa vào vẫn chấm ra được; admin thấy «Thiếu vào», không bao giờ tính là «Đủ». Máy chủ chỉ nhắc ra người đã chấm vào; FE hiện popup đúng theo `schoolPunches[].reminder`, không tự suy.
3. Tiết dời sang hôm khác: admin thấy «Tiết này không còn trong lịch» và gán lại.
4. Nghỉ nửa ngày chỉ miễn tiết của buổi đó (máy chủ xử lý).
5. Theo dõi theo từng ngày. Không chụp ảnh khuôn mặt.
6. Một ngày nhiều tiết ở cùng trường: một cặp vào/ra. Nhiều trường: mỗi trường một cặp, nhắc riêng.
7. Tiết đổi giờ trong cùng thứ, cùng buổi (cùng số tiết, hoặc trùng ít nhất một số tiết) thì tự đi theo.
8. Thứ 7 đặt là ngày nghỉ nhưng có tiết được gán: vẫn chấm tại trường.
9. Thiếu hoặc trễ không trừ công, không tính đi muộn.
10. (31/12) Ba mốc giờ ở mục 5b thay mọi số 30 phút cố định trước đó.
