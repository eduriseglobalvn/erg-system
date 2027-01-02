import type { HelpChapter } from "@/features/help/help-types";

/**
 * «Có gì mới»: what teachers need to know about each release, newest first. `note` is a line they can repeat to students.
 * Same facts as the notice sent to their Zalo group (section «Tin cho giáo viên» of the pull request).
 */
export const teacherNews: HelpChapter = {
  id: "co-gi-moi",
  title: "Có gì mới",
  intro: "Các thay đổi gần đây, mới nhất ở trên. Dùng câu gợi ý để giải thích khi học sinh hỏi.",
  steps: [
    {
      text: "Cổng giáo viên có giao diện mới trên cả điện thoại và máy tính, đủ mọi chức năng như trước. «Hôm nay» đưa tiết đang dạy lên đầu, có sẵn nút Điểm danh và Sổ đầu bài. «Bài đã giao» xếp Kiểm tra trước Luyện tập. «Theo dõi học sinh» đổi tên thành «Học sinh». «PET của lớp» hiện mỗi em một thẻ có hình PET và độ ấm của trứng. «Thảo luận» lọc được câu chưa trả lời. Trên máy tính, «Hộp thư» đọc thư ngay cạnh danh sách. Cách tính điểm và XP không đổi.",
    },
    {
      text: "Chuỗi thăng hạng (từ Bạch kim trở lên), áp dụng từ thứ Hai 11/01/2027: học sinh làm hết bài được giao của một chủ đề mới tính 1 trận, không còn tính từng bài. Điểm của trận là trung bình lần nộp đầu, từ 8 điểm là thắng, bỏ bài tính 0 điểm. Làm hết các phần Tự ôn của một chủ đề cũng là 1 trận. Em đang trong chuỗi giữ nguyên số trận đã thắng và đã thua.",
      note: "Nói với học sinh: «Muốn thăng hạng, em làm hết bài của chủ đề, đừng bỏ bài nào.»",
    },
    {
      text: "Trò chơi «Leo Núi» có 3 mức cho thầy cô chọn khi mở phòng: Dễ 3 câu mỗi vòng, Thường 5 câu, Khó 7 câu và chướng ngại chạy nhanh hơn. Không chọn thì là mức Dễ như trước.",
    },
    {
      text: "Trang Rank của học sinh: «Hệ thống» và «Cao thủ» gộp thành một mục «Toàn hệ thống», xem được mọi bậc hoặc chỉ bậc Cao thủ. «Cao thủ» giờ chỉ là tên của bậc.",
    },
    {
      text: "«Tin bị báo cáo»: giáo viên chủ nhiệm xử lý được học sinh nhắn tin không phù hợp: nhắc nhở, hoặc khoá chat 1, 3, 7 ngày. Tin đó bị ẩn với cả lớp, học sinh nhận thông báo và không biết ai đã báo cáo. Em bị khoá không nhắn được trong phòng lớp và nhóm nhưng vẫn nhắn riêng được cho thầy cô và IT, hết hạn tự mở. Tin có từ tục thì học sinh không gửi được.",
      note: "Nói với học sinh: «Nhắn tục hoặc xúc phạm bạn thì tin bị ẩn và em có thể bị khoá chat. Thấy tin xấu, em bấm lá cờ cạnh tin để báo cáo, bạn kia không biết ai báo.»",
    },
    {
      text: "Tự ôn: chủ đề tạo từ ngày 04/01/2027 được chia ít phần hơn. Tới 50 câu là 1 phần, từ 51 đến 100 câu là 2 phần, trên 100 câu là 3 phần. Chủ đề cũ giữ cách chia 30 câu, học sinh không mất phần đã làm.",
    },
    {
      text: "«PET của lớp» có thêm cột «Trứng chưa nở»: thấy em nào đang ấp trứng, ấm bao nhiêu độ và lần cuối ấm thêm. Lịch sử ví của học sinh giờ ghi lý do khi bài nộp được 0 xu. Khoá chat của lớp có tác dụng ngay, học sinh không cần tải lại trang.",
      note: "Nói với học sinh: «Bài được 0 xu thì mở Cửa hàng, bấm Lịch sử để xem lý do. Trứng đủ ấm thì bấm vào PET rồi chọn Mở trứng.»",
    },
    {
      text: "Số tuần và PPCT ở Sổ đầu bài, Lịch dạy: năm học bắt đầu vào thứ Bảy hoặc Chủ nhật thì tuần 1 là tuần kế tiếp (năm nay từ thứ Hai 07/09), nên số tuần lùi một so với trước. PPCT tính cả các tuần đầu năm chưa nhập thời khoá biểu, trừ ngày nghỉ, không còn dừng ở tiết 7, 8. Tiết đã xác nhận giữ nguyên số cũ. Lớp dạy nhanh hoặc chậm hơn thì thầy cô chọn lại ở cột «Tiết thực tế».",
    },
    {
      text: "Cổng học sinh có giao diện mới, dễ nhìn hơn trên cả điện thoại và máy tính. Ở «Bài tập», phần Kiểm tra và phần Luyện tập tách riêng, Kiểm tra luôn nằm trên cùng. Trang chủ thêm chuỗi ngày và bậc rank. «Điểm số» có điểm trung bình theo môn. Cách tính điểm và XP không đổi.",
      note: "Nói với học sinh: «Vào Bài tập thì phần Kiểm tra ở trên cùng, chỉ làm được 1 lần. Luyện tập ở ngay bên dưới, làm lại bao nhiêu lần cũng được.»",
    },
    {
      text: "PET của học sinh: mỗi ngày còn bài chưa nộp chỉ trừ 20% no bụng một lần (trước đây ngày có bài quá hạn bị trừ 40% hoặc hơn). Cho ăn xong, độ no không còn tụt ngay vì ngày hôm trước chưa trừ. Mục «Gần đây» trong Cửa hàng ghi rõ ngày nào bị trừ.",
      note: "Nói với học sinh: «Cho ăn được thêm 25%, nhưng hết ngày còn bài chưa nộp thì PET giảm 20%. Nộp hết bài thì PET không đói.»",
    },
    {
      text: "Chấm công: ngày đi muộn có đơn giải trình đã duyệt không còn tính vào số lần và số phút «Đi muộn» ở «Công của tôi» và bảng công. Ngày đó ghi «Muộn, đã duyệt», giờ chấm thật vẫn giữ nguyên. Áp dụng cho cả những đơn đã duyệt trước đây.",
    },
    {
      text: "Bài đã giao, hộp «Đổi thời gian»: thầy cô đổi được cả giờ của hạn nộp (trước chỉ đổi được ngày) và thấy số phút làm bài đang áp dụng. Thêm giờ hoặc gia hạn thì đồng hồ của em đang làm đổi ngay, không cần tải lại trang. Bớt giờ không cắt lượt đang làm. Lùi hạn nộp của bài Kiểm tra đã có em nộp thì có cảnh báo.",
      note: "Nói với học sinh: «Thầy cô thêm giờ thì đồng hồ của em tự đổi, em cứ làm tiếp, không cần tải lại trang.»",
    },
    {
      text: "«Tin nhắn»: học sinh không còn nhắn riêng cho nhau và không tự tạo nhóm. Các em vẫn nhắn trong phòng lớp, nhóm do thầy cô tạo, nhắn riêng cho thầy cô và IT. Tin cũ giữa học sinh với nhau đã được ẩn. Nút «Khoá chat» nay dùng để tắt cả phòng lớp và nhóm.",
      note: "Nói với học sinh: «Cần trao đổi với bạn thì em nhắn trong phòng lớp hoặc đăng ở Thảo luận.»",
    },
    {
      text: "Cửa hàng của học sinh có giao diện mới. Học sinh bấm vào món đồ là PET mặc thử ngay. Giữ được 5 trứng cùng lúc (trước là 3), mỗi lúc vẫn ấp một quả. PET đã nở được giữ hết, không phải thả bớt. Trong Bộ sưu tập, học sinh tự ẩn hoặc hiện từng PET, nhiều nhất 2 con trên màn hình. PET đã thả trước đây trở lại ở cấp 1.",
      note: "Nói với học sinh: «Em vào Cửa hàng, mục Bộ sưu tập để chọn PET nào hiện trên màn hình và nuôi con nào.»",
    },
    {
      text: "Trò chơi: trò dò mìn đổi thành «Vượt Bãi Mìn». Học sinh điều khiển nhân vật chạy qua bãi mìn tới rương kho báu, con số dưới chân cho biết quanh mình có mấy quả mìn. Đạp mìn thì về lại trại, trả lời đúng một câu được máy dò soi mìn. Ai tới rương trước được nhiều điểm hơn.",
    },
    {
      text: "Trò chơi «Đại Chiến Bóng Nước» có luật mới dễ hiểu hơn: nhìn thấy cả sân từ trên xuống, cách chơi và bảng điểm nằm ở cột bên phải, đầu mỗi hiệp có thẻ nhắc luật. Câu hỏi chỉ hiện khi bị nhốt trong bong bóng hoặc khi đứng ở hòm vàng.",
      note: "Nói với học sinh: «Bị nhốt trong bong bóng thì trả lời đúng để thoát ra.»",
    },
    {
      text: "Trang chủ học sinh: bài còn phải làm nay luôn nằm trên đầu, gần hạn nhất trước, kể cả với em có hơn 50 bài. Lời nhắc «giữ chuỗi» chỉ hiện khi hôm nay có bài đến hạn chưa nộp; nếu không có bài đến hạn thì hiện «Làm thêm 1 bài để tăng chuỗi».",
    },
    {
      text: "Tự ôn trên điện thoại: học sinh thấy ngay thẻ «Tự ôn» ở «Tổng quan», và nút «Tự ôn» trên đầu trang «Bài tập». Trước đây trên điện thoại phải vào «Hồ sơ» mới thấy.",
      note: "Nói với học sinh: «Trên điện thoại, em vào Bài tập rồi chọn Tự ôn ở trên cùng.»",
    },
    {
      text: "«Điểm danh»: không còn nút lưu. Cả lớp mặc định «Có mặt», thầy cô chỉ bấm vào em vắng hoặc muộn là hệ thống tự lưu. Dạy nhiều tiết liền thì các tiết sau tự đổi theo tiết đầu. Tiết thực tế và nhận xét nay chỉ ghi ở «Sổ đầu bài». Tên học sinh hiện đủ trên mọi cỡ màn hình.",
    },
    {
      text: "PET mùa Tết: Trứng Tết giá 600 xu, bán từ 18/01 đến 14/02/2027, là trứng duy nhất nở ra 5 PET mới: Cóc Tài Lộc, Cá Chép Đỏ, Én Xuân, Công Ngũ Sắc, Niên Thú. Tỷ lệ từng hạng như trứng ngẫu nhiên. Các trứng khác không ra 5 loài này.",
      note: "Nói với học sinh: «Hết 14/02 là ngừng bán, nhưng trứng đã mua vẫn ấp tiếp và PET giữ mãi.»",
    },
    {
      text: "Bảng điểm, «Sổ điểm nhập tay»: đổi xếp loại học sinh nay lưu được cả xếp loại và nhận xét. Máy tự lấy môn theo lịch dạy của thầy cô ở lớp đó; chỉ khi lớp nhiều môn mà thầy cô chưa có lịch thì mới cần chọn. Bấm biểu tượng ghi chú cạnh xếp loại để xem hoặc sửa nhận xét. Ở «Theo dõi học sinh», xếp loại tính theo điểm trung bình và chỉ để xem.",
    },
    {
      text: "Đơn nghỉ phép, công tác và làm việc tại nhà nay duyệt giống giải trình: gửi đến tất cả quản trị và phòng đào tạo, một người duyệt là xong, không còn chờ hai bước.",
    },
    {
      text: "Biểu đồ dễ đọc hơn. «Báo cáo lớp» ghi đủ tên và hạn của từng bài, bài mới nhất ở trên. Tiến độ bài tập giữ điểm lẻ: 9,5/10 không còn hiện thành 10/10. «Bài nộp các lớp tôi dạy» và «Điểm trung bình theo ngày» bắt đầu từ ngày đầu tiên có bài nộp. Trong Thi đua, «Bậc xếp hạng» và «Chi tiết XP» không còn báo lỗi khi lớp có em chưa xếp bậc.",
    },
    {
      text: "Thêm 14 loài PET, cả bộ nay có 32 loài: đủ 12 con giáp và 4 thần thú, thêm Gián, Chim cánh cụt, Sóc bay, Cá mập con, Lạc Điểu Thần. Tỷ lệ ra từng hạng giữ nguyên. Thú đầu tiên vẫn chọn trong Hổ trắng, Rồng lửa, Đại bàng vàng, Sư tử.",
    },
    {
      text: "Chấm công: vào muộn hoặc ra sớm thì ngay sau khi chấm, máy hiện hộp hỏi thầy cô có muốn giải trình không. Chưa kịp thì mở «Công của tôi», bấm vào ngày đó và chọn «Giải trình». Đơn giải trình gửi đến tất cả quản trị và phòng đào tạo, một người duyệt là xong. Được duyệt thì ngày đó không bị trừ phút và không tính là đi muộn. Loại giải trình này không tính vào số lượt giải trình quên chấm của tháng.",
    },
    {
      text: "Tự ôn: câu đã bấm xem đáp án thì không sửa được nữa, kể cả khi tải lại trang hay mở trên máy khác. Nộp bài xong, học sinh thấy ngay số XP nhận được.",
      note: "Nói với học sinh: «Em nghĩ kỹ rồi mới bấm kiểm tra, vì câu đã xem đáp án sẽ được giữ nguyên.»",
    },
    {
      text: "Tìm kiếm không cần gõ dấu: gõ «diem danh» vẫn ra «Điểm danh», gõ «nguyen» vẫn ra «Nguyễn». Thầy cô xoá được nhóm học sinh của mình. Báo cáo lớp tính đủ các bài theo hạn nộp trong khoảng ngày đã chọn.",
    },
    {
      text: "Áo choàng của PET nay xoè rộng, có viền vàng, nhìn rõ từ phía trước. PET màu đỏ mặc áo choàng xanh.",
    },
    {
      text: "Trứng PET ấp nhanh hơn: trứng đầu tiên và Thường 20°, Hiếm 30°, Sử thi 40°, Huyền thoại 60° (trước đây 30°, 45°, 60°, 100°). Trứng ngẫu nhiên không cho biết hạng ngay: mỗi mốc trứng nở hoặc phát sáng lên hạng. Giá mới: Trứng Thường 250 xu, ngẫu nhiên 400 xu, Hiếm 900 xu, Sử thi 5 ngọc. Trứng tuần tạm ngừng bán.",
      note: "Nói với học sinh: «Trứng các em đang ấp vẫn giữ nguyên và được áp mốc mới, có quả sẽ nở ngay.»",
    },
    {
      text: "«Bài đã giao» nay chia hai bảng: «Đang diễn ra» ở trên, «Đã kết thúc» ở dưới. Bài quá hạn nộp hiện «Hết hạn», không còn ghi «Đang diễn ra». Bài đang diễn ra có nút «Kết thúc» để dừng sớm: em đang làm dở bị thu bài và chấm theo các câu đã làm, em chưa làm thì không có điểm. Muốn mở lại thì bấm vào bài và chọn «Đổi thời gian».",
      note: "Nói với học sinh: «Khi thầy cô kết thúc bài, bài đang làm sẽ tự nộp và chấm những câu em đã làm. Em nhớ làm sớm, đừng để dở.»",
    },
    {
      text: "Đã tích «Ghi nhớ đăng nhập» thì mở lại ứng dụng hoặc trang chủ LMS là vào thẳng, không phải nhập lại mật khẩu. Giáo viên được giữ 7 ngày kể từ lần dùng gần nhất, tối đa 30 ngày.",
    },
    {
      text: "Quên chấm công: giải trình được cho ngày trong vòng 31 ngày trở lại (trước đây 3 ngày), khi kỳ công của tháng đó chưa chốt. Mỗi tháng có số lượt giải trình giới hạn, máy hiện số lượt còn lại.",
    },
    {
      text: "Học sinh được nhà trường chuyển sang «Tạm ngưng» sẽ không còn trong danh sách lớp, bảng điểm và bài tập của thầy cô, và không đăng nhập được. Khi em ấy học lại, tên, điểm và bài cũ hiện lại như trước.",
      note: "Nói với học sinh: «Em không đăng nhập được thì báo văn phòng kiểm tra trạng thái học.»",
    },
    {
      text: "Tên ở góc dưới menu không còn hiện thành tên người lạ sau khi mở «Hồ sơ» hay chơi xong một trò rồi quay lại. Trước đây chỉ phần tên hiện sai, tài khoản vẫn là của thầy cô.",
    },
    {
      text: "Đăng nhập: Chrome bị đầy bộ nhớ hoặc bị chặn cookie vẫn vào được LMS. Máy tính chạy sai giờ không còn báo «Bạn chưa có quyền». Máy quá cũ hiện hướng dẫn cập nhật, không còn trang trắng.",
      note: "Nói với học sinh: «iPad cần iPadOS 15 trở lên. Máy không cập nhật được thì đăng nhập trên máy khác.»",
    },
    {
      text: "Chấm công: mất mạng lúc bấm chấm thì máy ghi lại giờ bấm và gửi cho phòng đào tạo khi có mạng. Thiếu giờ vào nay cũng giải trình được. Sửa đơn đang chờ không còn làm mất đơn cũ.",
    },
    {
      text: "Điểm danh, nhận xét và xác nhận sổ đầu bài khi mất mạng được giữ trên máy và tự gửi khi có mạng. Hai người cùng sửa một tiết thì máy hỏi giữ bản nào, không ghi đè lên nhau.",
      note: "Nói với học sinh: «Thấy điểm danh của mình chưa đúng thì báo thầy cô, thầy cô mở lại tiết đó để sửa.»",
    },
    {
      text: "Học sinh nghỉ học: ở «Lớp học», «Học sinh», bấm vào tên học sinh rồi bấm «Báo nghỉ học» và ghi lý do. Học sinh vẫn ở trong lớp với nhãn «Chờ duyệt nghỉ» cho tới khi phòng đào tạo xác nhận. Sau khi xác nhận, học sinh không còn trong danh sách, bảng điểm và bảng xếp hạng của lớp, tài khoản bị khóa. Điểm, điểm danh và XP cũ được giữ nguyên, và phòng đào tạo có thể cho học lại.",
      note: "Báo nhầm thì mở lại hồ sơ học sinh và bấm «Rút lại» khi phòng đào tạo chưa xác nhận.",
    },
    {
      text: "File «Tải danh sách tài khoản» học sinh nay là file Excel, cột Lớp luôn là chữ: lớp 5/1, 5/2 không còn bị Excel đổi thành ngày tháng. Màn «Thiết lập trường» của admin gọn hơn: các phần nằm trên một thanh tab, lọc học sinh theo khối và lớp.",
    },
    {
      text: "PET cử động trở lại ở «PET của lớp», bộ sưu tập và chỗ chọn thú. PET trên màn hình học sinh chạy mượt hơn và không tự nhảy chỗ khi bấm vào.",
      note: "Nói với học sinh: «PET vẫn đứng yên thì tải lại trang một lần.»",
    },
    {
      text: "28/12/2026, menu giao diện năm mới: di chuột vào tên cổng ở đầu menu vẫn đọc được chữ, và số thông báo ở mục đang mở không còn bị hoa mai che.",
    },
    {
      text: "Từ 28/12/2026, trứng ấm thêm nhờ nhiều nhất 3 bài mỗi ngày, tính cả bài thầy cô giao và Tự ôn.",
      note: "Nói với học sinh: «Mỗi ngày làm đều 3 bài là đủ cho trứng, không cần làm dồn.»",
    },
    {
      text: "Từ 28/12/2026, chuỗi thăng hạng từ Lục bảo lên Kim cương và từ Kim cương lên Cao thủ: thắng 3 trong 5 bài (trước đây 2 trong 3). Mỗi bài từ 8 điểm là thắng.",
      note: "Nói với học sinh: «Lên bậc cao cần đều tay: 3 bài từ 8 điểm trong 5 bài.»",
    },
    {
      text: "Từ 28/12/2026, Tự ôn: lần đầu đúng 100% trong tuần được thưởng thêm trọn XP của phần đó. Mỗi phần cho nhiều nhất 2 lần XP mỗi tuần.",
      note: "Nói với học sinh: «Ôn tới khi đúng hết để lấy thưởng, rồi chuyển sang phần khác.»",
    },
    {
      text: "28/12/2026, menu «Xem như học sinh»: mở đúng màn hình học sinh của lớp đang chọn. Chỉ hiện với tài khoản có quyền xem thử.",
    },
    {
      text: "28/12/2026, «Trò chơi»: tạo một phòng từ nhiều bài, tối đa 20 bài.",
    },
    {
      text: "28/12/2026, «Tin nhắn»: số tin chưa đọc hiện ngay ở menu. Trên điện thoại, ô trả lời ở «Thảo luận» rộng hết dòng.",
    },
    {
      text: "27/12/2026, cách tính XP: sai quá nửa số câu hoặc làm bừa thì được 0 XP. Đúng từ một nửa trở lên vẫn có XP.",
      note: "Nói với học sinh: «Làm cẩn thận thì được XP, làm bừa thì không.»",
    },
    {
      text: "27/12/2026, bỏ bài: bậc càng cao trừ càng nhiều, từ 100 XP (Gỗ) đến 200 XP (Kim cương, Cao thủ).",
      note: "Nói với học sinh: «Bậc cao thì càng phải giữ, đừng bỏ bài.»",
    },
    {
      text: "27/12/2026, «Trò chơi»: nút «Chơi thử» để thầy cô chơi trước với máy, không lưu kết quả. Có thêm game mới: Phố Tri Thức, Đảo Ẩn Số, Đại Chiến Bóng Nước, Hải Chiến Tri Thức.",
    },
    {
      text: "27/12/2026, «Điểm danh»: dạy nhiều tiết liền cùng lớp, cùng môn thì lưu tiết đầu, các tiết sau chưa điểm danh được lưu theo. Bài dạy và nhận xét vẫn ghi riêng từng tiết.",
    },
    {
      text: "27/12/2026, «Thi đua & PET» có «PET của lớp»: xem PET của từng em, gồm cả em chưa có PET, và xuất Excel.",
    },
    {
      text: "27/12/2026, Trứng Thường giá 100 xu (trước đây 150 xu).",
    },
    {
      text: "26/12/2026, «Chấm công»: chấm bình thường không cần bật vị trí hay chụp khuôn mặt.",
    },
    {
      text: "25/12/2026, «Tin nhắn» mở lại. Thầy cô bật hoặc tắt chat của từng lớp bằng nút «Khoá chat».",
      note: "Khi lớp bị khoá chat, học sinh vẫn nhắn được cho giáo viên và IT.",
    },
    {
      text: "25/12/2026, «Bảng xếp hạng» xếp theo bậc rank, cùng bậc thì ai nhiều XP trong cấp hơn đứng trên.",
      note: "Nói với học sinh: «Bậc cao hơn thì đứng trên, không tính theo tổng XP.»",
    },
    {
      text: "24/12/2026, «Thảo luận» có dạng bảng tin. Gõ @ để nhắc tên, người được nhắc nhận thông báo và mở đúng bài.",
    },
  ],
};
