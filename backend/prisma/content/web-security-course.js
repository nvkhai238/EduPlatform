module.exports = {
  category: 'Web Development',
  title: 'Bảo mật ứng dụng web qua từng thay đổi mã nguồn',
  thumbnail: 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?auto=format&fit=crop&w=1200&q=80',
  level: 'INTERMEDIATE',
  price: 0,
  description: 'Theo dấu một phiếu hỗ trợ từ lúc khách gửi yêu cầu đến khi nhân viên tải báo cáo. Bạn viết hàm kiểm tra quyền, tách dữ liệu khỏi câu SQL, mã hóa đầu ra HTML và review một pull request có nguy cơ làm lộ dữ liệu giữa các nhóm.',
  sections: [
    ['Ai được đọc phiếu hỗ trợ?', [
      ['Vẽ đường đi của một bản báo cáo', 7, `Cổng hỗ trợ sắp có nút xuất báo cáo cuối ca. Nhân viên chọn một nhóm, bấm xuất rồi quay lại tải tệp sau vài phút. Nếu bạn bắt đầu buổi review bằng câu hỏi "Đã kiểm tra đăng nhập chưa?", rất có thể cả nhóm sẽ trả lời "rồi" và bỏ qua khoảng thời gian giữa hai lần bấm.

Hãy viết điều cần bảo vệ bằng ngôn ngữ của người dùng. Một nhân viên chỉ được xuất phiếu của nhóm mà họ đang trực. Chỉ người yêu cầu xuất mới được tải báo cáo và họ phải còn trực nhóm đó khi tải. Ghi chú nội bộ được phép xuất cho nhân viên trực, còn khách gửi phiếu chỉ được xem phần trao đổi công khai của chính mình.

Vẽ luồng xử lý đủ ngắn để đọc thành tiếng. Trình duyệt gửi mã nhóm đến API. API ghi một yêu cầu xuất vào hàng đợi. Worker lấy yêu cầu, đọc phiếu từ cơ sở dữ liệu rồi lưu tệp vào kho riêng. Trình duyệt gửi mã báo cáo đến API để lấy tệp. Đánh dấu nơi dữ liệu đi từ một bên sang bên khác và ghi rõ bên nhận tin được điều gì.

Ví dụ, API biết danh tính qua phiên đã xác thực. Mã nhóm do trình duyệt chọn vẫn là một đề nghị. Worker nhận được mã người yêu cầu do API ghi, nhưng danh sách ca trực có thể đã đổi. Tệp trong kho cũng cần gắn với nhóm và người yêu cầu để API có căn cứ khi cho tải.

Bây giờ thử diễn tập trên giấy. Nhân viên gửi yêu cầu lúc 16 giờ 58, kết thúc ca lúc 17 giờ, worker nhận việc lúc 17 giờ 02. Theo quy định trên, worker phải đọc lại quyền và dừng trước khi tạo tệp. Nếu tệp đã tạo xong lúc 16 giờ 59, API vẫn phải từ chối lượt tải sau 17 giờ.

Hai mốc thời gian ấy cho bạn hai ca kiểm thử khác nhau. Với ca đầu, hãy kiểm tra cả việc kho không có tệp mới. Với ca sau, giữ nguyên tệp và kiểm tra người đã hết ca không nhận được nội dung. Đó là cách biến một mô hình mối đe dọa thành tiêu chí nghiệm thu.`, true],
      ['IDOR ở trang chi tiết và đường tải tệp', 7, `Danh sách cuối ca chỉ hiện phiếu thuộc nhóm đang trực. Khi bạn mở một dòng, trang chi tiết gọi \`GET /tickets/42\`. Handler tìm phiếu theo khóa chính rồi trả về cả ghi chú nội bộ. Điều gì bảo đảm phiếu 42 thuộc một trong các nhóm mà người gọi đang trực?

Nếu câu trả lời là "dòng này đến từ danh sách đã lọc", handler đang dựa vào lịch sử thao tác mà nó không kiểm chứng được. Một đường dẫn lưu từ ca trước cũng đủ làm giả định ấy sai. Lỗi dùng mã tham chiếu để truy cập đối tượng mà thiếu kiểm tra quyền tương ứng thường được gọi là IDOR.

Với màn hình dành riêng cho nhân viên, bạn có thể giới hạn ngay tập dữ liệu được tìm. Trong ví dụ PostgreSQL này, \`active_shifts\` là danh sách phân công còn hiệu lực. Tham số thứ nhất lấy từ đường dẫn, tham số thứ hai lấy từ phiên đã xác thực.

\`\`\`sql
SELECT t.id, t.subject, t.internal_note
FROM tickets AS t
WHERE t.id = $1
  AND EXISTS (
    SELECT 1 FROM active_shifts AS s
    WHERE s.team_id = t.team_id AND s.agent_id = $2
  )
\`\`\`

Khi truy vấn không trả dòng nào, handler dừng. Đừng thêm nhánh tìm lại theo mã phiếu để "hỗ trợ đường dẫn cũ". Nhánh đó sẽ bỏ đúng điều kiện vừa bảo vệ dữ liệu. Đổi khóa chính thành UUID có thể làm mã khó đoán hơn, nhưng người giữ liên kết cũ đã biết mã rồi.

Tách riêng quyền đọc phiếu và quyền tải báo cáo. Hai người cùng trực có thể cùng đọc phiếu 42. Theo quy định riêng của cổng, chỉ người yêu cầu xuất còn trực đúng nhóm mới được tải bản tổng hợp của mình. Vì vậy, tái sử dụng nguyên kiểm tra quyền đọc phiếu cho đường tải sẽ cấp quyền quá rộng.

Khi viết test tích hợp, tạo hai nhân viên cùng nhóm và một báo cáo thuộc người thứ nhất. Kiểm tra người thứ hai đọc được phiếu nhưng không tải được báo cáo. Sau đó kết thúc ca của người thứ nhất và gọi lại đường tải bằng chính phiên cũ. Cặp test này bắt được cả trường hợp quên kiểm tra chủ báo cáo lẫn trường hợp chỉ kiểm tra chủ báo cáo.`, true],
      ['Bài tập: quyết định quyền tải báo cáo', 18, `Viết \`canDownload(agent, report)\` cho API tải tệp. API đã đọc nhân viên và báo cáo từ nguồn tin cậy. Mỗi đối số có thể là \`null\` nếu không tìm thấy hoặc là một object dữ liệu có thể thiếu trường.

Trả về boolean. Chỉ cho tải khi \`agent.id\`, \`report.ownerId\` và \`report.teamId\` đều là chuỗi khác rỗng, hai mã người trùng nhau và \`agent.activeTeams\` là mảng chứa đúng mã nhóm của báo cáo. So sánh nguyên giá trị, phân biệt hoa thường, không ép kiểu. Những trường khác không cấp thêm quyền. Từ chối mọi trường hợp còn lại, kể cả khi hai mã người cùng bị thiếu.

Ví dụ, với \`{ id: "a", activeTeams: ["x", "y"] }\` và \`{ ownerId: "a", teamId: "y" }\`, kết quả là \`true\`. Nếu ca ở nhóm y đã kết thúc và mảng chỉ còn x, kết quả là \`false\`. Hàm chỉ quyết định quyền, không sửa dữ liệu đầu vào.`, true, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function canDownload(agent, report) {\n  return false;\n}\n',
          tests: [
            { call: 'canDownload({id:"a",activeTeams:["x","y"]},{ownerId:"a",teamId:"y"})', expected: true },
            { call: 'canDownload({id:"b",activeTeams:["x"],admin:true},{ownerId:"a",teamId:"x"})', expected: false },
            { call: 'canDownload({id:"a",activeTeams:["X"]},{ownerId:"a",teamId:"x"})', expected: false },
            { call: 'canDownload({activeTeams:["x"]},{teamId:"x"})', expected: false },
            { call: 'canDownload({id:"a",activeTeams:"xy"},{ownerId:"a",teamId:"x"})', expected: false },
            { call: 'canDownload({id:1,activeTeams:["x"]},{ownerId:"1",teamId:"x"})', expected: false },
            { call: 'canDownload({id:"a",activeTeams:[""]},{ownerId:"a",teamId:""})', expected: false },
            { call: '[canDownload(null,{}), canDownload({},null)]', expected: [false, false] },
          ],
          rubric: [
            { name: 'Kiểm tra đúng người yêu cầu và nhóm đang trực', points: 45 },
            { name: 'Từ chối khi thiếu dữ liệu hoặc sai kiểu', points: 35 },
            { name: 'Điều kiện dễ đọc, không sửa đầu vào', points: 20 },
          ],
        },
      }],
      ['SQL injection trong bộ lọc báo cáo', 8, `Bản xuất cuối ca có thêm hai lựa chọn. Nhân viên lọc theo trạng thái rồi sắp xếp theo thời điểm tạo hoặc tiêu đề. Cả hai giá trị đều đến từ ô chọn. Khi review, bạn cần phân biệt vị trí của chúng trong câu SQL.

Trạng thái nằm bên phải phép so sánh. Trình điều khiển cơ sở dữ liệu có thể nhận giá trị này riêng với văn bản SQL. Với node-postgres, truyền mảng giá trị theo thứ tự của các vị trí \`$1\`, \`$2\`. Ví dụ dưới đây chạy phía máy chủ sau khi đã kiểm tra quyền của nhân viên với nhóm.

\`\`\`js
async function listTickets(client, teamId, status, sort) {
  const order = sort === "subject" ? "subject ASC" : "created_at DESC";
  const text = "SELECT id, subject FROM tickets " +
    "WHERE team_id = $1 AND status = $2 ORDER BY " + order;
  return client.query(text, [teamId, status]);
}
\`\`\`

Hãy nhìn kỹ phép nối ở cuối. Giá trị được nối là một trong hai đoạn SQL do lập trình viên viết sẵn. Dù người dùng gửi gì, họ cũng không thể chèn thêm cú pháp vào đoạn này. Nếu sau này thêm chiều sắp xếp, hãy giữ nguyên tính chất đó cho cả cột lẫn chiều.

Vì sao không dùng \`ORDER BY $3\` rồi truyền tên cột? PostgreSQL không dùng tham số giá trị để thay cho tên cột. Đừng chữa bằng cách chép nguyên chuỗi nhận được vào câu truy vấn. Thay vào đó, ánh xạ mỗi lựa chọn nghiệp vụ sang một đoạn cố định như trên.

Một lỗi hay gặp lúc bổ sung bộ lọc là ghép sẵn điều kiện thành chuỗi rồi mới đưa cả chuỗi cho driver. Khi ấy driver đã nhận một câu SQL hoàn chỉnh, không còn biết ký tự nào vốn thuộc dữ liệu. Đặt dấu nháy quanh vị trí tham số cũng sai vì nó biến vị trí đó thành nội dung chuỗi SQL.

Bạn có thể kiểm tra bản sửa mà chưa cần kết nối cơ sở dữ liệu. Giữ nguyên lựa chọn sắp xếp, thay giá trị lọc và so sánh hai lần gọi driver. Văn bản SQL phải giống hệt nhau. Sau đó kiểm tra riêng quyền với nhóm. Một truy vấn tham số hóa vẫn có thể trả dữ liệu của nhóm mà người gọi không có quyền xem.`, true],
      ['Bài tập: tạo truy vấn cho bộ lọc', 20, `Viết \`ticketQuery(teamId, status, sort)\` trả về object gồm \`text\` và \`values\` để chuyển cho node-postgres. Hàm không kết nối cơ sở dữ liệu. Mã nhóm đã được kiểm tra quyền. Hai đối số đầu là chuỗi, giữ nguyên trong mảng \`values\` theo thứ tự mã nhóm rồi trạng thái, kể cả chuỗi rỗng hoặc có dấu nháy.

Khi \`sort\` bằng đúng chuỗi \`"newest"\`, văn bản SQL phải là \`SELECT id FROM tickets WHERE team_id = $1 AND status = $2 ORDER BY created_at DESC\`. Viết trên một dòng, cách nhau đúng một khoảng trắng, không có dấu chấm phẩy cuối câu.

Với \`"oldest"\`, thay phần cuối \`created_at DESC\` bằng \`created_at ASC\`. Với \`"subject"\`, thay bằng \`subject ASC\`. Mọi giá trị khác, kể cả khi thiếu đối số, đều dùng cách sắp xếp của \`"newest"\`. Chỉ ghép các đoạn SQL cố định.

Ví dụ, \`ticketQuery("x", "open", "oldest")\` cho \`values\` bằng \`["x", "open"]\` và \`text\` kết thúc bằng \`ORDER BY created_at ASC\`.

Nguồn tham khảo:
Threat Modeling https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html
Insecure Direct Object Reference Prevention https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html
SQL Injection Prevention https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
Queries https://node-postgres.com/features/queries`, true, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function ticketQuery(teamId, status, sort) {\n  return { text: "", values: [] };\n}\n',
          tests: [
            { call: "ticketQuery(\"x\", \"open\", \"newest\")", expected: { text: 'SELECT id FROM tickets WHERE team_id = $1 AND status = $2 ORDER BY created_at DESC', values: ["x", "open"] } },
            { call: "ticketQuery(\"a\", \"closed\", \"oldest\")", expected: { text: 'SELECT id FROM tickets WHERE team_id = $1 AND status = $2 ORDER BY created_at ASC', values: ["a", "closed"] } },
            { call: "ticketQuery(\"b\", \"O'Brien\", \"subject\")", expected: { text: 'SELECT id FROM tickets WHERE team_id = $1 AND status = $2 ORDER BY subject ASC', values: ["b", "O'Brien"] } },
            { call: "ticketQuery(\"c\", \"\", \"toString\")", expected: { text: 'SELECT id FROM tickets WHERE team_id = $1 AND status = $2 ORDER BY created_at DESC', values: ["c", ""] } },
            { call: "ticketQuery(\"d\", \"open\", \"subject DESC\")", expected: { text: 'SELECT id FROM tickets WHERE team_id = $1 AND status = $2 ORDER BY created_at DESC', values: ["d", "open"] } },
            { call: "ticketQuery(\"e\", \"pending\")", expected: { text: 'SELECT id FROM tickets WHERE team_id = $1 AND status = $2 ORDER BY created_at DESC', values: ["e", "pending"] } },
          ],
          rubric: [
            { name: 'Tách hai giá trị khỏi SQL và giữ đúng thứ tự', points: 40 },
            { name: 'Chỉ dùng các đoạn sắp xếp cố định và có mặc định an toàn', points: 40 },
            { name: 'Dùng chung phần truy vấn cố định, cấu trúc kết quả đúng', points: 20 },
          ],
        },
      }],
    ]],
    ['Dữ liệu phiếu trong trình duyệt', [
      ['XSS lưu trữ qua tiêu đề phiếu', 7, `Khách gửi phiếu với tiêu đề \`Lỗi hiển thị <b>trên điện thoại</b>\`. Trong danh sách, nhân viên thấy nguyên văn. Đến màn hình in, cụm "trên điện thoại" lại hiện đậm và hai thẻ biến mất. Đây là một dấu hiệu đáng điều tra dù chưa hề có đoạn mã nào chạy.

Hãy lần ngược từ màn hình in. Để tô màu trạng thái, người viết ghép cả hàng thành chuỗi HTML rồi gán vào \`innerHTML\`. Trình duyệt phân tích luôn phần tiêu đề theo cú pháp HTML. Khi người nhập có thể đưa nội dung thực thi vào trang của người đọc qua dữ liệu đã lưu, bạn gặp XSS lưu trữ. Việc chuỗi đến từ API nội bộ dễ khiến người viết màn hình in quên mất ai đã tạo chuỗi ban đầu.

Với ô chỉ chứa văn bản, tạo phần tử trước rồi gán dữ liệu vào \`textContent\` của ô. Bạn vẫn có thể trình bày trạng thái bằng một ô khác.

\`\`\`js
function appendSubject(row, ticket) {
  const cell = document.createElement("td");
  cell.textContent = ticket.subject;
  row.appendChild(cell);
}
\`\`\`

Nếu máy chủ dựng HTML, dùng cơ chế tự động mã hóa đầu ra của template cho vị trí văn bản. Đừng lưu sẵn tiêu đề đã mã hóa vào cơ sở dữ liệu. Chẳng hạn, dấu \`&\` đã biến thành \`&amp;\` sẽ hiện nguyên năm ký tự khi đi qua \`textContent\`. Một bản xuất văn bản thuần cũng sẽ nhận nhầm dữ liệu ấy.

Vị trí chèn quyết định cách bảo vệ. Nếu tiêu đề trở thành chữ trên liên kết, bạn vẫn gán nó vào \`textContent\` của thẻ liên kết. Địa chỉ đích là quyết định riêng. Với liên kết nội bộ, ứng dụng có thể tự dựng đường dẫn từ mã phiếu đã kiểm tra thay vì nhận nguyên URL từ tiêu đề. Mã hóa HTML không xác định được giao thức URL nào được phép.

Khi nghiệm thu, dùng cùng một phiếu ở danh sách, trang chi tiết và bản in. Đọc nội dung ô rồi xem cây DOM. Bạn cần thấy cả hai thẻ dưới dạng chữ và không có phần tử \`b\` do tiêu đề tạo ra. Chỉ so ảnh chụp sẽ khó phát hiện lỗi nếu kiểu chữ của bảng vốn đã đậm.`, false],
      ['Bài tập: mã hóa văn bản cho bản in HTML', 15, `Viết \`encodeText(value)\` nhận chuỗi văn bản gốc và trả về chuỗi đã mã hóa để đặt giữa thẻ mở và thẻ đóng của ô \`td\` trong HTML do máy chủ dựng. Bài này mô phỏng một bước của template, không dùng DOM.

Theo quy ước của bản in, đổi \`&\` thành \`&amp;\`, \`<\` thành \`&lt;\`, \`>\` thành \`&gt;\`, dấu nháy kép thành \`&quot;\` và dấu nháy đơn thành \`&#x27;\`. Chỉ xử lý mỗi ký tự gốc một lần, kể cả khi ký tự đó lặp lại. Giữ nguyên mọi ký tự khác, kể cả khoảng trắng, dấu tiếng Việt và xuống dòng. Chuỗi rỗng trả về chuỗi rỗng.

Ví dụ, \`A & B\` thành \`A &amp; B\`. Nếu khách gõ nguyên văn \`&lt;\` thì kết quả phải là \`&amp;lt;\` để người đọc vẫn thấy đúng điều khách đã viết. Không dùng hàm này để kiểm tra URL hay chèn dữ liệu vào mã JavaScript.`, false, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function encodeText(value) {\n  return value;\n}\n',
          tests: [
            { call: "encodeText(\"\")", expected: "" },
            { call: "encodeText(\"<b>A & B</b>\")", expected: "&lt;b&gt;A &amp; B&lt;/b&gt;" },
            { call: "encodeText(\"\\\"O'Brien\\\"\")", expected: "&quot;O&#x27;Brien&quot;" },
            { call: "encodeText(\"&lt;\")", expected: "&amp;lt;" },
            { call: "encodeText(\"  Lỗi\\nmới  \")", expected: "  Lỗi\nmới  " },
            { call: "encodeText(\"&&<<>>\")", expected: "&amp;&amp;&lt;&lt;&gt;&gt;" },
          ],
          rubric: [
            { name: 'Mã hóa đúng năm ký tự ở mọi vị trí', points: 50 },
            { name: 'Không mã hóa lại phần vừa sinh và giữ nguyên văn bản khác', points: 35 },
            { name: 'Mã dễ đối chiếu với quy ước của bản in', points: 15 },
          ],
        },
      }],
      ['CSRF khi đóng phiếu bằng cookie phiên', 8, `Nhân viên mở phiếu từ liên kết trong email. Trang có nút đóng phiếu. Một thay đổi nhằm tiết kiệm một lần bấm biến chính liên kết ấy thành \`GET /tickets/42/close\`. Chỉ cần trình duyệt mở đường dẫn trong lúc phiên còn hiệu lực là phiếu chuyển trạng thái. Máy chủ biết phiên của ai, nhưng dựa vào đâu để kết luận người đó muốn đóng phiếu?

Với CSRF, trình duyệt có thể gửi kèm thông tin xác thực trong một yêu cầu do trang khác khởi tạo. Trang khởi tạo thậm chí không cần đọc được phản hồi để gây thay đổi. Hãy giữ GET cho việc xem phiếu và dùng POST cho thao tác đóng. Đổi phương thức mới giải quyết được lỗi thay đổi dữ liệu qua liên kết. Biểu mẫu trên web cũng có thể gửi POST sang trang khác.

Cổng chạy trên HTTPS và dùng phiên phía máy chủ. Đây là dạng header trả về khi tạo phiên, trong đó \`SESSION_ID\` đại diện cho giá trị ngẫu nhiên do hệ thống quản lý phiên cấp.

\`\`\`http
Set-Cookie: __Host-session=SESSION_ID; Path=/; Secure; HttpOnly; SameSite=Lax
\`\`\`

\`Secure\` giới hạn việc gửi cookie qua kết nối an toàn. \`HttpOnly\` ngăn JavaScript đọc cookie qua \`document.cookie\`, nhưng trình duyệt vẫn có thể gửi nó cùng yêu cầu. Trên trình duyệt hỗ trợ tiền tố \`__Host-\`, cookie phải có \`Secure\`, có \`Path=/\` và không có \`Domain\`. Nhờ đó cookie chỉ thuộc về host đã đặt nó.

Với \`SameSite=Lax\` ghi rõ như trên, một lượt điều hướng cấp cao nhất từ site khác bằng GET vẫn có thể mang cookie. Đó chính là tình huống mở liên kết ban đầu. Đừng dùng thuộc tính này làm bằng chứng người dùng đã đồng ý.

Bật cơ chế chống CSRF của framework. Với mẫu synchronizer token, máy chủ giữ một token bí mật, khó đoán trong phiên và đưa bản tương ứng vào trường ẩn của biểu mẫu. Khi nhận POST, máy chủ từ chối nếu token thiếu hoặc không khớp với phiên, rồi kiểm tra quyền đóng phiếu trước khi ghi. Tránh đặt token vào URL vì URL có thể đi vào log.

Trong test tích hợp, giữ nguyên cookie hợp lệ và bỏ trường token. Kiểm tra cả trạng thái phiếu sau yêu cầu. Lặp lại với token của phiên khác. Nếu cả hai lần đều bị từ chối, hãy thử tiếp token đúng nhưng người dùng đã hết ca.`, false],
      ['Tự kiểm tra: từ truy vấn đến thao tác đóng phiếu', 8, null, false, { quiz: [
        { prompt: 'Báo cáo đã tạo xong trước khi người yêu cầu hết ca. Khi họ tải sau ca, API cần làm gì?', options: ['Cho tải nếu mã tệp còn đúng', 'Từ chối vì quyền đã hết', 'Cho tải nếu phiên chưa hết hạn', 'Dùng danh sách quyền lúc tạo tệp'], correctIndex: 1, explanation: 'Quyền tải phụ thuộc vào ca trực tại thời điểm tải, kể cả khi chính người đó đã tạo báo cáo.' },
        { prompt: 'Bộ lọc cần thêm cách xếp theo mức ưu tiên. Phần nào có thể đưa trực tiếp vào mảng giá trị của truy vấn?', options: ['Tên bảng', 'Tên cột ưu tiên', 'Chiều sắp xếp', 'Giá trị trạng thái'], correctIndex: 3, explanation: 'Tham số đại diện cho dữ liệu. Tên cột và chiều sắp xếp phải đến từ các lựa chọn SQL cố định.' },
        { prompt: 'Ô td được tạo bằng DOM và chỉ chứa chữ. Bạn đưa tiêu đề vào bằng cách nào?', options: ['Gán chuỗi gốc cho textContent', 'Gán chuỗi gốc cho innerHTML', 'Mã hóa HTML rồi gán cho textContent', 'Loại dấu nháy rồi ghép vào HTML'], correctIndex: 0, explanation: 'textContent tạo nội dung văn bản. Mã hóa trước sẽ làm người đọc thấy cả ký hiệu thực thể HTML.' },
        { prompt: 'Vì sao liên kết GET từ site khác vẫn có thể đóng phiếu dù cookie ghi SameSite=Lax?', options: ['HttpOnly cho phép mọi yêu cầu', 'Secure vô hiệu hóa SameSite', 'Đây có thể là điều hướng GET cấp cao nhất', 'Cookie có tên bắt đầu bằng __Host-'], correctIndex: 2, explanation: 'Lax cho phép trường hợp điều hướng này. GET phải giữ nguyên trạng thái nghiệp vụ.' },
        { prompt: 'Ca kiểm thử nào tách riêng việc đối chiếu token CSRF với phiên?', options: ['Gửi yêu cầu khi chưa đăng nhập', 'Giữ phiên hợp lệ, dùng token phiên khác', 'Gửi token đúng cho phiếu ngoài nhóm', 'Dùng phiên hết hạn và bỏ token'], correctIndex: 1, explanation: 'Giữ nguyên quyền và phiên, chỉ thay nguồn token giúp phát hiện bộ kiểm tra chỉ xét token có mặt hay không.' },
      ] }],
      ['Đặt security header cho trang in', 7, `Bản in mở trong tab riêng. Sau khi sửa cách hiển thị tiêu đề, bạn thấy một vấn đề khác. Trang in dùng mẫu HTML riêng và đi qua một đường trả phản hồi khác với trang chi tiết. Những header bạn vừa kiểm tra ở trang chi tiết có thể vắng mặt đúng ở nơi chứa toàn bộ ghi chú nội bộ.

Mở bảng Network của trình duyệt, chọn yêu cầu lấy tài liệu HTML của bản in và đọc response header. Với trang chỉ chạy JavaScript từ tệp cùng origin và không cần được nhúng, bạn có thể thử chính sách sau trên môi trường kiểm thử.

\`\`\`http
Content-Type: text/html; charset=utf-8
X-Content-Type-Options: nosniff
Reporting-Endpoints: csp="https://support.example.com/csp-reports"
Content-Security-Policy-Report-Only: script-src 'self'; frame-ancestors 'none'; report-to csp
\`\`\`

\`script-src 'self'\` giới hạn nguồn script về cùng origin. Với chính sách này, đoạn script viết trực tiếp trong HTML và thuộc tính như \`onclick\` sẽ vi phạm. \`frame-ancestors 'none'\` yêu cầu không cho trang khác nhúng tài liệu này vào khung, kể cả trang cùng origin. Nếu giao diện xem trước đang dùng iframe, bạn vừa tìm ra một điểm cần thống nhất với nhóm sản phẩm.

Ở chế độ Report-Only, trình duyệt ghi nhận vi phạm mà chưa chặn theo chính sách này. Mở console rồi bấm nút in. Nếu thấy vi phạm do \`onclick\`, chuyển phần gắn sự kiện vào tệp JavaScript cùng origin. Ở đây, \`report-to csp\` chọn nơi nhận mang tên \`csp\` đã khai báo trong \`Reporting-Endpoints\`. Thay URL minh họa bằng địa chỉ HTTPS của dịch vụ nhận báo cáo mà bạn kiểm soát.

Khi đã thử các luồng cần dùng, đổi tên header thành \`Content-Security-Policy\` và kiểm tra lại dưới chế độ thực thi. Thử cả mở trực tiếp lẫn nhúng vào trang kiểm thử. Trang mở trực tiếp vẫn phải in được, còn lượt nhúng phải bị chặn. Nếu nút in hỏng, kiểm tra cả phản hồi của tệp script. Nếu phản hồi của chính tệp script có \`nosniff\` nhưng lại khai báo kiểu nội dung HTML, trình duyệt sẽ chặn tệp đó. Hãy sửa đường dẫn hoặc kiểu nội dung ở nơi phục vụ tệp.

Chính sách trên vẫn tin nguồn script cùng origin. Nó cũng không ngăn tiêu đề bị hiểu nhầm thành thẻ định dạng. Giữ ca kiểm thử cây DOM của bài trước ngay cả khi console không báo vi phạm.

Nguồn tham khảo:
Cross Site Scripting Prevention https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
Cross-Site Request Forgery Prevention https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
Set-Cookie header - HTTP https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie
HTTP Headers https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html
Content Security Policy https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html
Content-Security-Policy-Report-Only header - HTTP https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy-Report-Only
Content-Security-Policy: frame-ancestors directive - HTTP https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors`, false],
    ]],
    ['Đăng nhập và vòng đời quyền truy cập', [
      ['Lưu mật khẩu và thay đổi chi phí băm', 7, `Cổng hỗ trợ có tài khoản nhân viên được tạo ở nhiều thời điểm. Bạn muốn tăng chi phí băm mật khẩu. Một đề xuất là chạy tác vụ ban đêm, đọc toàn bộ giá trị băm rồi băm lại với cấu hình mới. Hãy thử mô tả chính xác dữ liệu mà hàm xác minh sẽ nhận vào sáng hôm sau.

Người dùng vẫn nhập mật khẩu cũ. Nếu tác vụ dùng chuỗi băm cũ làm đầu vào thay cho mật khẩu và ghi đè bản ghi, hàm xác minh thông thường sẽ nhận hai đầu vào khác nhau giữa lúc tạo và lúc kiểm tra. Bạn cũng không thể lấy lại mật khẩu gốc từ bản ghi bằng thao tác giải mã. Thời điểm thuận tiện để nâng cấu hình là ngay sau một lần xác minh thành công.

Với hệ thống mới, OWASP khuyến nghị Argon2id. Một cấu hình tối thiểu được nêu trong hướng dẫn là 19 MiB bộ nhớ, 2 lượt và độ song song 1. Kiểm tra đơn vị mà thư viện nhận. Nếu tham số bộ nhớ tính theo KiB thì 19 MiB tương ứng 19456 KiB. Chọn thư viện quản lý salt ngẫu nhiên riêng cho mỗi mật khẩu và lưu chuỗi có đủ thông tin để xác minh lại, gồm thuật toán, tham số, salt và kết quả băm.

Salt khiến hai tài khoản dùng cùng mật khẩu thường có bản ghi khác nhau. Salt có thể nằm ngay trong bản ghi. Chi phí bộ nhớ và tính toán làm tăng chi phí của từng lần đoán khi dữ liệu bị lộ. Hai cơ chế này giải quyết hai vấn đề riêng.

Khi đăng nhập, dùng hàm xác minh của thư viện theo cấu hình ghi trong bản cũ. Nếu đúng và cấu hình cần nâng, dùng mật khẩu vừa nhập để tạo bản mới. Chỉ cập nhật nếu bản ghi vẫn là bản vừa kiểm tra, tránh ghi đè mật khẩu mà người dùng vừa đặt lại ở cửa sổ khác. Với tài khoản lâu ngày không đăng nhập, lập kế hoạch buộc đặt lại khi ngừng hỗ trợ cấu hình cũ.

Trước khi tăng chi phí, đo thời gian và bộ nhớ khi nhiều nhân viên cùng đăng nhập đầu ca. Một lần băm chạy nhanh trên máy cá nhân chưa cho bạn biết dịch vụ còn đủ bộ nhớ khi nhiều yêu cầu cùng chạy hay không.`, false],
      ['Giới hạn số lần đăng nhập mà không khóa cả ca trực', 7, `Đầu ca, nhiều máy trong văn phòng cùng đi ra Internet qua một địa chỉ IP. Một nhân viên quên mật khẩu và thử lại liên tục. Nếu bộ đếm chỉ có khóa là IP, những người còn lại có thể bị chặn dù chưa từng nhập sai. Ngược lại, số lần thử trên cùng một tài khoản có thể bị chia nhỏ giữa nhiều địa chỉ.

Hãy bắt đầu từ câu hỏi bộ đếm đo điều gì. Để giới hạn số lần đoán trên một tài khoản, gắn số lần thất bại với tài khoản đó. Dùng thêm giới hạn theo nguồn để bảo vệ năng lực xử lý chung trước khi gọi hàm băm tốn bộ nhớ. Hai giới hạn cần ngưỡng riêng vì một nguồn có thể phục vụ nhiều người.

Thử viết một chính sách để nhóm kiểm tra được. Trong ví dụ này, sau năm lần sai liên tiếp trong mười phút, tài khoản phải chờ một phút. Yêu cầu trong lúc chờ không kéo dài thời gian chờ. Hết phút đó thì bắt đầu lượt đếm mới. Đăng nhập thành công xóa chuỗi thất bại. Đây là số liệu giả định để diễn tập, bạn cần chọn lại dựa trên tải và chi phí hỗ trợ người bị chặn nhầm.

Lần sai thứ năm hoàn tất lúc 08 giờ 04 phút 20 giây. Yêu cầu lúc 08 giờ 05 phút 19 giây phải bị chặn trước bước băm. Đúng 08 giờ 05 phút 20 giây thì được thử lại. Dùng đồng hồ điều khiển được trong test để kiểm tra hai mốc, tránh bắt bộ test chờ một phút thật.

Nếu API có hai tiến trình, hãy cho chúng xử lý luân phiên trong cùng ca kiểm thử. Mỗi tiến trình giữ bộ đếm riêng sẽ chỉ thấy một phần số lần thất bại. Dùng kho chung và cập nhật số đếm cùng hạn chờ trong một thao tác nguyên tử. Kiểm tra thêm hai lần sai hoàn tất gần như đồng thời để phát hiện việc ghi đè kết quả của nhau.

Khóa kéo dài cũng có thể khiến chủ tài khoản bị mất quyền truy cập do người khác liên tục nhập sai. Cần có đường khôi phục được bảo vệ riêng. Phản hồi công khai nên dùng thông báo chung cho tên đăng nhập không tồn tại và mật khẩu sai để tránh tiết lộ danh sách tài khoản.`, false],
      ['Phiên đã kết thúc nhưng JWT vẫn còn hạn', 9, `Nhân viên đăng xuất khỏi cổng lúc 17 giờ. Một tác vụ đã xếp hàng vẫn gọi được dịch vụ báo cáo lúc 17 giờ 01. Trước khi kết luận đăng xuất bị lỗi, bạn cần biết dịch vụ vừa dựa vào bằng chứng nào để nhận yêu cầu.

Ở cổng web, cookie mang mã phiên. Sau khi đăng nhập hoặc nâng đặc quyền, cấp mã phiên mới và vô hiệu hóa mã cũ để một mã đã biết từ trước không dùng được với quyền mới. Máy chủ áp dụng cả hạn do không hoạt động và hạn tối đa tính từ lúc tạo phiên. Khi đăng xuất, hủy phiên ở máy chủ và yêu cầu trình duyệt xóa cookie. Chỉ xóa cookie trên một máy vẫn để bản sao mã phiên có giá trị nếu máy chủ còn chấp nhận nó.

Giả sử cổng còn nhận JWT có chữ ký từ dịch vụ định danh để gọi API báo cáo thay mặt nhân viên. API này xác minh token độc lập. Xóa phiên tại cổng không tự thay đổi chữ ký hay thời hạn của token đã cấp. Nếu nghiệp vụ yêu cầu đăng xuất có hiệu lực ngay cả với tác vụ chờ, dịch vụ phải có cách tra cứu trạng thái thu hồi, chẳng hạn tham chiếu đến phiên gốc và kiểm tra phiên còn hoạt động trước khi xử lý.

Khi cấu hình thư viện xác minh, đặt trước danh sách thuật toán được phép và nguồn khóa tin cậy gắn với bên phát hành. Với hợp đồng của API này, bắt buộc có \`iss\` đúng bên phát hành, \`aud\` chứa định danh dịch vụ báo cáo và \`exp\` còn hiệu lực. Khi không cho phép sai lệch đồng hồ, đến đúng thời điểm \`exp\` là hết hạn. Đừng để dữ liệu do token tự khai quyết định thuật toán nào được tin.

Một ca kiểm thử đáng giữ là token còn hạn do đúng bên phát hành ký, nhưng chỉ cấp cho dịch vụ thông báo. API báo cáo phải từ chối vì sai đối tượng nhận. Nếu test chỉ dùng token hỏng chữ ký, bạn không biết bước kiểm tra \`aud\` có thực sự chạy hay không.

Cuối cùng, phân biệt đăng xuất với hết ca. Nhân viên vẫn có thể đăng nhập để xem lịch tuần tới dù không còn quyền đọc nhóm cũ. Ngay cả khi phiên và JWT đều hợp lệ, worker vẫn phải đối chiếu phân công hiện tại trước khi xuất dữ liệu.

Nguồn tham khảo:
Password Storage https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
Authentication https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
Session Management https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
RFC 8725: JSON Web Token Best Current Practices https://www.rfc-editor.org/rfc/rfc8725.html
RFC 7519: JSON Web Token (JWT) https://www.rfc-editor.org/rfc/rfc7519.html`, false],
    ]],
    ['Review thay đổi trước khi phát hành', [
      ['Khi khóa truy cập kho tệp xuất hiện trong log', 7, `Worker xuất báo cáo thỉnh thoảng không ghi được tệp. Để tìm nguyên nhân, một pull request thêm lệnh ghi toàn bộ cấu hình của client lưu trữ mỗi khi gặp lỗi. Cấu hình có khóa truy cập. Từ lúc bản sửa được chạy, bất kỳ ai được đọc log đó đều có thể nhìn thấy khóa dù họ không có quyền đọc kho bí mật.

Trước khi sửa dòng log, xác định bạn đang review mã chưa chạy hay xử lý một bí mật đã lộ. Nếu mã chưa chạy ở đâu và khóa chưa xuất hiện trong đầu ra, chặn thay đổi và thêm test. Nếu log đã chứa khóa thật, phải coi khóa đó là đã lộ. Thu hồi ngay tại nơi cấp, cấp thông tin xác thực thay thế với quyền tối thiểu và kiểm tra worker hoạt động lại. Xóa dòng log trong phiên bản tiếp theo không làm mất hiệu lực các bản sao khóa.

Hãy xem worker cần làm gì. Nếu nó chỉ tạo tệp trong vùng báo cáo, đừng cấp quyền đọc toàn bộ kho hay xóa bản sao lưu. Tách danh tính của worker khỏi danh tính của API tải tệp. Dùng cơ chế cấp bí mật lúc chạy, ưu tiên thông tin xác thực ngắn hạn nếu hạ tầng hỗ trợ. Đừng đưa khóa dài hạn vào mã nguồn hoặc gói JavaScript gửi cho trình duyệt.

Để điều tra lỗi ghi, nhóm vận hành cần biết công đoạn, mã tác vụ và loại lỗi. Chọn trước các trường được phép ghi. Trong ví dụ này, \`jobId\` là mã nội bộ do máy chủ sinh và \`denied\` là boolean do bộ xử lý lỗi xác định.

\`\`\`js
function storageFailure(jobId, denied) {
  return {
    event: "report_write_failed",
    jobId,
    reason: denied ? "access_denied" : "storage_error"
  };
}
\`\`\`

Dùng một chuỗi đánh dấu giả trong cấu hình kiểm thử, buộc thao tác ghi thất bại rồi kiểm tra đầu ra thực tế của logger. Có thể hàm trên chỉ trả ba trường nhưng middleware lại tự đính kèm đối tượng lỗi ban đầu.

Nếu đã có sự cố, xác định khoảng thời gian phơi lộ và các nơi nhận bản sao log. Hạn chế quyền đọc, kiểm tra lịch sử sử dụng khóa và phối hợp xử lý các bản ghi nhạy cảm theo quy trình lưu bằng chứng. Không dán lại khóa vào phiếu điều tra.`, false],
      ['Đọc cảnh báo của thư viện tạo báo cáo', 7, `Công cụ quét phát hiện một thư viện có lỗ hổng đúng ngày chuẩn bị phát hành. Tên gói bị cảnh báo không có trong danh sách thư viện nhóm khai báo trực tiếp. Người viết pull request cho rằng công cụ quét nhầm. Trước khi đóng cảnh báo, hãy xem cây phụ thuộc của đúng bản build sẽ được triển khai.

Giả sử worker dùng thư viện tạo tài liệu, còn thư viện này dùng một gói đọc ảnh để chèn logo. Gói đọc ảnh là phụ thuộc gián tiếp. Ghi lại đường từ worker đến gói đó, phiên bản thực tế trong bản build và khoảng phiên bản bị ảnh hưởng theo thông báo của bên duy trì. Nếu cây có hai bản của cùng một gói, kiểm tra cả hai. Việc một nhánh đã dùng bản sửa chưa nói gì về nhánh còn lại.

Tiếp theo, đọc điều kiện xảy ra lỗi trong thông báo. Giả sử lỗi chỉ xuất hiện khi đọc một định dạng ảnh nhất định. Hiện tại, worker chỉ đọc logo cố định đi kèm ứng dụng. Pull request lần này cho phép mỗi nhóm hỗ trợ tự tải logo lên. Chính thay đổi nguồn dữ liệu làm cho đánh giá rủi ro ở lần review trước cần được xem lại, dù phiên bản thư viện giữ nguyên.

Tìm bản cập nhật của thư viện tạo tài liệu đã dùng gói đọc ảnh được sửa. Thử nâng trong môi trường kiểm thử, dựng lại rồi kiểm tra cây phụ thuộc thực tế. Nếu chỉ sửa dòng khai báo mà bản build vẫn mang bản cũ, cảnh báo chưa được giải quyết. Kiểm tra cả đường xuất không có logo và đường có logo hợp lệ, đối chiếu số trang, tiêu đề và khả năng mở tệp.

Nếu chưa thể nâng vì thay đổi giao diện thư viện, một lựa chọn tạm thời là hoãn chức năng tải logo và giữ nguồn ảnh cố định. Kiểm tra cả tác vụ đã nằm trong hàng đợi và các đường nhập ảnh khác trước khi kết luận đầu vào đã được giới hạn. Ghi rõ ai theo dõi bản sửa và ngày đánh giá lại.

Trong phần review, tách điều đã xác minh khỏi giả định. Bạn có thể biết chắc phiên bản gói trong worker nhưng vẫn chưa biết trang xem trước có dùng cùng bộ đọc ảnh hay không. Ghi nhận phần chưa kiểm tra để người duyệt hiểu phạm vi của quyết định phát hành.`, false],
      ['Tự kiểm tra: quyết định khi phát hành', 8, null, false, { quiz: [
        { prompt: 'Khi nào có thể nâng cấu hình băm từ mật khẩu gốc mà không yêu cầu đặt lại?', options: ['Khi tải danh sách tài khoản', 'Sau khi xóa cookie phiên', 'Ngay sau khi xác minh mật khẩu thành công', 'Khi gia hạn JWT bằng phiên cũ'], correctIndex: 2, explanation: 'Lúc này máy chủ có mật khẩu vừa được xác minh để tạo bản ghi mới.' },
        { prompt: 'Hai tiến trình API nhận luân phiên các lần đăng nhập sai. Muốn áp dụng cùng một ngưỡng cho tài khoản, nên làm gì?', options: ['Cập nhật nguyên tử trong kho chung', 'Giữ bộ đếm riêng rồi cộng cuối ngày', 'Chia đôi ngưỡng cho từng tiến trình', 'Gắn bộ đếm vào cookie trình duyệt'], correctIndex: 0, explanation: 'Kho chung giúp cả hai tiến trình thấy cùng trạng thái. Cập nhật nguyên tử tránh mất lượt khi ghi đồng thời.' },
        { prompt: 'JWT còn hạn, chữ ký hợp lệ, chỉ dành cho dịch vụ thông báo. API báo cáo phải xử lý thế nào?', options: ['Chấp nhận nếu cùng bên ký', 'Chấp nhận nếu nhân viên còn trực', 'Chỉ cho tải báo cáo cũ', 'Từ chối vì sai aud'], correctIndex: 3, explanation: 'Bên ký có thể cấp token cho nhiều dịch vụ. API phải thuộc tập đối tượng nhận.' },
        { prompt: 'Khóa ghi kho đã xuất hiện trong log. Việc nào trực tiếp làm bản sao khóa cũ mất hiệu lực?', options: ['Xóa tệp log cục bộ', 'Thu hồi khóa tại nơi cấp', 'Đổi tên biến cấu hình', 'Giới hạn người đọc log mới'], correctIndex: 1, explanation: 'Chỉ thay đổi nơi lưu hoặc quyền xem log không vô hiệu hóa khóa đã bị sao chép.' },
        { prompt: 'Bản phát hành cho phép tải logo riêng. Bằng chứng nào quan trọng nhất để đánh giá lại cảnh báo gói đọc ảnh?', options: ['Số người duyệt pull request', 'Tên gói trong danh sách trực tiếp', 'Phiên bản thực và đường ảnh đi vào bộ đọc', 'Kích thước bản xuất khi dùng logo cũ'], correctIndex: 2, explanation: 'Cần đối chiếu cả phiên bản và điều kiện kích hoạt lỗi với đường xử lý mới.' },
      ] }],
      ['Bài viết: review pull request xuất báo cáo cuối ca', 35, `Bạn là người duyệt cuối trước khi bật tính năng xuất báo cáo. Hãy viết nhận xét trực tiếp cho tác giả pull request, khoảng 350 đến 500 từ. Mở đầu bằng quyết định có cho phát hành hay chưa và lý do quan trọng nhất.

API đã xác thực phiên và kiểm tra CSRF. Khi xếp hàng, API kiểm tra người yêu cầu đang trực nhóm đã chọn rồi lưu \`ownerId\` và \`teamId\` vào job. Worker có thể chạy sau khi ca kết thúc. Dưới đây là phần xử lý mới. \`store.put\` ghi vào kho riêng, \`store.read\` trả nội dung tệp. \`storageConfig\` chứa khóa thật khi triển khai.

\`\`\`js
async function build(job) {
  try {
    const rows = await tickets.forTeam(job.teamId);
    await store.put(job.id, await renderReport(rows));
  } catch (error) {
    logger.error({ jobId: job.id, storageConfig });
    throw error;
  }
}

async function download(agent, jobId) {
  const job = await jobs.find(jobId);
  if (!job || job.ownerId !== agent.id) return null;
  return store.read(job.id);
}
\`\`\`

Quy định vẫn như đầu khóa. Người yêu cầu phải còn trực đúng nhóm khi worker chạy và khi tải. Chỉ chủ báo cáo được tải. Bản thay đổi chưa chạy với khóa thật. Cùng pull request có chức năng nhận logo do người dùng tải lên. Công cụ quét báo một phụ thuộc gián tiếp của bộ tạo báo cáo có lỗi đọc ảnh. Chưa có thông tin về phiên bản thực tế hay định dạng ảnh bị ảnh hưởng.

Chỉ rõ từng vị trí cần sửa, điều kiện dẫn đến hậu quả và cách sửa tối thiểu. Phân biệt việc ngăn lộ khóa ở bản này với việc cần làm nếu sau đó phát hiện khóa thật trong log cũ. Nêu bằng chứng bạn muốn xem trước khi quyết định cho phép dùng logo mới và đề xuất biện pháp tạm thời trong lúc chờ xác minh.

Kết thúc bằng các ca kiểm thử có dữ liệu ban đầu, thời điểm thay đổi quyền và kết quả quan sát được. Bao gồm một lượt hợp lệ, hai thời điểm hết ca khác nhau, một đồng nghiệp cùng nhóm và một lần ghi kho thất bại. Nêu rõ trường hợp nào không được tạo tệp và trường hợp nào chỉ cần chặn tải.

Nguồn tham khảo:
Secrets Management https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
Logging https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
Vulnerable Dependency Management https://cheatsheetseries.owasp.org/cheatsheets/Vulnerable_Dependency_Management_Cheat_Sheet.html
Insecure Direct Object Reference Prevention https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html`, false, {
        assignment: {
          kind: 'ESSAY',
          rubric: [
            { name: 'Quyết định phát hành rõ ràng, ưu tiên theo hậu quả', points: 10 },
            { name: 'Phân tích hai thời điểm kiểm tra ca trực và giữ điều kiện chủ báo cáo', points: 30 },
            { name: 'Sửa log và phân biệt cách ứng phó khi khóa đã lộ', points: 20 },
            { name: 'Yêu cầu bằng chứng về phiên bản, đường xử lý ảnh và biện pháp tạm thời', points: 15 },
            { name: 'Năm tình huống kiểm thử có đầu vào và kết quả quan sát được', points: 25 },
          ],
        },
      }],
    ]],
  ],
};
