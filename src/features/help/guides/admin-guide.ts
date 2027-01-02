import { installChapter } from "@/features/help/guides/install-chapter";
import type { HelpGuide } from "@/features/help/help-types";

const adminGuide: HelpGuide = {
  title: "Hướng dẫn cho quản trị và phòng đào tạo",
  intro: "Các bước dưới đây đi theo thứ tự công việc: tạo trường, nhập học sinh, tạo tài khoản nhân sự, xếp lịch, soạn nội dung, theo dõi việc học, gửi thông báo và duyệt chấm công.",
  chapters: [
    {
      id: "bat-dau",
      title: "Bắt đầu",
      steps: [
        { text: "Mở trang đăng nhập ERG. Nhập tài khoản và «Mật khẩu», rồi nhấn «Đăng nhập»." },
        { text: "Chỉ tick «Ghi nhớ đăng nhập» trên máy của riêng bạn.", warning: "Máy dùng chung thì không tick, và nhớ đăng xuất khi xong việc." },
        {
          text: "Quên mật khẩu: nhấn «Quên mật khẩu?» và làm theo hướng dẫn trên màn hình. Thường bạn cần liên hệ quản trị viên ERG để được cấp lại.",
          note: "Nhập sai liên tục quá nhiều lần trong vài phút thì tài khoản bị tạm khoá khoảng 5 phút.",
        },
        { text: "Sau khi vào, menu nằm bên trái, chia nhóm «Trường & lớp», «Học tập», «Chấm công», «Hệ thống». Trên điện thoại, các mục chính nằm ở thanh dưới cùng; nhấn «Tất cả» để mở mọi chức năng." },
        { text: "Tìm nhanh một chức năng: nhấn ô «Tìm kiếm...» cuối menu (hoặc Ctrl + K) rồi gõ tên, ví dụ “duyệt đơn”." },
        { text: "«Trang chủ» có các việc cần làm hôm nay và nút tắt «Thêm trường», «Tạo tài khoản nhân sự»." },
        { text: "Phòng đào tạo dùng chung cổng này. Bạn chỉ thấy những mục được cấp quyền.", note: "Thiếu mục nào, hãy báo người quản trị gán thêm nhóm quyền cho bạn ở «Tài khoản nhân sự»." },
      ],
    },
    {
      id: "truong-hoc",
      title: "Tạo trường học",
      steps: [
        { text: "Vào «Trường & lớp» → «Danh sách trường»." },
        { text: "Nhấn «Thêm trường». Điền tên trường và các thông tin bắt buộc, rồi lưu." },
        { text: "Nhấn vào một trường trong danh sách để xem và sửa thông tin của trường." },
        { text: "Kiểm tra lại tên trường trước khi nhập học sinh, vì danh sách lớp sẽ gắn vào trường này." },
        { text: "«Giáo viên phụ trách»: gán giáo viên cho lớp ở từng trường. Giáo viên chỉ thấy trường và lớp mình được gán trong cổng giáo viên." },
      ],
    },
    {
      id: "nhap-hoc-sinh",
      title: "Nhập danh sách học sinh",
      intro: "Có hai cách: chọn file Excel/CSV, hoặc dán đường dẫn Google Sheet.",
      steps: [
        { text: "Vào «Trường & lớp» → «Người học», chọn trường." },
        { text: "Cách 1 – file: nhấn «Import danh sách lớp», rồi «Chọn file lớp». Chấp nhận file .xlsx, .xls hoặc .csv." },
        { text: "Cách 2 – Google Sheet: chọn «Nhập học sinh từ Google Sheet». Dán «Đường dẫn Google Sheets» và chọn «Tab Sheet cần đọc».", note: "Sheet phải được chia sẻ cho người có đường dẫn xem được." },
        { text: "Xem «Bảng xem trước dữ liệu học sinh». Dòng có nhãn «Cần kiểm tra» là dòng bị thiếu hoặc sai thông tin." },
        { text: "Sửa ngay trên bảng xem trước (họ tên, lớp, ngày sinh…). Lỗi nhiều thì sửa file gốc rồi nhập lại. Khi không còn lỗi, nhấn «Xác nhận lưu»." },
        { text: "Chỉ có vài học sinh? Dùng «Tạo một lớp thủ công» thay vì nhập file." },
        { text: "Sau khi lưu, xem lại ở «Người học».", warning: "Không nhập cùng một file hai lần. Nếu lỡ nhập, kiểm tra học sinh bị trùng trước khi giao bài." },
      ],
    },
    {
      id: "nhan-su",
      title: "Tài khoản nhân sự và quyền",
      steps: [
        { text: "Vào «Hệ thống» → «Tài khoản nhân sự»." },
        { text: "Nhấn «Tạo tài khoản nhân sự». Điền «Họ và tên», «Mã nhân viên», «Phòng ban», «Chức danh»… rồi lưu." },
        { text: "Mở một người trong danh sách để xem hồ sơ. Ở thẻ vai trò, dùng «Gán nhóm quyền» để chọn quyền cho người đó." },
        { text: "Người nghỉ việc: dùng «Khoá tài khoản». Khi cần mở lại: «Mở khoá tài khoản».", note: "Khoá thay vì xoá để giữ lại lịch sử dạy và chấm công." },
        { text: "«Hệ thống» → «Nhật ký đăng nhập» cho biết ai đăng nhập khi nào và từ đâu." },
        { text: "«Hệ thống» → «Quản lý truy cập»: xem ai được làm gì, ở đâu; cấp hoặc thu hồi quyền cho từng người hay cả nhóm; bật tắt từng việc của một vai trò. Chỉ muốn xem một vai trò làm được gì thì mở thẻ «Vai trò» rồi chọn vai trò đó.", note: "Bật một việc cho vai trò là mọi người đang giữ vai trò đó làm được ngay. Xem ô «Thay đổi chưa lưu» trước khi lưu." },
        { text: "«Hệ thống» → «Nhật ký hệ thống»: ai đã làm gì, lúc nào, trên toàn hệ thống. Có bộ lọc và nút xuất file." },
      ],
    },
    {
      id: "lich-giang-day",
      title: "Lịch giảng dạy và sổ đầu bài",
      steps: [
        { text: "Vào «Lịch giảng dạy» để xem lịch dạy của tất cả giáo viên." },
        { text: "Dùng ô lọc giáo viên để chỉ xem lịch của một người." },
        { text: "Khi hai tiết bị trùng giờ hoặc trùng giáo viên, lịch sẽ báo. Sửa tiết đó trước khi lưu." },
        { text: "Bấm «Học tập» → «Sổ đầu bài» để xem giáo viên đã ghi sổ đầu bài chưa." },
        { text: "Ở đó, chọn «Tất cả trường» để đọc sổ của mọi trường, chọn một trường để đọc riêng trường đó, hoặc bấm tên giáo viên để xem người đó dạy ở những trường nào. Khi đang xem một giáo viên, bấm «Xác nhận sổ» để khoá sổ tuần đó; giáo viên muốn sửa phải xin và bạn bấm «Mở lại sổ»." },
      ],
    },
    {
      id: "noi-dung",
      title: "Nội dung: môn học và bài tập",
      intro: "Mục «Học tập» là nơi soạn mọi thứ giáo viên sẽ giao cho lớp.",
      steps: [
        { text: "«Học tập» → «Cấu trúc môn học»: tổ chức môn học, module, chủ đề, bài học và khung chương trình. Các lớp dùng chung cấu trúc này." },
        { text: "«Học tập» → «Bài tập»: danh sách bài luyện tập và kiểm tra để giáo viên giao cho lớp. Nhấn «Tạo bài tập» để thêm bài mới.", note: "Sửa cấu trúc môn học trước: bài tập trong chương trình gắn vào chủ đề." },
        { text: "Mở một bài để xem thuộc tính và câu hỏi của bài. Dùng «Thêm câu hỏi» để soạn từng câu, hoặc «Nhập từ Excel» để nhập nhiều câu một lần." },
      ],
    },
    {
      id: "giam-sat",
      title: "Theo dõi việc học",
      steps: [
        { text: "«Trường & lớp» → «Giám sát đào tạo»: xem tiến độ học và làm bài theo trường, khối, lớp." },
        { text: "«Trường & lớp» → «Bảng điểm lớp»: điểm các bài học sinh đã nộp, theo chủ đề hoặc từng lượt làm." },
        { text: "«Học tập» → «Thi đua»: xem bảng xếp hạng từng lớp. Gạt «Hiện xếp hạng cho học sinh» để bật hoặc tắt bảng xếp hạng với học sinh lớp đó." },
        { text: "«Học tập» → «Sự kiện»: mở sự kiện nhân XP, tăng tỷ lệ trứng Huyền thoại, ấp nhanh hoặc ưu tiên một loài, mức từ 1 đến 3. Sự kiện đang chạy và sắp chạy hiện ở đầu trang." },
        { text: "«Học tập» → «PET học sinh»: xem PET của học sinh. Đây cũng là tab «PET» trong «Thi đua»." },
        { text: "«Học tập» → «Thảo luận»: xem bài viết và bình luận của học sinh theo lớp; ẩn hoặc xoá nội dung không phù hợp." },
        { text: "«Học tập» → «Chủ đề tự ôn»: chọn chủ đề học sinh được tự ôn. Chủ đề bị tắt sẽ ẩn khỏi màn Tự ôn của học sinh." },
      ],
    },
    {
      id: "hop-thu",
      title: "Hộp thư và gửi thông báo",
      steps: [
        { text: "«Hộp thư» có hai ô: «Nhận» và «Gửi đi». Trong «Nhận», đơn chấm công chờ duyệt nằm trên cùng, bấm «Duyệt» hoặc «Từ chối» ngay tại đó; tin nhắn hỗ trợ của cùng một người gộp thành một dòng, bấm để xem từng tin." },
        { text: "Nhấn «Gửi thông báo» để soạn thông báo cho giáo viên hoặc học sinh. Chọn người nhận, viết nội dung, rồi chọn «Gửi ngay» hoặc «Hẹn giờ».", warning: "Kiểm tra lại người nhận trước khi gửi." },
        { text: "Trong «Gửi đi» có «Đã gửi», «Lên lịch» và «Nháp». «Đã gửi» cho biết số thông báo đã gửi trong tháng, tỉ lệ đã xem và số người chưa xác nhận đã đọc. Nhấn vào một thông báo để xem chi tiết." },
        { text: "Số trên mục «Hộp thư» ở menu là số tin chưa đọc cộng số đơn chờ duyệt." },
      ],
    },
    {
      id: "ho-tro",
      title: "Hỗ trợ",
      steps: [
        { text: "«Hệ thống» → «Hỗ trợ» → «Báo lỗi»: các lỗi giáo viên và học sinh gửi cho IT. Mở từng báo lỗi để xem trang, trình duyệt và nội dung; chọn người xử lý và nhấn «Đổi trạng thái» khi xong." },
        { text: "«Học tập» → «Quản lý chat» → «Tin bị báo cáo»: đọc lý do và đoạn tin, rồi chọn không vi phạm, nhắc nhở, khoá chat 1, 3, 7 ngày hoặc khoá đến khi mở lại. Hệ thống gợi ý mức theo số lần vi phạm. Nhắc nhở và khoá đều ẩn tin, báo cho học sinh và giáo viên chủ nhiệm." },
        { text: "«Quản lý chat» còn có: học sinh đang bị khoá (mở lại tại đây), khoá chat theo trường hoặc từng lớp, và danh sách từ cấm học sinh không gửi được." },
      ],
    },
    {
      id: "cham-cong",
      title: "Chấm công",
      steps: [
        { text: "«Chấm công» → «Chấm công hôm nay»: ai đã chấm vào, chấm ra trong ngày." },
        { text: "Lượt chấm có nhãn như «Chấm ngoài vùng 180 m» cần bạn xem lại và quyết định." },
        { text: "«Duyệt đơn»: tài khoản Quản trị, Giám đốc và Phòng đào tạo duyệt được mọi loại đơn, một người duyệt là xong. Mở từng đơn, đọc lý do, rồi nhấn «Duyệt» hoặc «Từ chối». Duyệt nhầm thì mở lại đơn và nhấn «Thu hồi đơn», công ngày đó được tính lại." },
        { text: "Sửa công một ngày bị sai: vào «Bảng công», nhấn vào ô ngày của người đó, sửa giờ vào hoặc giờ ra, ghi lý do rồi «Lưu sửa công».", note: "Giáo viên nhận được thông báo và mọi lần sửa đều có nhật ký. Kỳ đã chốt thì phải «Mở lại kỳ» trước." },
        { text: "«Bảng công» và «Công tiết dạy»: xem tổng công theo tháng. Có thể «Xuất Excel»." },
        { text: "Chốt tháng: hệ thống báo trước nếu còn người trong hạn giải trình (31 ngày kể từ ngày thiếu) hoặc còn tiết chưa ghi sổ đầu bài. Chỉ nhấn «Vẫn chốt» khi chắc chắn; tháng công tiết dạy đã chốt vẫn có «Mở lại tháng»." },
        { text: "«Cấu hình chấm công»: ca làm và chính sách công dùng chung cả công ty; địa điểm theo từng cơ sở; ngày nghỉ (nút «Thêm ngày nghỉ»).", warning: "Sửa cấu hình ảnh hưởng tới cả trung tâm. Chỉ người phụ trách mới nên sửa." },
      ],
    },
    installChapter([
      { text: "Trang quản trị cần có mạng. Khi mất mạng, thanh trên cùng sẽ báo đang offline. Chờ có mạng lại rồi mới lưu." },
    ]),
  ],
};

export default adminGuide;
