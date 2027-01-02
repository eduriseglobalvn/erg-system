import { installChapter } from "@/features/help/guides/install-chapter";
import type { HelpGuide } from "@/features/help/help-types";

const studentGuide: HelpGuide = {
  title: "Hướng dẫn cho học sinh",
  intro: "Em đọc từng bước dưới đây. Chỗ nào chưa rõ thì hỏi thầy cô nhé.",
  chapters: [
    {
      id: "bat-dau",
      title: "Bắt đầu",
      steps: [
        { text: "Mở trang đăng nhập ERG. Nhập tên đăng nhập và «Mật khẩu» thầy cô đưa cho em." },
        { text: "Nhấn «Đăng nhập». Em vào thẳng trang học, không cần làm thêm gì." },
        { text: "Quên mật khẩu? Em báo thầy cô phụ trách lớp. Thầy cô sẽ cấp lại mật khẩu cho em; mật khẩu mặc định thầy cô sẽ đọc cho em.", warning: "Nhập sai liên tục quá nhiều lần trong vài phút thì phải chờ khoảng 5 phút rồi thử lại." },
        { text: "Không cho bạn khác biết mật khẩu của em." },
        { text: "Trên điện thoại, các mục nằm ở thanh dưới cùng. Trên máy tính, các mục nằm bên trái." },
        { text: "Muốn tự ôn thêm: trên điện thoại, nhấn thẻ «Tự ôn» ở «Tổng quan», hoặc vào «Bài tập» rồi chọn «Tự ôn» ở trên cùng. Trên máy tính, nhấn «Tự ôn» ở bên trái." },
      ],
    },
    {
      id: "lam-bai",
      title: "Làm bài tập",
      steps: [
        { text: "Vào «Bài tập». Mục «Cần làm» là bài em phải làm. Mục «Quá hạn» là bài đã hết hạn." },
        { text: "Xem «Hạn nộp» để biết cần làm xong trước ngày nào." },
        { text: "Nhấn vào bài, rồi nhấn «Bắt đầu làm bài»." },
        { text: "Làm lần lượt từng câu. Em có thể chuyển qua lại giữa các câu." },
        { text: "Làm xong, nhấn «Nộp bài».", note: "Bài có giới hạn thời gian sẽ tự nộp khi hết giờ." },
        { text: "Đang làm mà bị thoát ra? Mở lại bài và nhấn «Làm tiếp»." },
        { text: "Mất mạng giữa chừng? Đừng đóng trang. Chờ có mạng lại rồi làm tiếp và nộp bài.", warning: "Nếu đã hết giờ, bài sẽ được nộp với những câu em đã làm." },
      ],
    },
    {
      id: "xem-diem",
      title: "Xem điểm và xem lại bài",
      steps: [
        { text: "Vào «Điểm số» để xem điểm các bài đã nộp." },
        { text: "Bài đã nộp cũng nằm ở mục «Bài tập», thẻ «Đã nộp»." },
        { text: "Nhấn vào một bài, rồi nhấn «Xem bài làm» để xem câu đúng, câu sai." },
        { text: "Vào «Rank» để xem bậc, XP và thứ hạng của em trong khối." },
      ],
    },
    {
      id: "xp-pet",
      title: "XP, trứng và PET",
      steps: [
        { text: "Làm đúng bao nhiêu phần thì được bấy nhiêu phần XP. Sai quá nửa số câu hoặc nộp bừa thì được 0 XP. Xem đủ luật ở «Rank», thẻ «Cách tính XP»." },
        { text: "Mỗi bài đúng từ nửa số câu làm trứng ấm thêm 1°, nhiều nhất 3 bài mỗi ngày, tính cả bài thầy cô giao và Tự ôn. Giữ được chuỗi nộp bài thì thêm 1° mỗi ngày." },
        { text: "Trứng đầu tiên cần 20°, nở ra em được chọn 1 trong 4 thú: Hổ trắng, Rồng lửa, Đại bàng vàng, Sư tử. Trứng mua sau: Thường 20°, Hiếm 30°, Sử thi 40°, Huyền thoại 60°." },
        { text: "Vào «Cửa hàng», kệ Trứng để mua trứng. Trứng ngẫu nhiên có 60% Thường, 28% Hiếm, 10% Sử thi, 2% Huyền thoại. Hạng ẩn cho tới lúc ấp: đủ 20°, 30°, 40° thì trứng nở hoặc phát sáng lên hạng.", note: "Khi có sự kiện, tỷ lệ mới hiện ở banner và ở kệ Trứng." },
        { text: "Trứng Tết giá 600 xu, chỉ bán từ 18/01 đến 14/02/2027, là trứng duy nhất nở ra Cóc Tài Lộc, Cá Chép Đỏ, Én Xuân, Công Ngũ Sắc và Niên Thú. Hết ngày bán, trứng đã mua vẫn ấp tiếp, PET giữ mãi." },
        { text: "Giữ được tối đa 5 trứng cùng lúc, mỗi lúc ấp một quả. PET đã nở giữ mãi: vào «Cửa hàng», mục Bộ sưu tập để ẩn hoặc hiện từng con, nhiều nhất 2 con trên màn hình. Bấm vào hình một con rồi chọn «Nuôi con này» để đổi con nhận EXP." },
        { text: "PET no và vui thì thưởng thêm 3% đến 15% XP. PET đói thì cho ăn hạt, mỗi hạt thêm 25% no bụng; mỗi bài nộp đúng hạn được 1 đến 3 hạt." },
        { text: "Hết ngày mà em còn bài chưa nộp thì PET giảm 20% no bụng, kể cả hôm đó đã cho ăn. Nộp hết bài thì không giảm. Xem ngày nào bị trừ ở «Cửa hàng», mục Gần đây." },
        { text: "Bỏ bài thì PET buồn và em bị trừ XP. Trứng không bị trừ độ ấm." },
      ],
    },
    {
      id: "hoi-thay-co",
      title: "Hỏi thầy cô",
      steps: [
        { text: "Không hiểu một câu? Nhấn «Hỏi thầy cô» trong bài." },
        { text: "Chọn bài và câu em muốn hỏi, rồi viết tin nhắn cho thầy cô." },
        { text: "Vào «Thảo luận» để xem câu trả lời." },
        { text: "Vào «Hộp thư» để xem thông báo của trường và thầy cô." },
      ],
    },
    {
      id: "tai-khoan",
      title: "Tài khoản của em",
      steps: [
        { text: "Trên máy tính: nhấn «Tài khoản & cài đặt». Trên điện thoại: nhấn «Hồ sơ» ở thanh dưới cùng." },
        { text: "Ở đây em xem tên, lớp và mã đăng nhập. Sai thông tin thì báo giáo viên." },
        { text: "Muốn đổi mật khẩu: nhấn «Đổi mật khẩu», nhập mật khẩu hiện tại rồi nhập mật khẩu mới hai lần (ít nhất 6 ký tự). Quên mật khẩu thì báo giáo viên để được cấp lại." },
        { text: "Dùng máy của trường hoặc máy người khác thì nhớ đăng xuất khi học xong." },
      ],
    },
    installChapter([
      { text: "Cần có mạng để mở bài và nộp bài. Nếu mạng yếu, em chờ một chút rồi thử lại." },
    ]),
  ],
};

export default studentGuide;
