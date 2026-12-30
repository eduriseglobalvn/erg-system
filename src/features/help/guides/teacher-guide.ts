import { installChapter } from "@/features/help/guides/install-chapter";
import { teacherNews } from "@/features/help/guides/teacher-news";
import type { HelpGuide } from "@/features/help/help-types";

const teacherGuide: HelpGuide = {
  title: "Hướng dẫn cho giáo viên",
  intro: "Các bước đi theo một ngày dạy: xem lịch, chấm công, điểm danh và ghi sổ, giao bài, theo dõi và hỗ trợ học sinh.",
  chapters: [
    teacherNews,
    {
      id: "bat-dau",
      title: "Bắt đầu",
      steps: [
        { text: "Mở trang đăng nhập ERG. Nhập tài khoản và «Mật khẩu», rồi nhấn «Đăng nhập»." },
        {
          text: "Quên mật khẩu: nhấn «Quên mật khẩu?». Bạn cần liên hệ quản trị viên ERG để được cấp lại.",
          note: "Nhập sai liên tục quá nhiều lần trong vài phút thì tài khoản bị tạm khoá khoảng 5 phút.",
        },
        { text: "Trên máy tính, menu nằm bên trái, xếp theo nhóm; nhấn tên nhóm để thu gọn hoặc mở lại. Trên điện thoại, dùng thanh dưới cùng: «Hôm nay», «Lịch», «Học tập», «Hộp thư», «Chấm công»." },
        { text: "Các mục khác trên điện thoại (Điểm danh, Sổ đầu bài, Bảng điểm…) nằm trong «Tất cả», nút cuối của thanh dưới." },
        { text: "«Hôm nay» cho biết hôm nay bạn dạy tiết nào, lớp nào." },
      ],
    },
    {
      id: "lich",
      title: "Xem lịch dạy",
      steps: [
        { text: "Vào «Lịch dạy». Lịch hiện các tiết bạn được xếp dạy." },
        { text: "Nhấn «Hôm nay» để quay về ngày hiện tại. Dùng nút trước/sau để đổi tuần." },
        { text: "Nhấn vào một tiết để xem lớp, phòng và giờ học." },
        { text: "Thấy lịch sai (thiếu tiết, sai lớp)? Báo phòng đào tạo sửa, vì giáo viên không tự đổi lịch được." },
      ],
    },
    {
      id: "cham-cong",
      title: "Chấm công",
      steps: [
        { text: "Vào «Chấm công» → «Chấm công hôm nay»." },
        { text: "Vào làm, nhấn «Chấm vào». Khi về, nhấn «Chấm ra». Không cần bật vị trí hay camera." },
        {
          text: "Nút bị mờ: đọc dòng ngay dưới nút để biết lý do, ví dụ chưa tới giờ hoặc hôm nay không có ca.",
          note: "Quên chấm vào thì sau giờ tan ca vẫn chấm ra được.",
        },
        { text: "Bấm chấm công mà mất mạng: nhấn «Ghi lại giờ chấm vào» (hoặc «giờ chấm ra»). Máy giữ giờ bấm và tự gửi cho phòng đào tạo khi có mạng.", note: "Giờ này là bằng chứng để giải trình, chưa phải là chấm công." },
        { text: "Quên chấm vào, quên chấm ra hoặc chấm lỗi: vào «Đơn từ», nhấn «Tạo đơn mới», chọn «Giải trình chấm công», ghi giờ đúng và lý do rồi «Gửi giải trình». Giải trình được cho ngày trong vòng 31 ngày trở lại, khi kỳ công chưa chốt.", note: "Ngày thiếu chấm tính 0 công cho tới khi giải trình được duyệt hoặc phòng đào tạo sửa công." },
        { text: "Sửa đơn đang chờ duyệt: đơn cũ vẫn giữ nguyên cho tới khi đơn mới gửi xong." },
        { text: "«Công của tôi»: xem công cả tháng." },
      ],
    },
    {
      id: "diem-danh",
      title: "Điểm danh và ghi sổ đầu bài",
      steps: [
        { text: "Vào «Điểm danh». Chọn ngày, rồi chọn lớp và tiết ở hàng nút phía trên danh sách.", note: "Chỉ hiện tiết có trong thời khoá biểu của bạn." },
        { text: "Mặc định mọi học sinh là «Có mặt». Chỉ bấm vào em «Vắng P» (có phép), «Vắng K» (không phép) hoặc «Muộn». Bấm xong là hệ thống tự lưu, không có nút lưu; phía trên danh sách hiện «Đã lưu».", note: "Bấm nhầm thì bấm lại «Có mặt». Điểm danh được từ lúc tiết bắt đầu." },
        { text: "Dạy nhiều tiết liền cùng lớp, cùng môn: điểm danh ở tiết đầu, các tiết sau tự đổi theo. Em «Muộn» tính là «Có mặt» ở tiết sau.", note: "Có em về giữa chừng thì mở tiết sau để sửa riêng em đó." },
        { text: "Tiết đã dạy thực tế và nhận xét tiết học: ghi ở «Sổ đầu bài», bấm «Xem cả tuần» để mở. Tên bài tự đổi theo tiết, và cũng tự lưu." },
        {
          text: "Mất mạng khi đang điểm danh? Trang «Điểm danh» hiện «Chờ đồng bộ». Không cần nhập lại; khi có mạng, máy tự gửi. Tiết nào máy chủ không nhận thì trang «Điểm danh» hiện «Mở lại» để xem và lưu lại.",
          warning: "Đừng xoá dữ liệu trình duyệt hay đăng xuất khi còn tiết đang chờ gửi.",
        },
        { text: "Xem lại cả tuần ở «Sổ đầu bài». Có thể «In sổ» hoặc «Xuất Excel»." },
        { text: "Tháng đã chốt thì không sửa được nữa. Cần sửa, hãy báo phòng đào tạo." },
      ],
    },
    {
      id: "giao-bai",
      title: "Giao bài",
      steps: [
        { text: "Vào «Bài tập» → «Giao bài»." },
        { text: "Ở «Chọn bài tập», chọn môn, module và bài muốn giao." },
        { text: "Ở «Đối tượng giao bài», chọn «Giao theo lớp», «Giao theo khối» hoặc «Giao theo nhóm học tập», rồi tick lớp/nhóm." },
        { text: "Đặt «Ngày bắt đầu», «Ngày kết thúc», «Số lần làm» và «Thời gian tối đa»." },
        { text: "Kiểm tra lại rồi nhấn «Giao bài».", note: "Học sinh chỉ thấy bài khi tới «Ngày bắt đầu»." },
        { text: "Muốn chia lớp thành nhóm nhỏ: vào «Lớp học» → «Nhóm học sinh» trước khi giao." },
      ],
    },
    {
      id: "theo-doi",
      title: "Theo dõi lớp và điểm",
      steps: [
        { text: "«Bài tập» → «Bài đã giao»: bấm vào một bài để xem em nào đã làm, chưa làm, nộp muộn." },
        { text: "Bài hết hạn hoặc cả lớp đã làm xong nằm ở bảng «Đã kết thúc» bên dưới. Muốn dừng sớm một bài đang diễn ra, bấm «Kết thúc» ở dòng của bài đó: em đang làm dở bị thu bài và chấm theo các câu đã làm.", note: "Muốn mở lại: bấm vào bài, chọn «Đổi thời gian» và đặt hạn nộp mới." },
        { text: "«Lớp học» → «Bảng điểm»: điểm từng bài của cả lớp." },
        { text: "«Lớp học» → «Báo cáo lớp» và «Thi đua & PET» → «Bảng xếp hạng»: tổng kết theo lớp. «Chi tiết XP» cho biết từng lần học sinh được cộng hay bị trừ XP." },
        { text: "«Thi đua & PET» → «PET của lớp»: xem PET của học sinh trong lớp." },
        { text: "«Trao đổi» → «Thảo luận»: trả lời câu hỏi học sinh gửi qua nút «Hỏi thầy cô»." },
      ],
    },
    {
      id: "tai-khoan-hoc-sinh",
      title: "Cấp lại mật khẩu cho học sinh",
      intro: "Học sinh quên mật khẩu sẽ hỏi giáo viên. Học sinh không tự lấy lại mật khẩu được.",
      steps: [
        { text: "Vào «Lớp học» → «Học sinh» và chọn lớp." },
        { text: "Tìm tên học sinh, nhấn «Cấp lại mật khẩu»." },
        { text: "Hộp «Cấp lại mật khẩu học sinh?» hiện ra. Xác nhận. Mật khẩu trở về mặc định «erg2026»." },
        { text: "Nhấn «Sao chép» rồi đưa mật khẩu mới cho đúng em đó.", warning: "Không gửi mật khẩu vào nhóm chat chung của lớp." },
        { text: "Em có thể tự đổi sang mật khẩu dễ nhớ hơn trong trang tài khoản của mình." },
      ],
    },
    installChapter([
      { text: "Điểm danh và sổ đầu bài vẫn lưu được khi mất mạng ngắn. Máy sẽ tự gửi khi có mạng lại." },
      { text: "Chấm công cần có mạng. Khi mất mạng, máy chỉ ghi lại giờ bấm để giải trình." },
    ]),
  ],
};

export default teacherGuide;
