module.exports = [
  {
    category: 'Study Skills',
    title: 'Hướng dẫn sử dụng EduPlatform',
    excerpt: 'Đăng ký khóa học, theo dõi tiến độ, làm bài kiểm tra, hỏi Gia sư AI và lấy lại mật khẩu.',
    content: `Bài viết này trả lời những câu hỏi thường gặp khi bắt đầu học trên EduPlatform.

Đăng ký khóa học: mở trang Khóa học, chọn khóa phù hợp và bấm đăng ký. Khóa miễn phí vào học ngay. Khóa có phí cần thanh toán trước, và bạn được vào học ngay khi hệ thống nhận xác nhận từ cổng thanh toán. Một số bài được mở miễn phí để bạn xem thử trước khi đăng ký.

Theo dõi tiến độ: ở cuối mỗi bài, bấm "Đánh dấu hoàn thành". Phần trăm tiến độ tính theo số bài đã hoàn thành trên tổng số bài của khóa. Khi đạt 100%, khóa học xuất hiện trong mục "Khóa học đã hoàn thành" ở trang Hồ sơ. Bảng điều khiển hiển thị các khóa đang học và chuỗi ngày học liên tục.

Bài kiểm tra: bạn cần đúng từ 70% số câu để đạt. Bài kiểm tra tự được đánh dấu hoàn thành khi bạn đạt, không có nút hoàn thành riêng. Nếu chưa đạt, hãy đọc phần giải thích của từng câu, xem lại bài học rồi làm lại, không giới hạn số lần.

Gia sư AI: bạn có thể hỏi về nội dung bài học, xin gợi ý khóa học hoặc nhờ lập lộ trình. Gia sư tìm trong tài liệu của khóa học và ghi số nguồn trong ngoặc vuông để bạn kiểm tra lại. Gia sư chỉ dùng được bài mở miễn phí và các khóa bạn đã đăng ký. Mỗi tài khoản hỏi tối đa 30 lần trong 15 phút, và có thêm hạn mức sử dụng theo ngày, được làm mới lúc 0 giờ. Câu trả lời của AI có thể sai, vì vậy hãy đối chiếu với bài học được trích dẫn.

Quên mật khẩu: ở trang đăng nhập, chọn "Quên mật khẩu?" và nhập email đã đăng ký. Liên kết đặt lại mật khẩu có hiệu lực 30 phút và chỉ dùng được một lần. Nếu không thấy thư, hãy kiểm tra mục thư rác.

Cần hỗ trợ: dùng trang Liên hệ ở chân trang hoặc viết thư tới support@eduplatform.io.vn. Hãy ghi rõ tên khóa học, bài học và ảnh chụp lỗi nếu có. Đừng gửi mật khẩu cho bất kỳ ai, kể cả người nói mình là nhân viên hỗ trợ.`,
  },
  {
    category: 'Web Development',
    title: 'Sổ tay xử lý lỗi Git thường gặp',
    excerpt: 'Tra theo đúng thông báo lỗi: nguyên nhân, cách sửa và điều cần tránh.',
    content: `Mỗi mục bắt đầu bằng thông báo lỗi để bạn tìm nhanh.

fatal: not a git repository (or any of the parent directories): .git
Bạn đang đứng ngoài thư mục dự án. Dùng cd để vào đúng thư mục, hoặc chạy git init nếu đây là dự án mới.

Please tell me who you are
Git chưa biết tên và email để ghi vào commit. Chạy git config --global user.name "Tên" và git config --global user.email "email".

! [rejected] main -> main (fetch first)
Trên kho chung đã có commit mà máy bạn chưa có. Chạy git pull, xử lý xung đột nếu có, rồi git push lại. Đừng dùng git push --force trên nhánh chung vì sẽ xóa commit của người khác. Nếu cần ghi đè nhánh riêng của mình sau khi rebase, git push --force-with-lease an toàn hơn vì nó từ chối khi có người vừa đẩy thêm.

error: Your local changes to the following files would be overwritten by merge
Bạn có thay đổi chưa commit ở tệp mà lần pull sắp ghi đè. Hãy commit trước, hoặc git stash, git pull rồi git stash pop.

fatal: refusing to merge unrelated histories
Hai kho không có commit chung, thường do tạo kho trên GitHub kèm sẵn README rồi lại git init ở máy. Nếu chắc chắn muốn ghép, chạy git pull origin main --allow-unrelated-histories.

You are in 'detached HEAD' state
Bạn đang đứng ở một commit cụ thể thay vì một nhánh. Nếu chỉ xem, quay lại bằng git switch main. Nếu đã commit ở đây, tạo nhánh để giữ lại trước khi rời đi: git switch -c ten-nhanh.

Permission denied (publickey)
GitHub không nhận ra khóa SSH của bạn. Kiểm tra bằng ssh -T git@github.com. Nếu chưa có khóa, tạo bằng ssh-keygen -t ed25519 rồi thêm nội dung tệp .pub vào phần SSH keys trong cài đặt GitHub. Không bao giờ gửi tệp khóa riêng, là tệp không có đuôi .pub.

remote origin already exists
Kho đã có địa chỉ tên origin. Xem bằng git remote -v và đổi bằng git remote set-url origin dia-chi-moi.`,
  },
  {
    category: 'Web Development',
    title: 'Quy trình Git gọn nhẹ cho nhóm từ hai đến sáu người',
    excerpt: 'Một nhánh chính, nhánh ngắn ngày, pull request nhỏ và vài quy ước đủ dùng.',
    content: `Nhóm nhỏ không cần quy trình nhiều nhánh phức tạp. Quy trình dưới đây dựa trên GitHub Flow: chỉ có một nhánh tồn tại lâu dài là main, và main luôn ở trạng thái triển khai được.

Bắt đầu công việc: cập nhật main rồi tạo nhánh theo dạng loại/việc, ví dụ tinh-nang/gio-hang, sua-loi/tinh-thue. Mỗi nhánh giải quyết một việc và nên gộp trong một đến ba ngày. Việc lớn hơn thì chia nhỏ, phần chưa xong có thể giấu sau một cờ cấu hình.

Mở pull request: mô tả ba điều gồm vấn đề là gì, đã đổi những gì và người khác kiểm tra bằng cách nào. PR dưới 300 dòng thường được đọc kỹ, PR 2000 dòng thường được duyệt cho qua. Mở PR nháp sớm nếu muốn xin ý kiến về hướng làm.

Review: cần ít nhất một người duyệt không phải tác giả. Người review phản hồi trong ngày làm việc. Nhận xét ghi rõ "cần sửa" hoặc "gợi ý" để tác giả biết điều gì chặn việc gộp.

Gộp: chỉ gộp khi CI đạt. Dùng squash merge để mỗi PR thành một commit trên main, lịch sử dễ đọc và dễ revert cả tính năng. Sau khi gộp thì xóa nhánh.

Khi có sự cố trên bản chạy thật: revert PR gây lỗi trước để hệ thống ổn định, tìm nguyên nhân sau. Sửa vội trực tiếp trên main thường sinh thêm lỗi thứ hai.

Trong cài đặt của GitHub, bật bảo vệ nhánh main: cấm push thẳng, bắt buộc CI đạt và bắt buộc có người duyệt. Quy ước chỉ bền khi công cụ nhắc giúp, không phụ thuộc vào trí nhớ của từng người.`,
  },
];
