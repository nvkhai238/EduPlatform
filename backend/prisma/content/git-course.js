const credit = (title, page, author = 'GitHub') =>
  `Nguồn video: "${title}", tác giả ${author}, giấy phép CC BY 3.0 (https://creativecommons.org/licenses/by/3.0), lấy từ Wikimedia Commons (${page}). Video đã được chuyển sang định dạng MP4, nội dung giữ nguyên.`;

module.exports = {
  category: 'Web Development',
  title: 'Git và GitHub cho người mới bắt đầu',
  thumbnail: 'https://images.unsplash.com/photo-1556075798-4825dfaaf498?auto=format&fit=crop&w=1200&q=80',
  level: 'BEGINNER',
  price: 0,
  description:
    'Học Git từ commit đầu tiên đến khi làm việc nhóm qua pull request: ba vùng của Git, nhánh, xử lý xung đột và cách sửa sai an toàn. Có video tiếng Anh của GitHub kèm bài viết tiếng Việt.',
  sections: [
    ['Nền tảng', [
      ['Quản lý phiên bản là gì', 6, `Quản lý phiên bản (version control) ghi lại lịch sử thay đổi của các tệp trong dự án. Với mỗi lần thay đổi, bạn biết được bốn điều: ai sửa, sửa lúc nào, sửa cái gì và vì sao sửa.

Hãy nhớ lại cách làm quen thuộc khi chưa có công cụ: baocao.docx, baocao_v2.docx, baocao_final.docx, baocao_final_that.docx. Cách này còn dùng tạm được với một người và một tệp. Khi có nhiều người cùng sửa nhiều tệp, không ai chắc bản nào mới nhất, và người lưu sau sẽ đè mất phần của người lưu trước.

Trong video, Matthew McCullough đi từ trường hợp một người làm một mình đến một nhóm cùng sửa. Điểm mấu chốt là thao tác hợp nhất (merge): hệ thống lấy thay đổi của hai người và ghép thành một bản thống nhất, thay vì bắt họ chờ nhau.

Quản lý phiên bản không chỉ dành cho lập trình viên. Người viết tài liệu và nhà thiết kế cũng dùng được, dù Git so sánh tệp văn bản tốt hơn nhiều so với tệp nhị phân như ảnh hay Word.

Tự kiểm tra: hãy kể một lần bạn bị mất hoặc đè dữ liệu, rồi thử nói xem lịch sử phiên bản sẽ giúp bạn lấy lại bằng cách nào.

${credit('What is VCS? (Git-SCM) - Git Basics #1', 'https://commons.wikimedia.org/wiki/File:What_is_VCS-_(Git-SCM)_%E2%80%A2_Git_Basics_-1.webm')}`, true, { video: 'git-01-version-control.mp4' }],
      ['Git hoạt động như thế nào', 9, `Git là một hệ thống quản lý phiên bản phân tán. Mỗi người có trên máy mình một bản sao đầy đủ của dự án, gồm cả toàn bộ lịch sử. Vì vậy phần lớn thao tác như commit, tạo nhánh, xem lịch sử đều chạy trên máy bạn và không cần mạng. Bạn chỉ cần mạng khi trao đổi với kho chung bằng git fetch, git pull và git push.

Phân biệt hai cái tên hay bị nhầm: Git là công cụ chạy trên máy bạn, còn GitHub là dịch vụ lưu trữ kho Git trên mạng, có thêm pull request, issue và phân quyền. GitLab và Bitbucket là các dịch vụ tương tự.

Video kể chuyện hai người tên Doug và Dana cùng làm một dự án. Doug thêm logo, Dana viết tính năng, cả hai làm song song rồi gửi lên máy chủ chung. Khi Doug lấy phần của Dana về, Git xử lý theo hai trường hợp:

Nếu hai người sửa các phần khác nhau, Git tự ghép xong mà không hỏi gì.

Nếu hai người sửa cùng một chỗ, Git dừng lại và báo xung đột (conflict) để con người quyết định giữ phần nào. Bài "Giải quyết xung đột" ở phần sau hướng dẫn cụ thể.

Trong video, nhánh chính tên là master. Các kho mới trên GitHub hiện dùng tên main. Hai tên này chỉ khác nhau về quy ước đặt tên.

${credit('What is Git? (Git-SCM) - Git Basics #2', 'https://commons.wikimedia.org/wiki/File:What_is_Git-_(Git-SCM)_%E2%80%A2_Git_Basics_-2.webm')}`, true, { video: 'git-02-what-is-git.mp4' }],
      ['Cài đặt và commit đầu tiên', 5, `Tải Git tại https://git-scm.com/downloads. Trên Ubuntu có thể cài bằng sudo apt install git, trên macOS dùng brew install git.

Bước 1: khai báo tên và email. Thông tin này được ghi vào từng commit để biết ai là tác giả. Đây không phải tài khoản đăng nhập GitHub.

\`\`\`bash
git config --global user.name "Nguyen Van An"
git config --global user.email "an@example.com"
\`\`\`

Bước 2: tạo kho và lưu phiên bản đầu tiên.

\`\`\`bash
git init du-an-dau-tien
cd du-an-dau-tien
echo "Xin chao Git" > ghi-chu.txt
git add ghi-chu.txt
git commit -m "Them ghi chu dau tien"
git log --oneline
\`\`\`

git add chưa lưu vĩnh viễn, nó chỉ chọn tệp sẽ có mặt trong lần commit tới. git commit mới là lúc Git ghi lại một mốc lịch sử. Từ đây bạn lặp lại vòng: sửa tệp, git add, git commit.

Lời nhắn commit nên trả lời câu "commit này làm gì": "Sửa lỗi tính sai tổng tiền khi giỏ hàng trống" hữu ích hơn "update" hay "fix".

Nếu Git báo "Please tell me who you are" khi commit, bạn chưa làm bước 1.

${credit('Get Going (Git-SCM) - Git Basics #3', 'https://commons.wikimedia.org/wiki/File:Get_Going_(Git-SCM)_%E2%80%A2_Git_Basics_-3.webm')}`, true, { video: 'git-03-get-going.mp4' }],
      ['Ba vùng của Git và tệp .gitignore', 12, `Hiểu ba vùng này thì hầu hết lệnh Git trở nên dễ đoán.

Thư mục làm việc (working directory) là các tệp bạn đang nhìn thấy và sửa.

Vùng chờ (staging area, còn gọi là index) là danh sách thay đổi đã chọn cho lần commit tới.

Kho (repository) là lịch sử các commit, nằm trong thư mục ẩn .git.

git add đưa thay đổi từ thư mục làm việc vào vùng chờ. git commit đưa vùng chờ vào kho. git restore --staged ten-tep đưa tệp ra khỏi vùng chờ mà không mất nội dung đã sửa.

Hai lệnh xem khác biệt hay bị nhầm: git diff so thư mục làm việc với vùng chờ, còn git diff --staged so vùng chờ với commit gần nhất. Trước khi commit, hãy chạy git diff --staged để biết chính xác mình sắp lưu gì.

Vùng chờ giúp bạn tách một buổi làm việc lộn xộn thành các commit gọn. Ví dụ bạn vừa sửa lỗi vừa đổi giao diện, git add -p cho phép chọn từng đoạn thay đổi để tạo hai commit riêng.

Tệp .gitignore liệt kê những thứ không nên đưa vào kho: thư viện tải về, tệp sinh ra khi build và thông tin bí mật.

\`\`\`text
node_modules/
dist/
.env
*.pem
\`\`\`

Lưu ý quan trọng: .gitignore chỉ có tác dụng với tệp chưa từng được theo dõi. Nếu lỡ commit tệp .env, hãy chạy git rm --cached .env rồi commit lại. Mật khẩu hoặc khóa API trong tệp đó vẫn nằm trong lịch sử, nên phải đổi mật khẩu và thu hồi khóa ngay, không chỉ xóa tệp.`, true],
    ]],
    ['Làm việc nhóm', [
      ['Nhánh và merge', 15, `Nhánh (branch) là một con trỏ có tên trỏ tới một commit. Tạo nhánh gần như không tốn gì vì Git không sao chép tệp, nên hãy tạo nhánh mới cho mỗi việc.

\`\`\`bash
git switch -c tinh-nang/dang-nhap
git add .
git commit -m "Them form dang nhap"
git switch main
git merge tinh-nang/dang-nhap
\`\`\`

Khi merge có hai khả năng. Nếu main không có commit mới kể từ lúc tách nhánh, Git chỉ dời con trỏ main lên phía trước, gọi là fast-forward và không tạo thêm commit. Nếu cả hai nhánh đều có commit mới, Git tạo một merge commit có hai cha để nối hai dòng lịch sử.

Rebase là cách khác để gộp: git rebase main lấy các commit trên nhánh của bạn và áp lại lên đầu main, cho lịch sử thẳng. Đổi lại, các commit được tạo mới với mã khác. Vì vậy có một quy tắc: chỉ rebase những commit chưa chia sẻ. Rebase nhánh mà người khác đang dùng sẽ làm lịch sử của họ lệch với bạn.

Đặt tên nhánh theo việc, ví dụ tinh-nang/gio-hang hoặc sua-loi/tinh-thue, và xóa nhánh sau khi gộp bằng git branch -d ten-nhanh. Tùy chọn -d từ chối xóa nhánh chưa được gộp, còn -D xóa bất kể, nên hãy dùng -d trước.`, true],
      ['Giải quyết xung đột', 15, `Xung đột xảy ra khi hai nhánh sửa cùng một đoạn, hoặc một bên sửa còn bên kia xóa tệp. Đây là chuyện bình thường khi làm nhóm, không phải lỗi của ai.

Git dừng lại giữa chừng và đánh dấu trong tệp:

\`\`\`text
<<<<<<< HEAD
const PHI_GIAO_HANG = 20000;
=======
const PHI_GIAO_HANG = 25000;
>>>>>>> tinh-nang/phi-moi
\`\`\`

Phần trên dấu ======= là bản ở nhánh bạn đang đứng, phần dưới là bản của nhánh đang gộp vào.

Cách xử lý từng bước: chạy git status để xem danh sách tệp "both modified". Mở từng tệp, quyết định nội dung đúng, có thể lấy một bên hoặc kết hợp cả hai. Xóa hết ba dòng đánh dấu. Chạy chương trình hoặc bộ test. Sau đó git add tệp đã sửa và git commit để hoàn tất.

Nếu thấy rối, git merge --abort đưa bạn về trạng thái trước khi merge. Với rebase, dùng git rebase --abort.

Đừng chọn đại một bên cho nhanh. Khi không rõ vì sao đồng nghiệp sửa, hãy hỏi họ, vì hai thay đổi có thể đều cần thiết.

Để ít gặp xung đột: giữ nhánh sống ngắn ngày, thường xuyên cập nhật main vào nhánh của mình, chia tệp lớn thành tệp nhỏ và không định dạng lại cả tệp trong cùng commit với thay đổi logic.`, true],
      ['Pull request và review code', 4, `Pull request (PR) là lời đề nghị gộp thay đổi của bạn vào nhánh chính, kèm chỗ để cả nhóm thảo luận. GitLab gọi là merge request.

Quy trình thường gặp:

\`\`\`bash
git switch -c sua-loi/tong-tien
git commit -am "Sua tong tien khi gio hang trong"
git push -u origin sua-loi/tong-tien
\`\`\`

Sau đó mở PR trên GitHub, mô tả vấn đề, cách sửa và cách kiểm tra. Đồng nghiệp nhận xét, bạn commit thêm vào cùng nhánh, PR tự cập nhật.

Video nhấn mạnh ba ý. PR là một cuộc trò chuyện, không phải một lần nộp bài. Ngay cả khi có quyền push thẳng, bạn vẫn nên làm trên nhánh và mở PR để được review. PR bị từ chối vẫn có giá trị, vì đường dẫn còn đó cho người vào sau hiểu nhóm mong đợi điều gì.

Nếu không có quyền ghi vào dự án, chẳng hạn dự án mã nguồn mở, bạn fork dự án về tài khoản mình, sửa trên bản fork rồi gửi PR về dự án gốc.

Hệ thống tích hợp liên tục (CI) chạy test trên PR và báo kết quả ngay trong trang. Một số tên trong video như Travis hay Hudson là của thời điểm quay, nay nhiều dự án dùng GitHub Actions. Khi CI đạt và có người duyệt, bạn bấm merge rồi xóa nhánh. Các commit vẫn còn trên nhánh chính.

Khi review, hãy nhận xét về code chứ không về người viết, và nói rõ điều nào bắt buộc sửa, điều nào chỉ là gợi ý.

${credit('Pull Requests - GitHub & Git Foundations', 'https://commons.wikimedia.org/wiki/File:Pull_Requests_%E2%80%A2_GitHub_%26_Git_Foundations.webm')}`, true, { video: 'git-05-pull-requests.mp4' }],
    ]],
    ['Sửa sai an toàn', [
      ['Git reset: soft, mixed và hard', 4, `git reset dời nhánh hiện tại về một commit khác. Ba chế độ khác nhau ở chỗ phần thay đổi bị bỏ lại đi về đâu.

--soft: chỉ dời nhánh. Thay đổi vẫn nằm trong vùng chờ, sẵn sàng commit lại. Hợp để gộp nhiều commit vụn thành một, ví dụ git reset --soft HEAD~5 rồi git commit.

--mixed (mặc định): dời nhánh và làm trống vùng chờ. Thay đổi vẫn còn trong thư mục làm việc.

--hard: dời nhánh, làm trống vùng chờ và ghi đè thư mục làm việc. Những sửa đổi chưa commit sẽ mất và Git không khôi phục được.

Đính chính cho video: người nói bảo mixed thay đổi cả lịch sử lẫn thư mục làm việc. Chính xác hơn, mixed thay đổi lịch sử và vùng chờ, còn nội dung tệp trong thư mục làm việc giữ nguyên.

HEAD~5 nghĩa là commit thứ năm tính ngược từ commit hiện tại.

Trước khi chạy --hard, hãy gõ git status. Nếu còn thay đổi chưa chắc muốn bỏ, dùng git stash để cất tạm.

Quy tắc an toàn: chỉ reset những commit chưa push. Với commit đã chia sẻ, dùng git revert như bài tiếp theo.

${credit('Reset - GitHub & Git Foundations', 'https://commons.wikimedia.org/wiki/File:Reset%E2%80%A2_GitHub_%26_Git_Foundations.webm')}`, true, { video: 'git-06-reset.mp4' }],
      ['Revert, restore và reflog', 15, `Chọn lệnh theo tình huống.

Sửa hỏng một tệp và chưa commit: git restore ten-tep trả tệp về bản trong vùng chờ, thường cũng là bản của commit gần nhất. Phần sửa chưa lưu sẽ mất.

Lỡ git add nhầm: git restore --staged ten-tep đưa tệp ra khỏi vùng chờ, nội dung sửa vẫn còn.

Gõ sai lời nhắn hoặc quên một tệp ở commit cuối, chưa push: git add tep-bi-quen rồi git commit --amend.

Commit lỗi đã push lên nhánh chung: git revert ma-commit tạo một commit mới có nội dung ngược lại. Lịch sử cũ không đổi nên đồng nghiệp không bị ảnh hưởng.

Lỡ reset --hard hoặc xóa nhầm nhánh: git reflog là lưới an toàn. Nó ghi lại mọi vị trí HEAD từng đứng trên máy bạn.

\`\`\`bash
git reflog
git switch -c cuu-lai HEAD@{2}
\`\`\`

Dòng thứ hai tạo nhánh cuu-lai tại vị trí của HEAD cách đây hai bước. Hãy xem kết quả git reflog để chọn đúng số.

Giới hạn của reflog: chỉ có trên máy bạn, không được push lên GitHub, và mặc định mục cũ bị dọn sau 90 ngày, còn 30 ngày với các commit không còn nhánh nào chứa. Reflog cũng không cứu được thay đổi chưa từng commit. Đó là lý do nên commit sớm và thường xuyên.`, true],
      ['Thói quen tốt khi dùng Git', 5, `Video điểm qua những lý do khiến nhiều người chuyển sang Git: chọn được nội dung cho từng commit nhờ vùng chờ, làm việc không cần mạng, trao đổi qua mạng nhanh, và quy trình đóng góp có kiểm duyệt.

Ý đáng nhớ nhất là coi lịch sử như một cuốn nhật ký thay vì bản sao lưu cuối ngày. Một commit khổng lồ lúc 6 giờ chiều nói rất ít. Mười commit nhỏ, mỗi commit một ý, cho người đọc sau này hiểu vì sao code thành ra như vậy.

Một vài thói quen nên tập:

Mỗi commit làm một việc và chương trình vẫn chạy được sau commit đó.

Dòng đầu của lời nhắn ngắn gọn, phần giải thích lý do để ở đoạn sau, cách một dòng trống.

Chạy git status trước khi add và git diff --staged trước khi commit.

Kéo nhánh chính về đầu ngày và trước khi mở PR.

Không bao giờ commit mật khẩu, khóa API hay tệp .env.

${credit('Quick Wins with Git (Git-SCM) - Git Basics #4', 'https://commons.wikimedia.org/wiki/File:Quick_Wins_with_Git_(Git-SCM)_%E2%80%A2_Git_Basics_-4.webm')}`, true, { video: 'git-04-quick-wins.mp4' }],
      ['Kiểm tra: Git và GitHub', 8, null, false, { quiz: [
        { prompt: 'Lệnh nào ghi một mốc vào lịch sử của kho?', options: ['git add', 'git commit', 'git status', 'git diff'], correctIndex: 1, explanation: 'git add chỉ đưa thay đổi vào vùng chờ, git commit mới ghi vào lịch sử.' },
        { prompt: 'Một commit lỗi đã push lên nhánh chung. Cách sửa nào an toàn cho đồng nghiệp?', options: ['git reset --hard rồi push --force', 'Xóa kho và tạo lại', 'git revert mã-commit', 'git stash'], correctIndex: 2, explanation: 'git revert tạo commit ngược lại và không viết lại lịch sử đã chia sẻ.' },
        { prompt: 'git reset --mixed làm gì với nội dung tệp trong thư mục làm việc?', options: ['Giữ nguyên', 'Xóa hết', 'Đưa vào vùng chờ', 'Đẩy lên GitHub'], correctIndex: 0, explanation: 'Mixed dời nhánh và làm trống vùng chờ, thư mục làm việc giữ nguyên.' },
        { prompt: 'Bạn lỡ commit tệp .env có khóa API lên kho công khai. Việc nào bắt buộc phải làm?', options: ['Chỉ cần thêm .env vào .gitignore', 'Thu hồi khóa và tạo khóa mới', 'Đổi tên tệp', 'Tạo nhánh mới'], correctIndex: 1, explanation: 'Khóa vẫn còn trong lịch sử, nên phải coi như đã lộ và thu hồi.' },
        { prompt: 'Trong tệp bị xung đột, phần nằm giữa <<<<<<< HEAD và ======= là gì?', options: ['Bản của nhánh đang gộp vào', 'Bản ở nhánh bạn đang đứng', 'Bản gốc chung', 'Bản đã được Git ghép xong'], correctIndex: 1, explanation: 'HEAD là nhánh hiện tại. Phần dưới dấu ======= là của nhánh kia.' },
      ] }],
    ]],
  ],
};
