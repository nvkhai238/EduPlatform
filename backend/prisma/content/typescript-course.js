module.exports = {
  category: 'Web Development',
  title: 'TypeScript cho người đã biết JavaScript: kiểm tra dữ liệu và chuyển đổi từng bước',
  thumbnail: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?auto=format&fit=crop&w=1200&q=80',
  level: 'INTERMEDIATE',
  price: 0,
  description: 'Bạn chuyển dần màn hình xuất báo cáo từ JavaScript sang TypeScript. Bạn sẽ đọc kiểu mà trình biên dịch suy ra, mô hình hóa trạng thái bằng union, viết hàm generic và kiểm tra dữ liệu API trước khi hiển thị. Ba bài tập JavaScript cho bạn thử các tình huống dữ liệu sai ngay trong trình duyệt.',
  sections: [
    ['Đọc kiểu từ cách mã sử dụng dữ liệu', [
      ['Vì sao màn hình báo còn 21 lượt?', 7, `Màn hình xuất báo cáo cho biết vị trí của yêu cầu trong hàng đợi. API trả về số yêu cầu đứng trước bạn. Nếu có hai yêu cầu phía trước, giao diện phải hiện vị trí thứ ba. Trong một lần đổi nguồn dữ liệu, màn hình lại hiện 21.

\`\`\`js
function position(ahead) {
  return ahead + 1;
}

position(2);   // 3
position("2"); // "21"
\`\`\`

Cả hai lời gọi đều chạy được trong JavaScript. Khi một toán hạng là chuỗi như ở lời gọi thứ hai, phép cộng ở đây nối hai chuỗi. Bạn có thể sửa từng nơi hiển thị, nhưng trước hết hãy quyết định hàm tính vị trí được phép nhận gì. Trong tệp TypeScript, hãy viết lại như sau.

\`\`\`ts
function position(ahead: number) {
  return ahead + 1;
}

const current = position(2);
// position("2"); // Bỏ dấu chú thích để xem lỗi kiểu.
\`\`\`

Bạn ghi kiểu cho tham số vì thân hàm không cho biết người gọi định truyền gì. Từ phép cộng hai số, TypeScript suy ra kiểu trả về là \`number\`, rồi suy ra \`current\` cũng là \`number\`. Thử đổi câu lệnh cuối trong hàm thành \`return "Vị trí " + (ahead + 1)\`. Bây giờ kiểu kết quả là \`string\`. Nếu nhiều nơi dựa vào kết quả số để tính tiếp, hãy ghi rõ \`function position(ahead: number): number\` để lỗi xuất hiện ngay tại dòng vừa sửa.

Khi chuyển sang JavaScript, khai báo kiểu của tham số biến mất. Nếu một tệp JavaScript chưa được kiểm tra vẫn gọi hàm với \`"2"\`, bạn vẫn nhận \`"21"\`. Ngay cả số âm cũng thỏa kiểu \`number\`. Khi nhận phản hồi, bạn cần kiểm tra cả kiểu dữ liệu lẫn quy tắc của hàng đợi. Ở phần ba, bạn sẽ viết hàm từ chối số âm, số thập phân và cả chuỗi trông giống số.`, true],
      ['Một hàm cần biết bao nhiêu về yêu cầu xuất báo cáo?', 7, `Danh sách báo cáo và trang chi tiết cùng hiển thị mã yêu cầu. Trang chi tiết còn có tên tệp và ghi chú nội bộ. Nếu hàm tạo nhãn nhận toàn bộ dữ liệu chi tiết, người viết danh sách sẽ phải bịa ra ghi chú cho đủ tham số. Hãy bắt đầu từ đúng trường hàm cần đọc.

\`\`\`ts
type Identified = { id: string };

function label(job: Identified) {
  return "#" + job.id;
}

const detail = { id: "R7", file: "may.csv", note: "Đối soát" };
const text = label(detail);
\`\`\`

TypeScript so sánh cấu trúc ở đây. Biến \`detail\` có trường \`id\` kiểu chuỗi nên dùng được ở nơi cần \`Identified\`. Bạn không phải khai báo rằng kiểu của nó kế thừa \`Identified\`. Bên trong \`label\`, bạn chỉ được dựa vào những gì tham số cam kết. Đọc \`job.file\` sẽ báo lỗi vì một người gọi khác hoàn toàn có thể chỉ gửi mã.

Thử thay biến bằng lời gọi trực tiếp \`label({ id: "R7", file: "may.csv" })\`. Lần này TypeScript báo trường thừa. Với object literal viết ngay tại nơi đã có kiểu đích, trình biên dịch kiểm tra thêm các tên thuộc tính. Cách kiểm tra này hữu ích khi bạn gõ nhầm tên một trường tùy chọn. Đừng đưa object vào biến trung gian chỉ để làm mất thông báo. Hãy xem bạn đang truyền dữ liệu có sẵn hay đang tạo nhầm cấu trúc.

Có một hệ quả dễ bỏ qua khi gửi dữ liệu đi. Dòng \`const publicJob: Identified = detail\` không xóa \`note\`. Hai biến vẫn trỏ tới cùng object. Nếu đầu nhận chỉ được thấy mã, hãy tạo object mới bằng \`const payload = { id: detail.id }\`. Kiểu của biến giới hạn những gì mã gọi được phép đọc qua biến ấy. Chính câu lệnh tạo object mới quyết định trường nào có mặt trong dữ liệu gửi đi.`, true],
      ['Giữ đúng giá trị khi TypeScript suy rộng kiểu', 8, `Hộp thoại xuất báo cáo có hai định dạng. Bạn muốn phát hiện lỗi gõ \`"cvs"\` trước khi người dùng bấm nút. Nếu tham số có kiểu \`string\`, mọi chuỗi đều hợp lệ theo chữ ký. Bạn có thể viết ra hai giá trị được chấp nhận bằng kiểu literal rồi nối chúng bằng dấu \`|\`. Kiểu hợp thành như vậy gọi là union.

\`\`\`ts
type Format = "csv" | "xlsx";
type RequestOptions = { format: Format; note?: string };

function extension(format: Format) {
  return "." + format;
}

const initial = "csv";
extension(initial);
const draft = { format: "csv" };
// extension(draft.format); // Kiểu string quá rộng.
\`\`\`

Tại sao cùng viết \`"csv"\` mà kết quả khác nhau? Bạn không thể gán lại \`initial\`, nên ở đây TypeScript giữ kiểu literal \`"csv"\`. Với \`draft\`, bạn vẫn có thể gán lại thuộc tính \`format\` dù biến được khai báo bằng \`const\`. Khi không có thêm ngữ cảnh, TypeScript suy ra thuộc tính ấy có kiểu \`string\`.

Nếu người dùng còn đổi định dạng trong hộp thoại, hãy cho biến một kiểu đích ngay lúc tạo. Với một cấu hình cố định dùng để đặt lại biểu mẫu, bạn có thể giữ nguyên các literal bằng \`as const\`.

\`\`\`ts
const editable: RequestOptions = { format: "csv" };
editable.format = "xlsx";
const defaults = { format: "csv" } as const;
extension(defaults.format);
\`\`\`

Trong ví dụ này, TypeScript sẽ từ chối việc gán lại \`defaults.format\`. \`as const\` không đóng băng object khi JavaScript chạy. Cũng đừng dùng \`as Format\` để thuyết phục trình biên dịch rằng một chuỗi đọc từ URL chắc chắn thuộc hai lựa chọn trên. Type assertion đó không so sánh chuỗi với giá trị nào cả.

Dấu hỏi ở \`note?\` cho phép bỏ hẳn ghi chú. Khi bật \`strictNullChecks\`, đọc \`editable.note\` cho ra \`string | undefined\`. Trước khi gọi phương thức của chuỗi, bạn cần quyết định trường bị thiếu có cùng nghĩa với ghi chú rỗng hay không.

Nguồn tham khảo:
The Basics https://www.typescriptlang.org/docs/handbook/2/basic-types.html
Everyday Types https://www.typescriptlang.org/docs/handbook/2/everyday-types.html
Object Types https://www.typescriptlang.org/docs/handbook/2/objects.html
Type Compatibility https://www.typescriptlang.org/docs/handbook/type-compatibility.html
Addition (+) https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Addition`, true],
    ]],
    ['Thu hẹp kiểu theo luồng xử lý', [
      ['Phân biệt số 0 với dữ liệu chưa có', 7, `Trong lúc chờ máy chủ cập nhật hàng đợi, giao diện có thể chưa biết còn bao nhiêu yêu cầu phía trước. Đội vận hành cần phân biệt hai dòng chữ. “Đang cập nhật” nghĩa là chưa có số liệu. “Đến lượt bạn” nghĩa là đã nhận được số 0. Nếu viết \`if (!ahead)\`, bạn đưa cả hai trường hợp vào cùng một nhánh.

Hãy bật \`strictNullChecks\` và đọc kiểu của tham số tại từng câu lệnh. Kiểu ban đầu liệt kê hai khả năng. Sau một nhánh có \`return\`, chỉ những giá trị không đi vào nhánh đó mới đến được câu lệnh tiếp theo.

\`\`\`ts
function queueText(ahead: number | undefined): string {
  if (ahead === undefined) return "Đang cập nhật";
  if (ahead === 0) return "Đến lượt bạn";
  return "Phía trước: " + ahead.toFixed(0);
}
\`\`\`

Đó là narrowing. Trình biên dịch lần theo điều kiện và đường đi của chương trình để thu hẹp kiểu tại nơi bạn sử dụng biến. Ngay sau dòng kiểm tra đầu tiên, \`ahead\` đã có kiểu \`number\`. Bạn có thể gọi \`toFixed\` ở đó. Việc tách riêng số 0 ở dòng sau xuất phát từ yêu cầu hiển thị.

Bây giờ giả sử nguồn dữ liệu cũ còn gửi \`null\`. Thêm \`null\` vào union và giữ nguyên thân hàm. Ở dòng cuối, TypeScript sẽ cảnh báo vì \`null\` vẫn có đường đi tới đó. Nếu cả hai giá trị thiếu đều có nghĩa là đang cập nhật, bạn có thể kiểm tra \`ahead === undefined || ahead === null\` ngay từ đầu.

Hàm trên dành cho dữ liệu đã qua kiểm tra. Thử truyền \`1.6\`: kết quả hiển thị là 2 vì \`toFixed(0)\` làm tròn. Đây là lý do bạn cần phát hiện số không nguyên trước khi định dạng. Một con số trông hợp lý trên giao diện có thể che mất lỗi dữ liệu.`, false],
      ['Gắn dữ liệu vào đúng trạng thái', 8, `Khi yêu cầu xuất báo cáo còn nằm trong hàng đợi, bạn cần biết bao nhiêu yêu cầu đang đứng trước nó. Khi hoàn tất, nó có tên tệp. Nếu thất bại, người dùng cần biết nguyên nhân. Cách viết đầu tiên thường là gom mọi trường vào cùng một kiểu rồi thêm dấu hỏi cho những trường có lúc vắng mặt.

\`\`\`ts
type LooseJob = {
  id: string;
  state: "queued" | "ready" | "failed";
  ahead?: number;
  file?: string;
  reason?: string;
};

const incomplete: LooseJob = { id: "R7", state: "ready" };
\`\`\`

Dòng cuối hợp lệ theo kiểu vừa viết. Đến lúc dựng nút tải, kể cả sau khi kiểm tra \`state === "ready"\`, bạn vẫn chưa biết \`file\` có tồn tại hay không. Nếu chữa bằng \`file!\`, bạn đã yêu cầu TypeScript bỏ qua khả năng thiếu tên tệp tại chỗ đọc. Dấu chấm than không tạo ra tên tệp cho yêu cầu R7.

Hãy viết từng trường hợp thành một kiểu thành viên. Dùng cùng một tên trường để phân biệt các thành viên, mỗi thành viên nhận một giá trị literal riêng. Cấu trúc này gọi là discriminated union.

\`\`\`ts
type Job =
  | { id: string; state: "queued"; ahead: number }
  | { id: string; state: "ready"; file: string }
  | { id: string; state: "failed"; reason: string };

function downloadName(job: Job) {
  if (job.state !== "ready") return null;
  return job.file;
}
\`\`\`

Bây giờ hãy thử đổi kiểu của \`incomplete\` thành \`Job\`. Lỗi thiếu \`file\` xuất hiện ngay nơi tạo yêu cầu. Trong \`downloadName\`, khi đi qua nhánh trả về sớm, chỉ còn thành viên có tên tệp. Ở đầu hàm, bạn vẫn có thể đọc \`job.id\` vì cả ba thành viên đều có mã.

Một điều kiểu này chưa diễn đạt là tên tệp phải có nội dung. Chuỗi rỗng vẫn có kiểu \`string\`. Khi đọc phản hồi, bạn cần kiểm tra riêng quy tắc đó trước khi tạo một \`Job\` sẵn sàng tải.`, false],
      ['Trắc nghiệm: đọc kiểu tại điểm sử dụng', 6, null, false, { quiz: [
        { prompt: 'Hàm nhận { id: string }. Biến detail có kiểu { id: string; file: string }. Vì sao truyền detail vào hàm được?', options: ['Hàm tự xóa file', 'Biến có đủ trường đúng kiểu', 'Mọi object đều có id', 'Hai kiểu có cùng số trường'], correctIndex: 1, explanation: 'Kiểu tham số chỉ yêu cầu id là chuỗi. Biến detail đáp ứng yêu cầu đó.' },
        { prompt: 'Với const draft = { format: "csv" }, TypeScript thường suy ra kiểu nào cho draft.format khi không có ngữ cảnh khác?', options: ['"csv"', '"csv" | "xlsx"', 'unknown', 'string'], correctIndex: 3, explanation: 'Thuộc tính vẫn có thể được gán lại nên literal ở đây được suy rộng thành string.' },
        { prompt: 'ahead có kiểu number | undefined. Điều kiện nào chỉ bắt trường hợp thiếu dữ liệu?', options: ['ahead === undefined', '!ahead', 'ahead === 0', 'typeof ahead === "number"'], correctIndex: 0, explanation: 'Kiểm tra trực tiếp undefined giữ số 0 ở nhánh đã có dữ liệu.' },
        { prompt: 'Trong Job, chỉ thành viên ready có file. Sau if (job.state !== "ready") return null, bạn biết gì?', options: ['file chắc chắn khác chuỗi rỗng', 'job đã được sao chép', 'job.file có kiểu string', 'job.reason có kiểu string'], correctIndex: 2, explanation: 'Các thành viên khác đã rời hàm. Kiểu string vẫn cho phép chuỗi rỗng.' },
        { prompt: 'Chuỗi đọc từ URL là "pdf". Sau biểu thức value as Format, giá trị lúc chạy là gì?', options: ['"csv"', '"pdf"', 'undefined', 'Một ngoại lệ TypeError'], correctIndex: 1, explanation: 'Type assertion biến mất khi chuyển sang JavaScript. Muốn từ chối pdf, bạn cần so sánh giá trị.' },
      ] }],
      ['Bài tập: tạo nhãn cho từng trạng thái', 15, `Viết hàm JavaScript \`jobLabel(job)\` cho cột trạng thái. Đầu vào luôn là object có \`state\` dạng chuỗi. Ba trạng thái đã biết luôn có đủ dữ liệu đúng kiểu. Chỉ trả về chuỗi, không thêm mã yêu cầu hay dấu chấm cuối câu.

Với \`queued\`, nếu \`ahead\` bằng 0, trả về \`Đến lượt bạn\`. Nếu là số nguyên dương, trả về \`Phía trước: \` rồi nối số đó. Với \`ready\`, ghép \`Tải \` với tên tệp \`file\`. Với \`failed\`, ghép \`Lỗi: \` với \`reason\`. Giữ nguyên nội dung tên tệp và lý do.

Nếu gặp trạng thái khác, trả về \`Chưa hỗ trợ: \` rồi nối nguyên giá trị \`state\`, kể cả khi object có tên tệp. Giữa tiền tố và giá trị luôn có đúng một khoảng trắng.

\`\`\`js
jobLabel({ state: "ready", file: "quy 2.csv" });
// "Tải quy 2.csv"
\`\`\``, false, { assignment: {
        kind: 'CODE',
        starterCode: 'function jobLabel(job) {\n  return "";\n}\n',
        tests: [
          { call: 'jobLabel({state:"queued",ahead:0})', expected: 'Đến lượt bạn' },
          { call: 'jobLabel({state:"queued",ahead:12})', expected: 'Phía trước: 12' },
          { call: 'jobLabel({state:"ready",file:"quy 2.csv"})', expected: 'Tải quy 2.csv' },
          { call: 'jobLabel({state:"failed",reason:"Hết hạn"})', expected: 'Lỗi: Hết hạn' },
          { call: 'jobLabel({state:"expired",file:"old.csv"})', expected: 'Chưa hỗ trợ: expired' },
          { call: 'jobLabel({state:"paused"})', expected: 'Chưa hỗ trợ: paused' },
        ],
        rubric: [
          { name: 'Phân biệt đúng hai trường hợp trong hàng đợi', points: 30 },
          { name: 'Dùng đúng dữ liệu của ready và failed, giữ nguyên nội dung', points: 30 },
          { name: 'Xử lý riêng trạng thái lạ, giữ tên trạng thái', points: 25 },
          { name: 'Các nhánh dễ đối chiếu với quy tắc hiển thị', points: 15 },
        ],
      } }],
      ['Để trình biên dịch chỉ ra nhánh còn thiếu', 7, `Khi máy chủ bổ sung trạng thái hết hạn, nhãn “Chưa hỗ trợ: expired” trong bài tập giúp giao diện cũ tiếp tục hoạt động. Nhưng sau khi bạn đã thêm \`expired\` vào kiểu \`Job\` của ứng dụng, bạn muốn biết chỗ nào vẫn chưa được cập nhật. Một nhánh mặc định trả về chuỗi cho mọi trường hợp sẽ khiến trình biên dịch chấp nhận cả phần xử lý cũ.

Hãy dùng lại \`Job\` có ba thành viên ở bài trước. Lần này hàm nhận dữ liệu nội bộ đã được kiểm tra. Bạn muốn mọi trạng thái trong kiểu đều phải có quyết định rõ ràng về nút tải.

\`\`\`ts
function unexpected(value: never): never {
  throw new Error("Thiếu xử lý trạng thái");
}

function canDownload(job: Job): boolean {
  switch (job.state) {
    case "queued":
    case "failed":
      return false;
    case "ready":
      return true;
    default:
      return unexpected(job);
  }
}
\`\`\`

Sau khi loại cả ba khả năng, không còn giá trị nào hợp lệ của \`Job\` đi tới \`default\`. TypeScript biểu diễn phần còn lại bằng \`never\`. Kiểu tham số của \`unexpected\` buộc trình biên dịch kiểm tra điều này. Kiểu trả về cũng là \`never\` vì hàm luôn ném lỗi.

Thử nối \`| { id: string; state: "expired" }\` vào cuối định nghĩa \`Job\` trước dấu chấm phẩy. Bây giờ ở nhánh mặc định vẫn còn một thành viên. Bạn sẽ thấy lỗi tại đối số \`job\`. Thêm \`case "expired":\` vào nhóm trả về \`false\` rồi kiểm tra lại. Nếu ép \`job as never\`, bạn tự bỏ mất tín hiệu vừa tạo.

Hãy quyết định nơi tiếp nhận trạng thái lạ. Ở biên API, bạn có thể giữ tên trạng thái lạ để hiển thị thông báo tương thích. Chỉ chuyển các trạng thái đã nhận diện sang hàm nội bộ. Như vậy, một thay đổi từ máy chủ và một thiếu sót trong mã ứng dụng có hai cách xử lý riêng.

Nguồn tham khảo:
Narrowing https://www.typescriptlang.org/docs/handbook/2/narrowing.html
Everyday Types https://www.typescriptlang.org/docs/handbook/2/everyday-types.html
Number.prototype.toFixed() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed`, false],
    ]],
    ['Kiểm tra dữ liệu trước khi đưa vào ứng dụng', [
      ['Nhận unknown và kiểm tra từng trường', 8, `Bạn mở phản hồi của API và thấy \`{"id":"R7","state":"queued","ahead":"2"}\`. Đây là JSON hợp lệ. Đọc được JSON mới giải quyết chuyện cú pháp. Nếu gán thẳng kết quả \`JSON.parse(text)\` vào biến kiểu \`Job\`, bạn có thể đưa chuỗi \`"2"\` vào phép tính vị trí mà không thấy lỗi kiểu. Trong khai báo chuẩn của TypeScript, \`JSON.parse\` trả về \`any\`.

Nếu đã xử lý riêng lỗi cú pháp, hãy khai báo \`const raw: unknown = JSON.parse(text)\` trong nhánh đọc dữ liệu. Cả \`any\` lẫn \`unknown\` đều nhận được giá trị bất kỳ. Điểm khác biệt xuất hiện khi bạn muốn đọc \`id\`. Với \`unknown\`, bạn phải đưa ra căn cứ để trình biên dịch cho phép thao tác đó.

\`\`\`ts
function readId(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  if (Array.isArray(value) || !("id" in value)) return null;
  const id = value.id;
  if (typeof id !== "string") return null;
  const cleaned = id.trim();
  return cleaned === "" ? null : cleaned;
}
\`\`\`

Thử lần theo đầu vào \`{"id":7}\`. Nó qua được bước kiểm tra object. Toán tử \`in\` cho biết có thuộc tính, còn giá trị của thuộc tính vẫn có kiểu \`unknown\`. Chính phép so sánh \`typeof id\` mới loại số 7. Với \`null\`, bạn phải dừng ngay ở dòng đầu vì \`typeof null\` cũng cho ra \`"object"\`.

Ví dụ này dành cho dữ liệu vừa đọc từ JSON. Nếu dùng lại với object JavaScript do mã khác tạo, hãy nhớ \`in\` còn tìm trên chuỗi prototype. Khi hợp đồng yêu cầu thuộc tính riêng, bạn cần kiểm tra quyền sở hữu thuộc tính.

\`readId\` trả về mã đã cắt khoảng trắng. Nó chưa cho phép bạn kết luận object là một \`Job\`. Hãy thử đưa vào \`{"id":" R7 "}\`. Bạn lấy được mã để ghi nhận bản ghi lỗi dù chưa có trường trạng thái nào.`, false],
      ['Bài tập: kiểm tra một bản ghi đang chờ', 18, `Viết hàm JavaScript \`isQueued(value)\` trả về boolean. Đầu vào là một giá trị đã đọc từ JSON. Trả về \`false\` với \`null\`, mảng, giá trị nguyên thủy hoặc object thiếu bất kỳ trường bắt buộc nào dưới đây.

\`state\` phải bằng chính xác chuỗi \`"queued"\`. \`id\` phải là chuỗi còn ít nhất một ký tự sau khi gọi \`trim()\`. Khoảng trắng ở hai đầu mã được chấp nhận. \`ahead\` phải là số nguyên an toàn theo \`Number.isSafeInteger\` và lớn hơn hoặc bằng 0. Không chuyển chuỗi thành số. Bỏ qua trường thừa.

\`\`\`js
isQueued({ state: "queued", id: " R7 ", ahead: 0 }); // true
isQueued({ state: "queued", id: "R7", ahead: "0" }); // false
\`\`\`

Chỉ kiểm tra bản ghi, không sửa dữ liệu. Viết bằng JavaScript thuần trong khung bài tập, không thêm khai báo kiểu.`, false, { assignment: {
        kind: 'CODE',
        starterCode: 'function isQueued(value) {\n  return false;\n}\n',
        tests: [
          { call: 'isQueued({state:"queued",id:" R7 ",ahead:0,source:"api"})', expected: true },
          { call: 'isQueued({state:"queued",id:"R8",ahead:3})', expected: true },
          { call: '[null, [], 3, "queued", {}].map(isQueued)', expected: [false, false, false, false, false] },
          { call: 'isQueued({state:"ready",id:"R7",ahead:1})', expected: false },
          { call: '["   ",7,null].map(id => isQueued({id,state:"queued",ahead:1}))', expected: [false, false, false] },
          { call: '["2",-1,1.5,9007199254740992].map(ahead => isQueued({id:"R7",state:"queued",ahead}))', expected: [false, false, false, false] },
          { call: '[{state:"queued",id:"R7"},{id:"R7",ahead:2},{state:"queued",ahead:1}].map(isQueued)', expected: [false, false, false] },
          { call: '(() => { const x = {id:" R7 ",state:"queued",ahead:1}; isQueued(x); return x; })()', expected: { id: ' R7 ', state: 'queued', ahead: 1 } },
        ],
        rubric: [
          { name: 'Loại đầu vào sai cấu trúc và thiếu trường mà không ném lỗi', points: 25 },
          { name: 'Kiểm tra đúng trạng thái và mã', points: 25 },
          { name: 'Kiểm tra số nguyên an toàn, dấu và kiểu của ahead', points: 35 },
          { name: 'Trả về boolean, giữ nguyên dữ liệu và bỏ qua trường thừa', points: 15 },
        ],
      } }],
      ['Khi nào nên dùng type predicate?', 8, `Bạn vừa đọc một mảng từ JSON, lưu vào biến kiểu \`unknown[]\` và muốn lọc ra những dòng có mã dạng chuỗi để tra cứu. Hàm trả về boolean cho JavaScript biết có giữ dòng đó hay không. Để nói rõ với TypeScript kết quả kiểm tra liên quan thế nào đến kiểu của đối số, bạn có thể viết một type predicate.

\`\`\`ts
type WithId = { id: string };

function hasStringId(value: unknown): value is WithId {
  return typeof value === "object"
    && value !== null
    && "id" in value
    && typeof value.id === "string";
}

function collectIds(rows: unknown[]) {
  return rows.filter(hasStringId).map(row => row.id);
}
\`\`\`

Sau \`filter\`, kiểu phần tử là \`WithId\` nên bạn đọc được \`row.id\`. Nếu bỏ dòng kiểm tra cuối, object \`{ id: 7 }\` cũng qua lọc. TypeScript tin chữ ký \`value is WithId\` do bạn tự viết, dù kết quả thực tế có thể là một mảng chứa số. Hãy kiểm thử hàm này với cả dữ liệu hợp lệ và dữ liệu gần đúng.

Lời hứa của predicate còn ảnh hưởng đến nhánh sai. Giả sử bạn viết \`isNonEmpty(x: string | number): x is string\` và trả về \`typeof x === "string" && x.length > 0\`. Ở nhánh \`else\`, TypeScript loại \`string\` và cho phép gọi \`x.toFixed(0)\`. Nhưng chuỗi rỗng cũng đi vào nhánh ấy và làm mã lỗi lúc chạy.

Quay lại bài tập vừa rồi. \`isQueued\` loại cả số âm, dù kiểu \`ahead: number\` vẫn chứa số âm. Vì thế đừng vội gắn chữ ký \`value is { id: string; state: "queued"; ahead: number }\` cho hàm này khi dùng trên một union đã biết. Bạn có thể giữ kết quả boolean cho quy tắc nghiệp vụ, hoặc viết parser trả về một bản ghi mới khi mọi điều kiện đều đạt.`, false],
      ['Bài tập: đọc phản hồi khi đã có tệp tải về', 22, `Viết hàm JavaScript \`parseReady(text)\` nhận một chuỗi. Khi không đọc được bằng \`JSON.parse\`, trả về \`{ ok: false, error: "json" }\`. Với JSON hợp lệ, kiểm tra theo thứ tự dưới đây và dừng ở lỗi đầu tiên. Mỗi lỗi có cùng dạng \`{ ok: false, error: mã }\`.

Dùng mã \`"shape"\` nếu giá trị không phải object, là \`null\`, là mảng hoặc thiếu trường \`state\`. Nếu có trường này, giá trị phải khớp chính xác với chuỗi \`"ready"\`, nếu sai cũng trả về mã \`"shape"\`. Tiếp theo kiểm tra \`id\` rồi \`file\`. Mỗi trường phải là chuỗi khác rỗng sau \`trim()\`. Nếu thiếu hoặc sai, dùng chính tên trường làm mã lỗi.

Khi thành công, trả về \`{ ok: true, value: { id, state: "ready", file } }\`. Cắt khoảng trắng hai đầu của mã và tên tệp, giữ nguyên khoảng trắng bên trong, bỏ mọi trường thừa. Không yêu cầu phần mở rộng của tên tệp.

\`\`\`js
parseReady('{"state":"ready","id":" R7 ","file":" quy 2.csv "}');
// { ok: true, value: { id: "R7", state: "ready", file: "quy 2.csv" } }
\`\`\``, false, { assignment: {
        kind: 'CODE',
        starterCode: 'function parseReady(text) {\n  return { ok: false, error: "json" };\n}\n',
        tests: [
          { call: 'parseReady("{")', expected: { ok: false, error: 'json' } },
          { call: '["null","[]","7","{}"].map(parseReady)', expected: Array.from({ length: 4 }, () => ({ ok: false, error: 'shape' })) },
          { call: 'parseReady(JSON.stringify({state:"READY",id:""}))', expected: { ok: false, error: 'shape' } },
          { call: 'parseReady(JSON.stringify({state:"ready",id:"  ",file:3}))', expected: { ok: false, error: 'id' } },
          { call: '[{state:"ready"},{state:"ready",id:5}].map(x => parseReady(JSON.stringify(x)))', expected: [{ ok: false, error: 'id' }, { ok: false, error: 'id' }] },
          { call: 'parseReady(JSON.stringify({state:"ready",id:"R7"}))', expected: { ok: false, error: 'file' } },
          { call: '[false," "].map(file => parseReady(JSON.stringify({state:"ready",id:"R7",file})))', expected: [{ ok: false, error: 'file' }, { ok: false, error: 'file' }] },
          { call: 'parseReady(JSON.stringify({id:" R9 ",state:"ready",file:" tong  hop ",note:"private"}))', expected: { ok: true, value: { id: 'R9', state: 'ready', file: 'tong  hop' } } },
        ],
        rubric: [
          { name: 'Phân biệt lỗi cú pháp JSON với lỗi cấu trúc', points: 25 },
          { name: 'Báo đúng trường sai đầu tiên theo thứ tự quy định', points: 30 },
          { name: 'Chuẩn hóa chuỗi và chỉ trả về các trường được phép', points: 30 },
          { name: 'Giới hạn phạm vi bắt lỗi vào thao tác đọc JSON', points: 15 },
        ],
      } }],
      ['Dùng generic để giữ kiểu của kết quả', 9, `Parser ở bài trước trả về một trong hai kết quả. Giao diện cần cùng cách báo lỗi cho cả bản ghi đang chờ lẫn bản ghi đã sẵn sàng. Nếu viết \`value: unknown\` trong nhánh thành công, người dùng parser phải kiểm tra lại dữ liệu. Nếu viết \`value: Job\`, người gọi parser chuyên đọc trạng thái sẵn sàng lại phải kiểm tra \`state\` trước khi lấy tên tệp.

Bạn có thể dùng một tham số kiểu cho phần thay đổi giữa các parser. Trong ví dụ này, \`T\` là kiểu dữ liệu khi thành công. Nhánh lỗi không cần mang theo giá trị kiểu \`T\`.

\`\`\`ts
type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

type Ready = { id: string; state: "ready"; file: string };

function getOr<T>(result: Result<T>, fallback: T): T {
  return result.ok ? result.value : fallback;
}

function fileText(result: Result<Ready>) {
  if (!result.ok) return "Lỗi: " + result.error;
  return result.value.file;
}
\`\`\`

Đọc \`Result<Ready>\` bằng cách thay \`T\` bằng \`Ready\`. Với \`getOr\`, cùng một tham số kiểu liên kết dữ liệu trong kết quả, giá trị dự phòng và kiểu trả về. Chẳng hạn \`getOr<number>({ ok: false, error: "ahead" }, 0)\` trả về số 0. Nhưng dùng nó để hiển thị hàng đợi sẽ biến lỗi thành “Đến lượt bạn”. Với trường hợp này, hãy giữ nhánh lỗi riêng như trong \`fileText\`.

Nếu một hàm generic cần đọc mã, hãy nói rõ yêu cầu tối thiểu bằng ràng buộc \`T extends { id: string }\`. Ví dụ sau giữ được cả kiểu của phần tử tìm thấy.

\`\`\`ts
function byId<T extends { id: string }>(rows: T[], id: string): T | undefined {
  return rows.find(row => row.id === id);
}
\`\`\`

Truyền một mảng \`Ready[]\` vào đây, bạn nhận \`Ready | undefined\`. Sau khi loại trường hợp không tìm thấy, bạn vẫn đọc được \`file\`. Nếu chỉ cần in mã và trả về chuỗi, kiểu tham số \`{ id: string }\` như ở đầu khóa đã đủ.

Nguồn tham khảo:
Narrowing https://www.typescriptlang.org/docs/handbook/2/narrowing.html
More on Functions https://www.typescriptlang.org/docs/handbook/2/functions.html
TypeScript 4.9 https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html
TypeScript 5.5 https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-5.html
JSON.parse() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse
Number.isSafeInteger() https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger`, false],
    ]],
    ['Chuyển từng phần của dự án JavaScript', [
      ['Chọn phạm vi kiểm tra trong tsconfig', 9, `Giả sử dự án đã có trình biên dịch \`tsc\` trên đường dẫn chạy lệnh và có công cụ build riêng hỗ trợ cả JavaScript lẫn TypeScript. Bạn muốn thử kiểm tra thư mục \`src/reports\` mà vẫn giữ cách tạo bản phát hành hiện tại. Tạo tệp \`tsconfig.reports.json\` ở thư mục gốc dự án. Ví dụ này giả định các hàm xử lý báo cáo độc lập với framework.

\`\`\`json
{
  "compilerOptions": {
    "allowJs": true,
    "checkJs": false,
    "noEmit": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  },
  "include": ["src/reports/**/*"]
}
\`\`\`

Từ thư mục gốc, chạy lệnh sau. Tham số \`--project\` chỉ rõ tệp cấu hình cần dùng. \`noEmit\` để công cụ build hiện tại tiếp tục chịu trách nhiệm tạo JavaScript.

\`\`\`sh
tsc --project tsconfig.reports.json
\`\`\`

\`allowJs\` cho phép đưa tệp JavaScript vào dự án. Với \`checkJs: false\`, bạn có thể chọn từng tệp JavaScript để báo lỗi bằng \`// @ts-check\`. Mẫu \`include\` chọn các tệp đầu vào theo đường dẫn tương đối với tệp cấu hình. Nếu chúng import mã ở thư mục khác, các tệp phụ thuộc vẫn có thể tham gia chương trình. Hãy xem quan hệ import trước khi kết luận rằng lỗi ở ngoài thư mục là do cấu hình sai.

\`strict\` bật một nhóm kiểm tra, trong đó có \`noImplicitAny\` và \`strictNullChecks\`. Cờ đầu giúp bắt tham số mà TypeScript phải ngầm coi là \`any\`. Nó không ngăn bạn tự viết \`any\`. Cờ sau buộc bạn tính tới khả năng thiếu kết quả, chẳng hạn khi \`byId\` không tìm thấy yêu cầu.

Hai tùy chọn cuối cần được cân nhắc riêng. Với \`noUncheckedIndexedAccess\`, đọc \`rows[0]\` trên mảng \`Job[]\` cho kiểu \`Job | undefined\`. Với \`exactOptionalPropertyTypes\`, nếu khai báo \`note?: string\`, bạn có thể bỏ trường đó nhưng không thể gán \`note: undefined\`. Nếu giao thức cập nhật phân biệt “giữ nguyên” và “xóa”, hãy thống nhất giá trị dùng để xóa trước khi sửa kiểu.`, false],
      ['Kiểm tra tệp JavaScript đầu tiên bằng JSDoc', 8, `Trong thư mục báo cáo, hãy chọn hàm tính vị trí ở đầu khóa. Nó có đầu vào nhỏ và kết quả dễ quan sát. Trước khi đổi đuôi tệp, hãy ghi lại hành vi mong muốn: không có người đứng trước thì vị trí là 1, có hai người thì vị trí là 3. Với chuỗi \`"2"\` từ API, bạn muốn parser từ chối trước khi gọi hàm.

Giữ tệp \`position.js\` và thêm chú thích để TypeScript hiểu hợp đồng. Dòng đầu bật kiểm tra cho tệp này ngay cả khi cấu hình chung còn để \`checkJs: false\`.

\`\`\`js
// @ts-check

/**
 * @param {number} ahead
 * @returns {number}
 */
export function position(ahead) {
  return ahead + 1;
}

// position("2");
\`\`\`

Bỏ dấu chú thích ở lời gọi cuối, chạy lại \`tsc --project tsconfig.reports.json\` và đọc lỗi tại đối số. Sau khi xác nhận trình kiểm tra đã nhìn thấy tệp, bỏ lời gọi thử. Tìm các nơi gọi thật. Nếu một nơi gọi vẫn là JavaScript chưa bật kiểm tra, hãy bật \`// @ts-check\` ở đó để xem dữ liệu đi vào từ đâu.

Có một trường hợp bạn sẽ không thấy lỗi dù cả hai tệp đã được kiểm tra. Nếu người gọi lấy \`ahead\` thẳng từ kết quả \`JSON.parse\` có kiểu \`any\`, tham số kiểu số vẫn chấp nhận nó. Hãy chuyển phần đọc phản hồi vào một hàm nhận \`unknown\` và kiểm tra dữ liệu như phần trước. Chạy lại ca thử với chuỗi \`"2"\` để chắc chắn hàm tính vị trí không được gọi.

Khi đổi sang \`position.ts\`, chuyển kiểu từ JSDoc vào chữ ký \`export function position(ahead: number): number\` và giữ nguyên thân hàm. Chạy cả kiểm tra kiểu lẫn bản build hiện tại. Lệnh có \`noEmit\` không cho bạn biết công cụ đóng gói có tìm được tệp vừa đổi tên hay không.`, false],
      ['Trắc nghiệm: tìm lỗ hổng trong quá trình chuyển đổi', 6, null, false, { quiz: [
        { prompt: 'JSON.parse đọc được chuỗi JSON nhưng trường ahead là "2". Bước nào phát hiện sai hợp đồng?', options: ['Đặt kiểu trả về là Job', 'Dùng as Job', 'Kiểm tra giá trị ở parser', 'Bật noEmit'], correctIndex: 2, explanation: 'Cú pháp JSON cho phép chuỗi. Parser cần kiểm tra kiểu và miền giá trị của ahead lúc chạy.' },
        { prompt: 'Trong Result<T>, T biểu diễn gì khi viết Result<Ready>?', options: ['Kiểu dữ liệu thành công', 'Tên của trường lỗi', 'Kiểu của cả hai nhánh', 'Quy tắc kiểm tra JSON'], correctIndex: 0, explanation: 'T được thay bằng Ready ở trường value. Nhánh lỗi giữ nguyên cấu trúc.' },
        { prompt: 'Một predicate khai báo x is string nhưng trả về false với chuỗi rỗng. Rủi ro nào có thật khi x ban đầu là string | number?', options: ['Mọi số bị đổi thành chuỗi', 'TypeScript bỏ qua nhánh đúng', 'Chuỗi rỗng bị đổi thành 0', 'Nhánh sai có thể gọi toFixed trên chuỗi'], correctIndex: 3, explanation: 'Trình biên dịch tin nhánh sai chỉ còn number, dù chuỗi rỗng vẫn có thể lọt vào.' },
        { prompt: 'Dự án có allowJs: true và checkJs: false. Bạn muốn kiểm tra một tệp JS trước. Dùng gì ở đầu tệp?', options: ['// @ts-ignore', '// @ts-check', '// @ts-nocheck', 'Chỉ ghi @returns cho một hàm'], correctIndex: 1, explanation: 'Chỉ thị @ts-check bật báo lỗi kiểu trong tệp JavaScript được chọn.' },
        { prompt: 'Với strict và noUncheckedIndexedAccess, rows là Job[]. Khi chưa kiểm tra gì thêm, rows[0] có kiểu nào?', options: ['Job', 'Job | null', 'Job | undefined', 'never'], correctIndex: 2, explanation: 'Mảng có thể rỗng. Truy cập theo chỉ số có thể không tìm được phần tử.' },
      ] }],
      ['Bài viết: đề xuất chuyển mô-đun báo cáo sang TypeScript', 30, `Bạn phụ trách review thay đổi cho màn hình xuất báo cáo. Tệp \`client.js\` đọc JSON, \`position.js\` tính vị trí, \`table.js\` dựng nhãn. Cả ba đang chạy trong bản phát hành hiện tại. Một phản hồi có \`ahead: "2"\` từng khiến bảng hiện 21. Máy chủ sắp bổ sung \`expired\`. Công cụ build đã đọc được tệp TypeScript và nhóm cần tiếp tục phát hành sau mỗi lần gộp mã.

Viết đề xuất từ 250 đến 400 từ để người review có thể quyết định có nên gộp từng pull request. Chia công việc thành hai hoặc ba pull request. Với mỗi lần, nêu tệp thay đổi, lý do chọn thứ tự đó, cách kiểm tra và điều kiện phải hoàn tác. Chỉ rõ cách đưa ứng dụng về hành vi đã kiểm chứng nếu build lỗi.

Nêu cấu hình kiểm tra ban đầu và thời điểm mở rộng sang các tệp JavaScript khác. Mô tả đường đi của \`ahead: "2"\` từ JSON tới giao diện và kết quả người dùng phải thấy. Phân biệt cách xử lý \`expired\` khi ứng dụng chưa biết trạng thái đó với cách phát hiện nhánh bị thiếu sau khi đã cập nhật union. Đưa ra ít nhất một ca kiểm tra lúc chạy và một lỗi kiểu bạn chủ động tạo để kiểm chứng cấu hình.`, false, { assignment: {
        kind: 'ESSAY',
        rubric: [
          { name: 'Chia thay đổi theo tệp, giải thích thứ tự và giữ được khả năng phát hành', points: 25 },
          { name: 'Chọn cấu hình phù hợp và nêu điều kiện mở rộng kiểm tra', points: 20 },
          { name: 'Theo dõi dữ liệu sai và xử lý expired trước lẫn sau khi đổi union', points: 25 },
          { name: 'Nêu phép thử lúc chạy và lỗi kiểu với kết quả mong đợi', points: 15 },
          { name: 'Có tiêu chí dừng và cách hoàn tác cụ thể cho từng lần gộp', points: 15 },
        ],
      } }],
      ['Đọc kết quả kiểm tra trước khi gộp mã', 7, `Giả sử bạn vừa nhận một pull request đổi hàm xử lý báo cáo sang TypeScript. Lệnh kiểm tra kiểu chạy thành công, bản build cũng xong, nhưng bảng lại hiện “Đến lượt bạn” khi máy chủ trả về lỗi. Hãy mở đoạn mã nối parser với giao diện. Một giá trị dự phòng hợp lệ về kiểu vẫn có thể làm sai nghĩa của phản hồi.

Dùng lại \`Result<T>\` và \`queueText\` ở các phần trước. Theo hợp đồng của màn hình này, khi chưa có phản hồi thì hiển thị trạng thái cập nhật. Khi đã nhận phản hồi sai thì báo lỗi. Chỉ hiển thị số lượt phía trước khi kiểm tra thành công.

\`\`\`ts
function renderQueue(result: Result<number> | undefined): string {
  if (result === undefined) return queueText(undefined);
  if (!result.ok) return "Không đọc được hàng đợi";
  return queueText(result.value);
}
\`\`\`

Giả sử API cập nhật số lượt có phản hồi riêng chỉ gồm trường \`ahead\`. Đây là nơi bạn chuyển từ \`unknown\` sang \`Result<number>\`. Giữ phạm vi của \`try\` thật hẹp để lỗi trong mã xử lý không bị báo nhầm thành lỗi cú pháp JSON.

\`\`\`ts
function parseAhead(text: string): Result<number> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "json" };
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw) || !("ahead" in raw)) {
    return { ok: false, error: "shape" };
  }
  const ahead = raw.ahead;
  if (typeof ahead !== "number" || !Number.isSafeInteger(ahead) || ahead < 0) {
    return { ok: false, error: "ahead" };
  }
  return { ok: true, value: ahead };
}
\`\`\`

Khi review, hãy gọi \`renderQueue\` ba lần với các đối số lần lượt là \`undefined\`, \`{ ok: false, error: "ahead" }\` và \`{ ok: true, value: 0 }\`. Nếu hai đầu vào cuối cho cùng một dòng chữ, hãy tìm nơi mã đã thay lỗi bằng số 0. Tiếp đó, chạy một ca từ chuỗi JSON gốc qua parser đến nhãn. Thử trực tiếp \`renderQueue\` sẽ không phát hiện việc parser tự chuyển \`"2"\` thành số.

Để kiểm tra phạm vi của cấu hình, tạm truyền \`{ ok: true, value: "2" }\` vào \`renderQueue\` trong tệp đang chuyển. Nếu lệnh kiểm tra vẫn thành công, hãy xem lại tệp cấu hình đã chọn, mẫu \`include\` và trạng thái kiểm tra của tệp gọi. Xóa thay đổi thử trước khi gộp mã.

Khi các tệp JavaScript còn lại trong phạm vi báo cáo đã được rà soát, bật \`checkJs: true\` rồi chạy lại cùng lệnh trong CI. Giữ riêng bước build và các ca thử phản hồi lỗi. Khi nâng cấp TypeScript, hãy đọc các lỗi mới trước khi thay đổi cấu hình vì nhóm kiểm tra do \`strict\` bật có thể mở rộng.

Nguồn tham khảo:
Migrating from JavaScript https://www.typescriptlang.org/docs/handbook/migrating-from-javascript.html
JSDoc Reference https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html
tsc CLI Options https://www.typescriptlang.org/docs/handbook/compiler-options.html
TSConfig: checkJs https://www.typescriptlang.org/tsconfig/checkJs.html
TSConfig: strict https://www.typescriptlang.org/tsconfig/strict.html
TSConfig: noUncheckedIndexedAccess https://www.typescriptlang.org/tsconfig/noUncheckedIndexedAccess.html
TSConfig: exactOptionalPropertyTypes https://www.typescriptlang.org/tsconfig/exactOptionalPropertyTypes.html`, false],
    ]],
  ],
};
