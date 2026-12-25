module.exports = {
  category: 'Web Development',
  title: 'JavaScript qua bài tập: viết mã, chạy thử, nhận góp ý',
  thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
  level: 'BEGINNER',
  price: 0,
  description:
    'Bốn bài tập JavaScript lấy từ việc thật như tính đơn hàng, đếm từ, gom nhóm và kiểm tra biểu mẫu, cùng hai bài viết giúp bạn trình bày dự án khi đi xin việc. Bạn chạy thử ngay trong trình duyệt, AI chấm theo từng tiêu chí và chỉ ra chỗ cần sửa.',
  sections: [
    ['Mảng và chuỗi', [
      ['Cách làm bài tập trong khóa học này', 4, `Khóa học này dành cho người đã biết biến, hàm, câu lệnh if và vòng lặp trong JavaScript. Mỗi phần có một bài đọc ngắn, sau đó là bài tập.

Với bài tập lập trình, bạn sửa đoạn mã có sẵn trong khung soạn thảo rồi bấm "Chạy thử". Mã chạy ngay trong trình duyệt của bạn. Mỗi ca kiểm thử gọi hàm của bạn với một dữ liệu và so kết quả với kết quả cần có. Nếu sai, bạn thấy cả hai giá trị để so sánh. Mã chạy quá ba giây sẽ bị dừng, thường là do vòng lặp không có điểm kết thúc.

Khi các ca kiểm thử đã đúng, bấm "Nộp bài để AI chấm". AI chấm theo các tiêu chí ghi ở đầu bài: chạy đúng chỉ là một phần, phần còn lại là cách đặt tên, cách chia nhỏ vấn đề và cách xử lý trường hợp lạ. Từ 70 điểm trở lên là đạt và bài học được tính là hoàn thành.

Bạn nộp lại bao nhiêu lần cũng được trong hạn mức AI mỗi ngày. Cách học tốt nhất là đọc góp ý, tự sửa, rồi nộp lại, thay vì nhờ AI viết hộ. Nếu thấy điểm chưa hợp lý, hãy hỏi trong phần Hỏi đáp: giảng viên xem được bài nộp và sửa được điểm.

Khi bí, hãy thử theo thứ tự sau: đọc lại đề và tự nói bằng lời hàm nhận gì, trả về gì; làm tay với một dữ liệu nhỏ; viết trường hợp đơn giản nhất trước rồi mới thêm trường hợp khó.`, true],
      ['Duyệt mảng: for, map, filter và reduce', 8, `Phần lớn việc xử lý dữ liệu trong JavaScript là đi qua một mảng và làm gì đó với từng phần tử. Có bốn cách hay dùng, mỗi cách nói rõ một ý định.

for...of dùng khi bạn cần đi qua từng phần tử và tự quyết định làm gì, kể cả dừng giữa chừng bằng break.

\`\`\`js
for (const name of ['An', 'Bình']) {
  console.log(name);
}
\`\`\`

map tạo một mảng mới có cùng số phần tử, mỗi phần tử được biến đổi. filter tạo một mảng mới chỉ gồm những phần tử thỏa điều kiện. Cả hai không sửa mảng gốc.

\`\`\`js
const prices = [120, 80, 200];
const withTax = prices.map((price) => price * 1.1);
const expensive = prices.filter((price) => price >= 100); // [120, 200]
\`\`\`

reduce gộp cả mảng thành một giá trị duy nhất, ví dụ một tổng. Tham số thứ hai là giá trị khởi đầu.

\`\`\`js
const total = prices.reduce((sum, price) => sum + price, 0); // 400
\`\`\`

Đừng bỏ qua giá trị khởi đầu. Nếu thiếu số 0 ở cuối, gọi reduce trên mảng rỗng sẽ báo lỗi TypeError, và giỏ hàng trống là trường hợp chắc chắn xảy ra ngoài đời.

Các hàm này nối được với nhau: lọc trước, tính sau. Đọc từ trên xuống, đoạn mã kể lại đúng những gì bạn muốn làm.

\`\`\`js
const totalOfExpensive = prices
  .filter((price) => price >= 100)
  .reduce((sum, price) => sum + price, 0); // 320
\`\`\`

Nếu phần bên trong reduce dài quá hai dòng, một vòng for...of thường dễ đọc hơn. Chọn cách nào cũng được, miễn người đọc hiểu ngay.`, true],
      ['Bài tập: tính tổng đơn hàng', 15, `Một cửa hàng lưu giỏ hàng dưới dạng mảng. Mỗi phần tử có price (đơn giá), quantity (số lượng) và có thể có cancelled: true nếu khách đã bỏ món đó.

Viết hàm orderTotal(items) trả về tổng tiền của những món không bị hủy. Giỏ hàng trống có tổng bằng 0.

\`\`\`js
orderTotal([
  { price: 50, quantity: 2 },
  { price: 30, quantity: 1, cancelled: true },
]); // 100
\`\`\`

Hàm không được thay đổi mảng nhận vào.`, true, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function orderTotal(items) {\n  // Viết mã của bạn ở đây\n}\n',
          tests: [
            { call: 'orderTotal([{ price: 50, quantity: 2 }])', expected: 100 },
            { call: 'orderTotal([])', expected: 0 },
            { call: 'orderTotal([{ price: 50, quantity: 2 }, { price: 30, quantity: 1, cancelled: true }])', expected: 100 },
            { call: 'orderTotal([{ price: 10, quantity: 3, cancelled: false }, { price: 5, quantity: 1 }])', expected: 35 },
          ],
          rubric: [
            { name: 'Kết quả đúng với mọi ca kiểm thử', points: 50 },
            { name: 'Xử lý giỏ hàng trống và món đã hủy', points: 20 },
            { name: 'Mã dễ đọc: tên biến rõ nghĩa, không lặp thừa', points: 20 },
            { name: 'Không thay đổi mảng nhận vào', points: 10 },
          ],
        },
      }],
      ['Bài tập: đếm số lần xuất hiện của từ', 20, `Viết hàm countWords(text) nhận một câu và trả về một đối tượng, trong đó mỗi khóa là một từ viết thường, giá trị là số lần từ đó xuất hiện.

\`\`\`js
countWords('Học đi đôi với hành, học mãi'); // { học: 2, đi: 1, đôi: 1, với: 1, hành: 1, mãi: 1 }
\`\`\`

Yêu cầu: không phân biệt chữ hoa và chữ thường; bỏ các dấu câu . , ! ? đứng cạnh từ; nhiều khoảng trắng liền nhau được coi như một; chuỗi rỗng hoặc chỉ có khoảng trắng trả về {}.

Gợi ý: thử in ra kết quả của '  a  b '.split(' ') trước khi viết. Bạn sẽ thấy những chuỗi rỗng cần xử lý.`, false, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function countWords(text) {\n  const counts = {};\n  // Viết mã của bạn ở đây\n  return counts;\n}\n',
          tests: [
            { call: "countWords('mèo chó mèo')", expected: { mèo: 2, chó: 1 } },
            { call: "countWords('Học đi đôi với hành, học mãi')", expected: { học: 2, đi: 1, đôi: 1, với: 1, hành: 1, mãi: 1 } },
            { call: "countWords('  xin   chào  ')", expected: { xin: 1, chào: 1 } },
            { call: "countWords('Đi! Đi? Đi.')", expected: { đi: 3 } },
            { call: "countWords('   ')", expected: {} },
          ],
          rubric: [
            { name: 'Kết quả đúng với mọi ca kiểm thử', points: 50 },
            { name: 'Xử lý khoảng trắng thừa, dấu câu và chuỗi rỗng', points: 25 },
            { name: 'Mã dễ đọc, các bước xử lý tách rõ', points: 25 },
          ],
        },
      }],
    ]],
    ['Đối tượng và dữ liệu thật', [
      ['Dùng đối tượng làm bảng tra cứu', 7, `Giả sử bạn có danh sách 1.000 học viên và cần tìm học viên theo mã nhiều lần. Mỗi lần dùng find, JavaScript đi qua mảng từ đầu cho đến khi gặp. Nếu làm việc đó 1.000 lần, bạn có thể tốn tới gần nửa triệu phép so sánh.

Thay vào đó, đi qua mảng một lần và ghi vào một đối tượng với khóa là mã học viên. Sau đó mỗi lần tra cứu chỉ là một phép đọc.

\`\`\`js
const students = [
  { id: 'a1', name: 'An' },
  { id: 'b2', name: 'Bình' },
];

const byId = {};
for (const student of students) {
  byId[student.id] = student;
}

byId.b2.name; // 'Bình'
\`\`\`

Khi một khóa ứng với nhiều phần tử, giá trị sẽ là một mảng. Trước khi thêm, cần chắc rằng mảng đó đã tồn tại. Toán tử ??= gán giá trị chỉ khi bên trái đang là null hoặc undefined, nên rất hợp cho việc này.

\`\`\`js
const groups = {};
groups['A'] ??= [];
groups['A'].push('An');
\`\`\`

Khóa của đối tượng luôn là chuỗi (hoặc Symbol). Nếu bạn dùng số 1 làm khóa, nó trở thành '1'. Khi cần khóa là kiểu khác, hoặc khi khóa do người dùng nhập vào, hãy dùng Map: Map giữ nguyên kiểu của khóa và không có sẵn các thuộc tính kế thừa như constructor hay toString.`],
      ['Bài tập: gom nhóm theo thuộc tính', 20, `Viết hàm groupBy(list, key) nhận một mảng các đối tượng và tên một thuộc tính. Hàm trả về một đối tượng, trong đó mỗi khóa là một giá trị của thuộc tính, giá trị là mảng các phần tử có cùng giá trị đó, giữ nguyên thứ tự ban đầu.

\`\`\`js
groupBy([
  { name: 'An', class: 'A' },
  { name: 'Bình', class: 'B' },
  { name: 'Chi', class: 'A' },
], 'class');
// {
//   A: [{ name: 'An', class: 'A' }, { name: 'Chi', class: 'A' }],
//   B: [{ name: 'Bình', class: 'B' }],
// }
\`\`\`

Hàm phải dùng được với bất kỳ tên thuộc tính nào, không riêng class. Danh sách rỗng trả về {}.

Hãy tự viết phần gom nhóm, không dùng Object.groupBy có sẵn.`, false, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function groupBy(list, key) {\n  // Viết mã của bạn ở đây\n}\n',
          tests: [
            {
              call: "groupBy([{ name: 'An', class: 'A' }, { name: 'Bình', class: 'B' }, { name: 'Chi', class: 'A' }], 'class')",
              expected: { A: [{ name: 'An', class: 'A' }, { name: 'Chi', class: 'A' }], B: [{ name: 'Bình', class: 'B' }] },
            },
            { call: "groupBy([{ id: 1, city: 'Huế' }, { id: 2, city: 'Huế' }], 'city')", expected: { Huế: [{ id: 1, city: 'Huế' }, { id: 2, city: 'Huế' }] } },
            { call: "groupBy([], 'class')", expected: {} },
          ],
          rubric: [
            { name: 'Kết quả đúng với mọi ca kiểm thử', points: 50 },
            { name: 'Dùng được với thuộc tính bất kỳ, không viết cứng tên', points: 20 },
            { name: 'Chỉ đi qua danh sách một lần', points: 15 },
            { name: 'Mã dễ đọc', points: 15 },
          ],
        },
      }],
      ['Bài tập: kiểm tra dữ liệu đăng ký', 25, `Biểu mẫu đăng ký gửi lên một đối tượng gồm name, email và age. Viết hàm validateSignup(form) trả về mảng tên các trường không hợp lệ, theo đúng thứ tự name, email, age. Nếu mọi trường đều hợp lệ thì trả về mảng rỗng.

Quy tắc: name không được trống sau khi bỏ khoảng trắng ở hai đầu; email có đúng một ký tự @, có ít nhất một ký tự đứng trước @, và phần sau @ có dấu chấm nhưng không bắt đầu hay kết thúc bằng dấu chấm; age là số nguyên từ 13 đến 120.

\`\`\`js
validateSignup({ name: 'An', email: 'an@example.com', age: 20 }); // []
validateSignup({ name: '  ', email: 'an@', age: 12 }); // ['name', 'email', 'age']
\`\`\`

Trường bị thiếu được coi là không hợp lệ, và hàm không được dừng vì lỗi. Hãy thử với một đối tượng rỗng.

Trong dự án thật, kiểm tra ở trình duyệt chỉ giúp người dùng sửa nhanh. Máy chủ vẫn phải kiểm tra lại, vì ai cũng có thể gửi yêu cầu mà không qua biểu mẫu của bạn.`, false, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function validateSignup(form) {\n  const errors = [];\n  // Viết mã của bạn ở đây\n  return errors;\n}\n',
          tests: [
            { call: "validateSignup({ name: 'An', email: 'an@example.com', age: 20 })", expected: [] },
            { call: "validateSignup({ name: '  ', email: 'an@', age: 12 })", expected: ['name', 'email', 'age'] },
            { call: "validateSignup({ name: 'An', email: 'a@b@c.com', age: 13 })", expected: ['email'] },
            { call: "validateSignup({ name: 'An', email: 'an@.com', age: 120 })", expected: ['email'] },
            { call: "validateSignup({ name: 'An', email: 'an@example.com', age: 20.5 })", expected: ['age'] },
            { call: 'validateSignup({})', expected: ['name', 'email', 'age'] },
          ],
          rubric: [
            { name: 'Kết quả đúng với mọi ca kiểm thử', points: 50 },
            { name: 'Không dừng vì lỗi khi thiếu trường hoặc sai kiểu dữ liệu', points: 20 },
            { name: 'Mỗi quy tắc được viết tách bạch, dễ sửa riêng', points: 30 },
          ],
        },
      }],
      ['Kiểm tra: mảng và đối tượng', 6, null, false, {
        quiz: [
          { prompt: 'Biểu thức [3, 5].reduce((sum, n) => sum + n, 0) cho kết quả nào?', options: ['8', '[3, 5, 0]', '0', 'Báo lỗi TypeError'], correctIndex: 0, explanation: 'reduce cộng dồn từng phần tử vào giá trị khởi đầu 0: 0 + 3 + 5 = 8.' },
          { prompt: 'Gọi reduce trên mảng rỗng mà không truyền giá trị khởi đầu thì sao?', options: ['Trả về undefined', 'Trả về 0', 'Báo lỗi TypeError', 'Trả về mảng rỗng'], correctIndex: 2, explanation: 'Không có phần tử nào và cũng không có giá trị khởi đầu, nên JavaScript báo lỗi TypeError.' },
          { prompt: 'Bạn cần một mảng mới chỉ gồm các đơn hàng chưa thanh toán. Dùng hàm nào là đúng ý nhất?', options: ['map', 'filter', 'reduce', 'push'], correctIndex: 1, explanation: 'filter giữ lại những phần tử thỏa điều kiện và không sửa mảng gốc.' },
          { prompt: 'Vì sao nên lập bảng tra cứu khi phải tìm theo mã nhiều lần?', options: ['Vì đối tượng tốn ít bộ nhớ hơn mảng', 'Vì mỗi lần tìm không phải đi lại cả mảng', 'Vì mảng không tìm được theo mã', 'Vì đối tượng tự sắp xếp theo mã'], correctIndex: 1, explanation: 'Bạn đi qua mảng một lần để lập bảng, sau đó mỗi lần tra cứu chỉ là một phép đọc theo khóa.' },
          { prompt: 'groups[key] ??= [] làm gì?', options: ['Luôn thay giá trị bằng mảng rỗng', 'Gán mảng rỗng chỉ khi giá trị đang là null hoặc undefined', 'Xóa khóa khỏi đối tượng', 'So sánh giá trị với mảng rỗng'], correctIndex: 1, explanation: 'Toán tử ??= chỉ gán khi vế trái là null hoặc undefined, nên dữ liệu đã có không bị mất.' },
        ],
      }],
    ]],
    ['Trình bày dự án khi xin việc', [
      ['Viết README mà nhà tuyển dụng đọc được', 7, `Người xem hồ sơ của bạn thường chỉ có vài phút cho mỗi ứng viên. Khi họ mở kho mã của bạn, README là thứ đầu tiên họ thấy, và nhiều khi là thứ duy nhất.

Một README tốt trả lời lần lượt năm câu hỏi.

Dự án làm gì và cho ai: một hoặc hai câu, không cần thuật ngữ. "Trang web giúp nhóm bạn chia tiền ăn sau mỗi buổi đi chơi" tốt hơn "Ứng dụng full-stack sử dụng công nghệ hiện đại".

Xem thử ở đâu: liên kết đến bản đang chạy, kèm tài khoản dùng thử nếu cần đăng nhập, và một hai ảnh chụp màn hình.

Chạy trên máy thế nào: các lệnh sao chép được, theo đúng thứ tự. Hãy tự làm theo trên một thư mục mới để chắc rằng không thiếu bước nào.

Bạn đã quyết định điều gì và vì sao: đây là phần cho thấy cách bạn nghĩ. Ví dụ: "Tôi lưu số tiền bằng số nguyên theo đơn vị đồng, vì cộng số thập phân gây sai số". Hai hoặc ba quyết định là đủ.

Còn hạn chế gì: nói thẳng những gì chưa làm và bạn sẽ làm tiếp theo cách nào. Người có kinh nghiệm biết dự án nào cũng có hạn chế, nên một danh sách trung thực đáng tin hơn sự im lặng.

Những thứ nên bỏ: danh sách dài các công nghệ mà không nói dùng để làm gì, lời giới thiệu có sẵn của công cụ tạo dự án, và những tính năng ghi là "sắp có" từ nhiều tháng trước.`, true],
      ['Bài tập: README cho một dự án của bạn', 40, `Chọn một dự án bạn đã làm, kể cả bài tập lớn ở trường hoặc một trang nhỏ. Viết README cho dự án đó, dài khoảng 150 đến 400 từ.

Bài viết cần có: dự án làm gì và cho ai; cách chạy trên máy; ít nhất một quyết định kỹ thuật kèm lý do; ít nhất một hạn chế và cách bạn sẽ khắc phục.

Bạn viết bằng tiếng Việt hoặc tiếng Anh đều được. Đừng đưa mật khẩu, khóa API hay thông tin riêng tư vào bài.

Nếu chưa có dự án nào, hãy viết cho một dự án bạn định làm trong tháng tới và ghi rõ phần nào chưa hoàn thành.`, false, {
        assignment: {
          kind: 'ESSAY',
          rubric: [
            { name: 'Nói rõ dự án làm gì và cho ai trong một hai câu đầu', points: 25 },
            { name: 'Hướng dẫn chạy cụ thể, làm theo được', points: 25 },
            { name: 'Có quyết định kỹ thuật kèm lý do thuyết phục', points: 30 },
            { name: 'Nêu hạn chế trung thực và hướng khắc phục', points: 20 },
          ],
        },
      }],
      ['Bài tập: kể lại một lỗi bạn đã sửa', 30, `"Hãy kể về một lỗi khó mà bạn từng gặp" là câu hỏi phỏng vấn rất phổ biến. Người hỏi muốn biết bạn tìm nguyên nhân thế nào hơn là lỗi đó khó đến đâu.

Viết 150 đến 300 từ về một lỗi có thật mà bạn đã sửa, theo bốn phần: biểu hiện (người dùng hoặc bạn thấy gì); cách tìm (bạn đã nghi ngờ điều gì, kiểm tra ra sao, loại trừ những gì); nguyên nhân gốc; cách sửa và cách tránh lặp lại.

Hãy viết cụ thể: tên hàm, thông báo lỗi, con số. "Trang chậm" chưa đủ, "trang danh sách mất 6 giây vì gửi 200 truy vấn" thì người đọc hình dung được ngay.

Sau khi đạt, bạn có thể vào mục Phỏng vấn thử và chọn chủ đề "Câu hỏi hành vi, kỹ năng mềm" để tập nói lại câu chuyện này.`, false, {
        assignment: {
          kind: 'ESSAY',
          rubric: [
            { name: 'Biểu hiện được mô tả cụ thể', points: 20 },
            { name: 'Quá trình tìm nguyên nhân có lý lẽ, có loại trừ', points: 35 },
            { name: 'Phân biệt được nguyên nhân gốc với biểu hiện', points: 25 },
            { name: 'Cách sửa và cách tránh lặp lại', points: 20 },
          ],
        },
      }],
    ]],
  ],
};
