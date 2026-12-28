module.exports = {
  category: 'Web Development',
  title: 'Docker cho lập trình viên web: triển khai API Node.js và PostgreSQL',
  thumbnail: 'https://images.unsplash.com/photo-1770068511943-aad3cc27860d?auto=format&fit=crop&w=1200&q=80',
  level: 'BEGINNER',
  price: 0,
  description:
    'Bạn đóng gói API tra cứu sách, đoán bước build nào phải chạy lại và nối API với PostgreSQL qua Docker Compose. Sau đó bạn lần theo một lỗi truy cập dữ liệu, triển khai bản mới lên một máy chủ và viết phương án quay lui.',
  sections: [
    ['Chạy thử API trong container', [
      ['Một image, hai hệ thống tệp', 8, `Bạn cần chạy API tra cứu sách trên máy của một đồng nghiệp. Trước khi mang cả dự án sang, hãy thử một việc nhỏ hơn. Nếu một tiến trình Node ghi tệp vào thư mục tạm, lần chạy sau có đọc lại được không?

Các lệnh trong khóa học dùng shell kiểu Bash, Docker Engine từ 28.0.0 với Linux containers, Docker Compose hiện hành và mạng bridge mặc định của Engine khi dùng \`docker run\`. Máy thực hành cũng cần Node.js 24 và npm để tạo lockfile ở phần sau. Bạn chạy lệnh trong terminal của mình. Khung bài tập trên trang chỉ chạy JavaScript.

\`\`\`bash
docker run --name book-note node:24-bookworm-slim node -e "require('node:fs').writeFileSync('/tmp/note', 'books')"
docker run --rm node:24-bookworm-slim node -e "console.log(require('node:fs').existsSync('/tmp/note'))"
\`\`\`

Lần đầu, Docker tải image nếu máy chưa có bản phù hợp. Trong tên \`node:24-bookworm-slim\`, phần sau dấu hai chấm là tag. Cả hai lệnh đều chọn cùng một image trên máy. Phần \`node -e\` phía sau tên image yêu cầu Node chạy đoạn JavaScript bạn truyền vào. Khi đoạn mã kết thúc, container dừng.

Lệnh thứ hai in \`false\`. Image cung cấp các lớp hệ thống tệp chỉ đọc, gọi là layer. Mỗi lần \`docker run\` tạo container, Docker đặt lên trên các layer ấy một lớp ghi riêng. Tệp vừa tạo thuộc lớp ghi của \`book-note\`. Container thứ hai có lớp ghi riêng nên không thấy tệp đó.

Cờ \`--rm\` dọn container thứ hai khi tiến trình thoát. Container đầu vẫn còn, dù đã dừng. Bạn có thể xem các thay đổi của nó rồi dọn riêng nó bằng hai lệnh sau.

\`\`\`bash
docker diff book-note
docker rm book-note
\`\`\`

Tìm dòng \`A /tmp/note\`. Chữ A đánh dấu tệp mới. Sau lệnh xóa, bạn vẫn dùng được image Node. Khi chuyển sang PostgreSQL, bạn sẽ cần chọn chỗ ghi khác để việc thay container không cuốn theo cả danh mục sách.`, true],
      ['Từ cổng trên máy đến tiến trình Node', 9, `Bạn muốn mở \`http://127.0.0.1:8080/books\` trong trình duyệt. API nghe ở cổng 3000 trong container. Hãy giữ nguyên cổng của ứng dụng, kể cả khi máy bạn đang chạy một dự án khác trên cổng 3000.

Trong một thư mục mới tên \`books\`, lưu nội dung sau vào \`server.cjs\`. Trước khi có cơ sở dữ liệu, ta dùng một danh sách rỗng để kiểm tra đường đi của yêu cầu HTTP.

\`\`\`js
const http = require('node:http');

http.createServer((req, res) => {
  if (req.url !== '/books') {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader('Content-Type', 'application/json');
  res.end('[]');
}).listen(3000, '0.0.0.0');
\`\`\`

Tạo tệp \`Dockerfile\` cùng thư mục. \`FROM\` chọn image nền. \`WORKDIR\` đặt thư mục làm việc cho các bước phía sau. \`COPY\` đưa tệp từ máy vào thư mục đó. \`CMD\` ghi lại lệnh mặc định khi chạy container.

\`\`\`dockerfile
FROM node:24-bookworm-slim
WORKDIR /app
COPY server.cjs ./
EXPOSE 3000
CMD ["node", "server.cjs"]
\`\`\`

Mở terminal tại thư mục \`books\` và chạy lần lượt hai lệnh.

\`\`\`bash
docker build -t books:local .
docker run --rm --init -p 127.0.0.1:8080:3000 books:local
\`\`\`

Dấu chấm chọn thư mục hiện tại làm nguồn tệp cho build. \`-t\` gắn tên và tag để lệnh sau tìm được image. Hãy để terminal chạy và mở địa chỉ ở đầu bài. Nếu thấy \`[]\`, bạn đã đi qua cổng 8080 trên máy, đến cổng 3000 của container và vào đúng hàm xử lý.

\`EXPOSE\` mô tả cổng ứng dụng dự kiến dùng. Thao tác công bố cổng nằm ở \`-p\`. Bỏ địa chỉ \`127.0.0.1\` khỏi ánh xạ có thể khiến máy khác cũng truy cập được qua các giao diện mạng của máy bạn. Ngược lại, đổi địa chỉ trong \`listen\` thành \`127.0.0.1\` sẽ khiến Node chỉ nghe trên loopback bên trong container, ngoài tầm của kết nối chuyển tới địa chỉ mạng của container.

Nếu cổng 8080 đã bận, đổi số ở giữa thành 8081 rồi sửa URL tương ứng. Cờ \`--init\` đặt một tiến trình nhỏ trước Node để chuyển tiếp tín hiệu và thu dọn tiến trình con đã thoát. Dừng lần chạy bằng Ctrl+C trước khi dùng lại cổng.`, true],
      ['Bài tập: đọc ánh xạ cổng cho máy phát triển', 18, `Bạn viết phần kiểm tra cấu hình trước khi chạy API trên máy cá nhân. Nhóm chỉ chấp nhận công bố cổng trên loopback IPv4. Đây là quy ước của dự án, hẹp hơn cú pháp Docker.

Viết \`localPorts(text)\` nhận một chuỗi. Chấp nhận đúng ba phần ngăn bằng dấu hai chấm, theo dạng \`127.0.0.1:HOST:CONTAINER\`. Mỗi cổng gồm các chữ số ASCII, từ 1 đến 65535, không có số 0 thừa ở đầu. Không bỏ khoảng trắng, không nhận hậu tố giao thức.

Trả về mảng hai số theo thứ tự cổng máy, cổng container. Mọi chuỗi khác trả về \`null\`. Ví dụ \`localPorts('127.0.0.1:8081:3000')\` trả về \`[8081, 3000]\`, còn \`localPorts('8081:3000')\` trả về \`null\`.

Nguồn tham khảo: How image layers and the build cache work https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/
Running containers https://docs.docker.com/engine/containers/run/
Port publishing and mapping https://docs.docker.com/engine/network/port-publishing/
Dockerfile reference https://docs.docker.com/reference/dockerfile/
docker container diff https://docs.docker.com/reference/cli/docker/container/diff/
HTTP https://nodejs.org/docs/latest-v24.x/api/http.html`, true, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function localPorts(text) {\n  return null;\n}\n',
          tests: [
            { call: "localPorts('127.0.0.1:8080:3000')", expected: [8080, 3000] },
            { call: "localPorts('127.0.0.1:1:65535')", expected: [1, 65535] },
            { call: "localPorts('0.0.0.0:8080:3000')", expected: null },
            { call: "localPorts('8080:3000')", expected: null },
            { call: "localPorts('127.0.0.1:0:80')", expected: null },
            { call: "localPorts('127.0.0.1:80:65536')", expected: null },
            { call: "localPorts('127.0.0.1:080:80')", expected: null },
            { call: "localPorts('127.0.0.1:80:3000/tcp')", expected: null },
          ],
          rubric: [
            { name: 'Nhận đúng địa chỉ và cấu trúc ba phần', points: 30 },
            { name: 'Kiểm tra cú pháp và giới hạn của cả hai cổng', points: 40 },
            { name: 'Trả đúng kiểu dữ liệu và thứ tự', points: 20 },
            { name: 'Dùng chung quy tắc kiểm tra cho hai cổng', points: 10 },
          ],
        },
      }],
    ]],
    ['Đóng gói ứng dụng Node.js', [
      ['Sửa một dòng JavaScript có cần cài lại thư viện?', 10, `API sắp dùng thư viện \`pg\` để đọc sách từ PostgreSQL. Trong thư mục \`books\`, tạo \`package.json\` với nội dung dưới đây rồi chạy \`npm install pg\` trên máy. Giữ cả \`package.json\` đã cập nhật lẫn \`package-lock.json\` vừa tạo cùng mã nguồn.

\`\`\`json
{
  "name": "books-api",
  "private": true
}
\`\`\`

Nếu chép toàn bộ thư mục vào image rồi mới chạy \`npm ci\`, mỗi lần bạn sửa câu trả lời HTTP, bước chép tệp sẽ thay đổi. Trong chuỗi bước đó, Docker phải chạy lại cả bước cài thư viện phía sau. Hãy thay Dockerfile cũ bằng bản sau.

\`\`\`dockerfile
FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.cjs ./
USER node
EXPOSE 3000
CMD ["node", "server.cjs"]
\`\`\`

\`RUN\` thực thi khi build. \`npm ci\` đọc cây phụ thuộc đã chốt trong lockfile và báo lỗi nếu các khai báo phụ thuộc không khớp. Khi gặp lỗi này, kiểm tra thay đổi dự kiến trên máy phát triển, cập nhật lockfile bằng npm rồi thử build lại. Nếu xóa lockfile, bạn mất đầu vào mà \`npm ci\` cần. \`--omit=dev\` bỏ qua việc cài các gói chỉ dùng cho phát triển lên đĩa.

Tạo thêm \`.dockerignore\` ở gốc thư mục để loại những tệp sau khỏi build context, tức tập tệp mà builder có thể lấy từ dự án.

\`\`\`text
node_modules
.git
.env
secrets
\`\`\`

Nhờ vậy nếu sau này ai đó mở rộng phạm vi \`COPY\`, thư mục thư viện trên máy và thư mục mật khẩu vẫn ở ngoài context. Thư viện cài trên máy khác hệ điều hành có thể chứa mã nhị phân mà Linux trong container không chạy được.

Chạy \`docker build -t books:local .\`, sửa nội dung trả về từ \`'[]'\` thành \`'[ ]'\` rồi build lại trên cùng builder. Nếu image nền và hai tệp đầu vào vẫn như cũ, cache còn hiệu lực, bạn sẽ thấy bước cài thư viện được dùng lại. Thử lưu lại tệp mà chỉ thay đổi thời gian sửa đổi. Docker bỏ qua riêng thông tin thời gian này khi xét cache của \`COPY\`.`, false],
      ['Chọn những gì được đi vào image cuối', 9, `Khi tải image \`books:local\` về, bạn cần mã API và thư viện \`pg\`. Bạn có cần cả những tệp npm đã tải về để cài thư viện đó không?

Trong Dockerfile một giai đoạn, \`RUN npm ci\` có thể để lại cả dữ liệu cache tải gói ở ngoài \`node_modules\`. Thêm một lệnh \`RUN\` ở cuối để xóa tệp sẽ làm tệp biến mất khỏi góc nhìn của tiến trình, nhưng dữ liệu có thể vẫn nằm trong layer cũ. Thay vào đó, bạn có thể chọn chính xác thư mục cần chuyển sang giai đoạn chạy.

\`\`\`dockerfile
FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY server.cjs ./
USER node
EXPOSE 3000
CMD ["node", "server.cjs"]
\`\`\`

Thay Dockerfile bằng nội dung này và chạy lại \`docker build -t books:local .\`. Mỗi \`FROM\` ở đây bắt đầu một stage từ cùng image Node. Đường dẫn nguồn của \`COPY --from=deps\` tính từ gốc hệ thống tệp của stage \`deps\`. Nếu bạn chép nhầm từ \`/node_modules\`, hãy đối chiếu với \`WORKDIR\` của nơi chạy npm.

Trong stage cuối, \`server.cjs\` lấy thư viện từ \`/app/node_modules\`. Mã hiện tại không đọc \`package.json\` của dự án lúc chạy. Nếu sau này API đọc số phiên bản từ tệp đó, bạn phải chép nó sang. Cũng đừng suy ra rằng image cuối không có npm. Image Node nền đã có sẵn công cụ này. Cũng vì các layer cũ vẫn có thể đọc được, đừng đưa token vào \`ARG\`, \`ENV\` hay \`COPY\`. Nếu cần xác thực với kho gói riêng khi build, hãy dùng secret mount của BuildKit.

Với API nhỏ, một stage có thể đủ. Lợi ích dễ thấy hơn khi dự án có bước biên dịch cần công cụ phát triển. Khi đó hãy cài đủ công cụ ở stage biên dịch, chuyển kết quả biên dịch sang runtime và lấy thư viện chạy từ stage \`deps\` riêng. Dùng \`--omit=dev\` ngay ở nơi cần trình biên dịch có thể làm bước build thiếu lệnh.`, false],
      ['Trắc nghiệm: đọc một lần build', 6, null, false, {
        quiz: [
          { prompt: 'Trong Dockerfile hai stage vừa học, chỉ server.cjs thay đổi. Bước nào cần nhận nội dung mới?', options: ['RUN npm ci --omit=dev', 'COPY server.cjs ./', 'WORKDIR /app', 'COPY package.json package-lock.json ./'], correctIndex: 1, explanation: 'Stage deps không đọc mã xử lý HTTP. Lệnh COPY trong runtime lấy phiên bản server.cjs mới.' },
          { prompt: 'Bạn thêm pg vào package.json nhưng quên cập nhật lockfile. npm ci sẽ làm gì?', options: ['Ghi lại lockfile trong image', 'Cài bản mới nhất của pg', 'Bỏ qua pg và tiếp tục', 'Dừng với lỗi'], correctIndex: 3, explanation: 'npm ci yêu cầu khai báo phụ thuộc khớp với lockfile và không tự sửa chênh lệch.' },
          { prompt: 'Bạn đã build xong và muốn chạy API mặc định. Chỉ thị nào ghi lệnh khởi động trong ví dụ?', options: ['CMD', 'RUN', 'EXPOSE', 'WORKDIR'], correctIndex: 0, explanation: 'CMD cung cấp lệnh mặc định cho container. RUN đã thực thi khi build.' },
          { prompt: 'Dòng COPY --from=deps /app/node_modules ./node_modules lấy dữ liệu ở đâu?', options: ['Máy chạy Docker CLI', 'Volume của API đang chạy', 'Hệ thống tệp của stage deps', 'Thư mục cache toàn cục của npm'], correctIndex: 2, explanation: 'Tên sau --from chọn stage nguồn. Đường dẫn /app/node_modules nằm trong stage đó.' },
          { prompt: 'Bạn muốn ngăn thư mục secrets ở gốc dự án lọt vào build context. Sửa tệp nào?', options: ['package-lock.json', '.dockerignore', 'server.cjs', 'package.json'], correctIndex: 1, explanation: 'Builder loại các đường dẫn khớp với quy tắc trong .dockerignore trước khi dùng context.' },
        ],
      }],
      ['Bài tập: tìm bước đầu tiên phải build lại', 18, `Khi xem log build, bạn muốn biết nên bắt đầu đọc từ dòng nào. Viết \`firstRebuild(steps, changed)\` cho một stage tuyến tính. Mỗi phần tử của \`steps\` là mảng tên tệp mà bước đó đọc trực tiếp từ context. Mảng con rỗng nghĩa là bước không đọc tệp nào từ context. \`changed\` là mảng tên tệp có nội dung thay đổi.

Giả sử mọi bước đều có cache từ lần trước, image nền và các lệnh giữ nguyên. So tên theo toàn bộ chuỗi, phân biệt hoa thường, không mở rộng mẫu đường dẫn. Trả về chỉ số tính từ 0 của bước đầu tiên đọc ít nhất một tệp đã đổi. Các bước sau trong chuỗi phải chạy lại nên bạn không cần liệt kê chúng. Trả về \`-1\` nếu không có bước nào khớp, kể cả khi một trong hai mảng đầu vào rỗng.

Ví dụ \`firstRebuild([['package.json'], [], ['server.cjs']], ['server.cjs'])\` trả về \`2\`. Thứ tự trong \`changed\` không quyết định thứ tự build.

Nguồn tham khảo: Build cache invalidation https://docs.docker.com/build/cache/invalidation/
Optimize cache usage in builds https://docs.docker.com/build/cache/optimize/
Multi-stage builds https://docs.docker.com/build/building/multi-stage/
Build context https://docs.docker.com/build/concepts/context/
npm ci https://docs.npmjs.com/cli/v11/commands/npm-ci/
Build secrets https://docs.docker.com/build/building/secrets/`, false, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function firstRebuild(steps, changed) {\n  return -1;\n}\n',
          tests: [
            { call: "firstRebuild([['package.json'], [], ['server.cjs']], ['server.cjs'])", expected: 2 },
            { call: "firstRebuild([['package.json','package-lock.json'], [], ['server.cjs']], ['server.cjs','package-lock.json'])", expected: 0 },
            { call: "firstRebuild([[], ['a'], ['a']], ['a'])", expected: 1 },
            { call: "firstRebuild([['src/a','B']], ['a','b'])", expected: -1 },
            { call: "firstRebuild([], ['a'])", expected: -1 },
            { call: "firstRebuild([['a']], [])", expected: -1 },
          ],
          rubric: [
            { name: 'Chọn bước sớm nhất theo thứ tự build', points: 40 },
            { name: 'So chính xác mọi tên tệp trong một bước', points: 30 },
            { name: 'Xử lý mảng rỗng và trường hợp không khớp', points: 20 },
            { name: 'Tên biến phân biệt rõ bước và tệp', points: 10 },
          ],
        },
      }],
    ]],
    ['Chạy API cùng PostgreSQL bằng Compose', [
      ['Giữ danh mục sách khi thay container', 12, `Trước khi cho API truy cập dữ liệu, hãy dựng riêng PostgreSQL và thử thay container một lần. Bạn sẽ có cách kiểm tra dữ liệu độc lập với mã Node khi gặp lỗi sau này.

Trong \`books\`, tạo thư mục \`secrets\` và thêm \`secrets/\` vào \`.gitignore\`. Quy tắc \`.dockerignore\` chỉ áp dụng cho build context. Dùng trình quản lý mật khẩu tạo hai mật khẩu ngẫu nhiên khác nhau, mỗi mật khẩu trên một dòng riêng trong tệp tương ứng \`secrets/admin.txt\` và \`secrets/reader.txt\`. Chọn chuỗi không có khoảng trắng, lưu dưới dạng UTF-8 không BOM và giới hạn quyền đọc trên máy. Dùng ký tự xuống dòng LF để tránh mang theo ký tự CR vào mật khẩu. Tiến trình Node trong \`web\` cần đọc được tệp thứ hai. Trên Linux, nếu tệp chỉ cho chủ sở hữu đọc, hãy đối chiếu UID của chủ tệp với UID 1000 của tài khoản \`node\` trong image, có tính đến ánh xạ UID của Docker.

Tạo \`compose.yaml\` như sau. Các đường dẫn tương đối xuất phát từ thư mục chứa tệp này.

\`\`\`yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_DB: books
      POSTGRES_PASSWORD_FILE: /run/secrets/admin
    secrets: [admin]
    volumes: ["catalog:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD", "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", "books"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  catalog: {}

secrets:
  admin:
    file: ./secrets/admin.txt
  reader:
    file: ./secrets/reader.txt
\`\`\`

Compose cấp cho \`db\` quyền đọc secret \`admin\`. Image PostgreSQL hiểu biến \`POSTGRES_PASSWORD_FILE\` và lấy mật khẩu từ đường dẫn đó để khởi tạo tài khoản quản trị mặc định \`postgres\`. Với PostgreSQL 17 trong image này, dữ liệu nằm ở \`/var/lib/postgresql/data\`. Khi nâng phiên bản lớn, hãy kiểm tra lại đường dẫn lưu dữ liệu và quy trình nâng cấp trước khi đổi tag.

\`\`\`bash
docker compose config --quiet
docker compose up -d db
docker compose ps
\`\`\`

Lệnh đầu kiểm tra cấu hình. Lệnh thứ hai chạy dịch vụ ở chế độ nền. Chờ trạng thái \`healthy\` rồi mở phiên làm việc bằng \`docker compose exec db psql -U postgres -d books\`. Trong psql, nhập các dòng sau.

\`\`\`sql
CREATE TABLE public.books (id integer PRIMARY KEY, title text NOT NULL);
INSERT INTO public.books VALUES (1, 'Dế Mèn phiêu lưu ký');
SELECT * FROM public.books;
\`\`\`

Gõ \`\\q\` để thoát. Chạy \`docker compose down\`, rồi \`docker compose up -d db\` trong cùng dự án. Chờ dịch vụ sẵn sàng, mở lại psql và chỉ chạy câu \`SELECT\`. Bạn vẫn thấy cuốn sách vì Compose gắn lại volume đã khai báo dưới khóa \`catalog\`. Theo mặc định, tên volume thực tế còn có tiền tố theo tên dự án. Nếu thêm \`-v\` vào lệnh hạ dịch vụ, Compose sẽ xóa cả volume này. Đừng dùng tùy chọn đó để xử lý lỗi đăng nhập.`, false],
      ['Cấp cho API quyền đọc đúng một bảng', 12, `Bạn vừa đọc được sách bằng tài khoản quản trị trong container cơ sở dữ liệu. API chỉ cần liệt kê sách. Nếu dùng luôn mật khẩu quản trị cho API, bất kỳ ai lấy được mật khẩu từ tiến trình web cũng có thể sửa hoặc xóa dữ liệu.

Nếu bạn vẫn ở trong psql sau khi kiểm tra dữ liệu, hãy dùng tiếp phiên đó. Nếu đã thoát, mở lại bằng \`docker compose exec db psql -U postgres -d books\`. Với volume vừa tạo, chạy hai câu SQL sau một lần.

\`\`\`sql
CREATE ROLE reader LOGIN;
GRANT SELECT ON TABLE public.books TO reader;
\`\`\`

Tại dấu nhắc psql, gõ \`\\password reader\` rồi nhập hai lần mật khẩu trong \`secrets/reader.txt\`. Cách này tránh ghi mật khẩu trực tiếp vào câu SQL trong lịch sử lệnh. Gõ \`\\q\` khi xong. Với cấu hình mặc định của image, kết nối qua Unix socket trong container có thể thành công mà không hỏi mật khẩu. Lần thử từ API qua mạng mới kiểm tra mật khẩu của \`reader\`.

Thay toàn bộ \`server.cjs\` bằng đoạn sau.

\`\`\`js
const http = require('node:http');
const fs = require('node:fs');
const { Pool } = require('pg');

const pool = new Pool({
  host: 'db',
  port: 5432,
  database: 'books',
  user: 'reader',
  password: fs.readFileSync('/run/secrets/reader', 'utf8').trim(),
  connectionTimeoutMillis: 3000
});

pool.on('error', err => console.error('idle', err.code));

http.createServer(async (req, res) => {
  if (req.url !== '/books' || req.method !== 'GET') {
    res.writeHead(404);
    return res.end();
  }
  try {
    const result = await pool.query(
      'SELECT id, title FROM public.books ORDER BY id LIMIT 50'
    );
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result.rows));
  } catch (err) {
    console.error('GET /books', err.code);
    res.writeHead(503);
    res.end();
  }
}).listen(3000, '0.0.0.0');
\`\`\`

Ứng dụng đọc tệp một lần khi khởi động. \`trim()\` bỏ ký tự xuống dòng cuối tệp, vì vậy ta đã quy ước mật khẩu không có khoảng trắng. Nếu thiếu tệp, tiến trình dừng trước khi nghe cổng. Nếu mật khẩu sai, tiến trình vẫn có thể nghe cổng vì pool mở kết nối khi có truy vấn.

\`pool.query\` mượn kết nối và trả nó về pool sau truy vấn. Khối \`catch\` ghi mã lỗi để bạn tra cứu mà không gửi chi tiết nội bộ cho trình duyệt. Một kết nối đang rảnh cũng có thể bị ngắt khi PostgreSQL khởi động lại. Khi đó lỗi đến qua sự kiện \`error\` của pool, ngoài phạm vi của khối \`catch\`.

Chạy lại \`docker build -t books:local .\`. Bạn có thể build khi chưa cấp secret cho container vì \`CMD\` chưa thực thi mã đọc tệp.`, false],
      ['Khi db đã healthy mà API vẫn trả 503', 10, `Giữ nguyên \`compose.yaml\` và chèn khối sau ngay dưới dòng \`services:\`, trước \`db:\`. Hai tên \`web\` và \`db\` phải thụt vào bằng nhau. Nếu bạn đặt \`web\` bên trong \`db\`, Compose sẽ hiểu nó là một thuộc tính của dịch vụ cơ sở dữ liệu.

\`\`\`yaml
  web:
    image: books:local
    ports: ["127.0.0.1:8080:3000"]
    secrets: [reader]
    depends_on:
      db:
        condition: service_healthy
\`\`\`

Chạy \`docker compose config --quiet\` rồi \`docker compose up -d\`. Mở \`http://127.0.0.1:8080/books\`. Bạn cần thấy một mảng JSON có cuốn sách vừa nhập. Nếu vẫn thấy mảng rỗng từ phần đầu, kiểm tra xem bạn đã build lại sau khi thay \`server.cjs\` chưa. Tệp trên máy đã thay đổi nhưng \`web\` chỉ dùng image được chỉ định.

Compose tạo mạng mặc định cho dự án. Trên mạng đó, \`web\` tìm dịch vụ PostgreSQL theo tên \`db\`. IP có thể đổi khi thay container. Dùng \`db:5432\` giúp kết nối mới tìm đúng đích mà không cần ghi IP vào mã. Không có mục \`ports\` dưới \`db\` vì trình duyệt chỉ cần gọi API.

Có hai vị trí dùng địa chỉ loopback rất dễ nhầm. Lệnh \`pg_isready\` chạy bên trong \`db\`, nên \`127.0.0.1\` ở đó trỏ về chính nơi PostgreSQL đang nghe. Nếu điền cùng địa chỉ vào cấu hình pool, Node sẽ tìm máy chủ PostgreSQL ngay trong \`web\`.

Khi khởi động cả dự án, \`service_healthy\` yêu cầu Compose đợi phép kiểm tra của \`db\` thành công trước khi khởi động \`web\`. Trong cấu hình này, khoảng cách giữa các lần kiểm tra là 5 giây, mỗi lần có tối đa 3 giây và 10 lần thất bại liên tiếp khiến trạng thái chuyển sang \`unhealthy\`.

\`pg_isready\` có thể báo máy chủ nhận kết nối dù thông tin đăng nhập không đúng. Nó cũng chưa hề đọc bảng sách. Vì vậy, khi \`db\` đã \`healthy\` nhưng \`GET /books\` trả 503, hãy xem lỗi của truy vấn trước khi kéo dài thời gian chờ. Điều kiện khởi động cũng không giữ cho kết nối đang mở sống mãi khi \`db\` bị thay thế.`, false],
      ['Bài tập: dịch vụ nào đã đủ điều kiện khởi động?', 20, `Bạn cần hiển thị các dịch vụ có thể khởi động ngay từ một ảnh chụp trạng thái. Viết \`readyServices(services, states)\` trả về mảng tên theo đúng thứ tự của \`services\`. Mỗi dịch vụ có \`name\` duy nhất và mảng \`needs\` gồm các cặp \`[tên, điều kiện]\`.

\`states\` là đối tượng ánh xạ tên sang một trong ba giá trị \`running\`, \`healthy\`, \`stopped\`. Chỉ xét dịch vụ chưa có khóa riêng trong \`states\` hoặc có trạng thái \`stopped\`. Trong mô hình này, \`service_started\` chấp nhận \`running\` hoặc \`healthy\`, còn \`service_healthy\` chỉ chấp nhận \`healthy\`. Phụ thuộc thiếu trạng thái hoặc đã dừng đều chưa đạt.

Mọi điều kiện phải đạt. Mảng \`needs\` rỗng luôn thỏa. Chỉ dùng trạng thái ban đầu, không coi dịch vụ vừa chọn là đã chạy. Nếu không có ứng viên, trả về \`[]\`. Đây là phép lọc cho màn hình theo dõi, không mô phỏng toàn bộ Compose.

\`\`\`js
readyServices([
  { name: 'web', needs: [['db', 'service_healthy']] },
  { name: 'db', needs: [] }
], {}); // ['db']
\`\`\`

Nguồn tham khảo: Networking in Compose https://docs.docker.com/compose/how-tos/networking/
Control startup and shutdown order in Compose https://docs.docker.com/compose/how-tos/startup-order/
PostgreSQL Docker Official Image https://github.com/docker-library/docs/blob/master/postgres/README.md
pg_isready https://www.postgresql.org/docs/17/app-pg-isready.html
psql https://www.postgresql.org/docs/17/app-psql.html
Pool https://node-postgres.com/apis/pool
Volumes https://docs.docker.com/engine/storage/volumes/`, false, {
        assignment: {
          kind: 'CODE',
          starterCode: 'function readyServices(services, states) {\n  return [];\n}\n',
          tests: [
            { call: "readyServices([{name:'db',needs:[]},{name:'web',needs:[['db','service_healthy']]}], {})", expected: ['db'] },
            { call: "readyServices([{name:'web',needs:[['db','service_healthy']]}], {db:'running'})", expected: [] },
            { call: "readyServices([{name:'web',needs:[['db','service_healthy'],['cache','service_started']]}], {db:'healthy',cache:'running',web:'stopped'})", expected: ['web'] },
            { call: "readyServices([{name:'web',needs:[['db','service_healthy'],['cache','service_started']]}], {db:'healthy',cache:'stopped'})", expected: [] },
            { call: "readyServices([{name:'web',needs:[['db','service_started']]},{name:'api',needs:[]},{name:'db',needs:[]},{name:'log',needs:[]}], {db:'healthy',log:'running'})", expected: ['web', 'api'] },
            { call: "readyServices([], {})", expected: [] },
          ],
          rubric: [
            { name: 'Loại dịch vụ đang chạy và giữ đúng thứ tự', points: 25 },
            { name: 'Phân biệt hai điều kiện khởi động', points: 30 },
            { name: 'Xét đủ phụ thuộc, kể cả khi thiếu trạng thái', points: 25 },
            { name: 'Giữ nguyên trạng thái ban đầu và xử lý danh sách rỗng', points: 20 },
          ],
        },
      }],
    ]],
    ['Chẩn đoán và phát hành trên một máy chủ', [
      ['Lần theo lỗi từ HTTP đến quyền đọc tệp', 10, `Sau khi chuyển API sang máy khác, bạn mở trang sách và thấy trình duyệt báo không kết nối được. Trước khi đổi mật khẩu hay sửa cổng, hãy phân biệt hai trường hợp. Một phản hồi HTTP 503 từ đoạn mã vừa viết cho biết hàm xử lý đã chạy đến chỗ truy vấn. Nếu kết nối bị từ chối ngay từ đầu, bạn còn chưa biết tiến trình Node có đang chạy hay không.

\`\`\`bash
docker compose ps --all
docker compose logs --tail 50 web db
\`\`\`

\`--all\` giúp thấy cả container đã thoát. Nếu \`web\` đã dừng và log có \`EACCES\` khi mở \`/run/secrets/reader\`, lỗi xảy ra trước khi Node nghe cổng. \`exec\` cần một container đang chạy. Với dịch vụ đã dừng, hãy dùng cấu hình của nó để chạy một tiến trình kiểm tra riêng.

\`\`\`bash
docker compose run --rm --no-deps web node -e "console.log(process.getuid()); require('node:fs').readFileSync('/run/secrets/reader'); console.log('OK')"
\`\`\`

Lệnh này bỏ qua việc khởi động dịch vụ phụ thuộc và dọn container kiểm tra khi xong. Nó in UID rồi thử đọc tệp mà không in mật khẩu. Trong image nền đã chọn, \`USER node\` dùng UID 1000 thay cho root. Với Compose dùng secret từ tệp trên Linux, tệp được gắn vào container bằng bind mount. Hãy kiểm tra quyền đọc của UID tương ứng trên máy, kể cả ánh xạ UID nếu Docker dùng user namespace. Cấp quyền đọc hẹp nhất cần thiết. Chạy cả API bằng root để né lỗi sẽ làm tăng quyền của mọi đoạn mã xử lý yêu cầu.

Nếu log lại ghi \`GET /books 28P01\`, PostgreSQL đã báo sai mật khẩu. Kiểm tra tệp cấp cho \`web\` có khớp với mật khẩu đã đặt bằng \`\\password reader\` hay không. Thay tệp trên máy không tự đổi mật khẩu trong PostgreSQL. Sau khi sửa, tạo lại \`web\` để mã đọc lại secret.

\`\`\`bash
docker compose up -d --no-deps --force-recreate web
\`\`\`

Mã \`42501\` có nghĩa khác. Vai trò thực hiện truy vấn thiếu quyền. Kiểm tra vai trò được dùng, schema và quyền trên bảng trước khi cấp thêm quyền. Để tách lỗi quyền khỏi lỗi Node, mở \`docker compose exec db psql -U reader -d books\` rồi thử chính truy vấn của API.

\`\`\`sql
SELECT id, title FROM public.books ORDER BY id LIMIT 50;
\`\`\`

Phiên này dùng đúng quyền của \`reader\` nhưng đi qua socket nội bộ. Nếu truy vấn thành công, bạn vẫn cần gọi lại đường dẫn sách qua HTTP để kiểm tra cả kết nối từ \`web\`.`, false],
      ['Thay phiên bản web mà giữ nguyên cơ sở dữ liệu', 12, `Giả sử bạn có một máy chủ Linux cùng kiến trúc CPU với máy build, đã cài Docker và Compose. Một reverse proxy trên chính máy chủ xử lý HTTPS và chuyển yêu cầu tới \`127.0.0.1:8080\`. Bạn có quyền đẩy image vào một kho riêng và máy chủ có quyền kéo từ đó. Hai máy đã đăng nhập registry.

Trên máy build, thay \`registry.example.org/team\` bằng địa chỉ kho của bạn. Dùng tag mới cho mỗi lần phát hành. Build từ thư mục chứa Dockerfile.

\`\`\`bash
docker build --pull -t registry.example.org/team/books:r2 .
\`\`\`

Thử image này với Compose trên máy phát triển bằng cách đổi \`image\` của \`web\` thành tên vừa build, chạy \`docker compose up -d\` và kiểm tra \`GET /books\`. Chỉ đẩy image đã thử thành công.

\`\`\`bash
docker image push registry.example.org/team/books:r2
\`\`\`

\`--pull\` yêu cầu builder thử lấy phiên bản hiện có của các image tham chiếu. Tag có thể được gán lại. Lưu digest \`sha256\` mà registry trả về khi đẩy image, cùng cấu hình của lần phát hành. Trong \`compose.yaml\` trên máy chủ, dùng tên dạng \`registry.example.org/team/books@sha256:...\` cho \`web\`, thay cả phần sau dấu @ bằng digest đầy đủ.

Ở lần triển khai đầu, chuyển tệp Compose sang máy chủ, tạo hai secret riêng cho môi trường này và thêm \`restart: unless-stopped\` dưới từng dịch vụ, ngang hàng với \`image\`. Khởi động riêng \`db\`, tạo bảng và vai trò như phần trước trên volume mới, rồi chạy \`docker compose up -d\`. Thiết lập restart giúp dịch vụ chạy lại sau khi Docker khởi động lại, trừ trường hợp bạn đã chủ động dừng dịch vụ. Nó không sửa được mật khẩu sai.

Ở lần cập nhật chỉ đổi mã web, giữ nguyên thư mục dự án và xác nhận \`db\` đang hoạt động. Lưu digest cũ trước khi sửa cấu hình. Chạy từng lệnh dưới đây, dừng nếu có lỗi.

\`\`\`bash
docker compose config --quiet
docker compose pull web
docker compose up -d --no-deps web
docker compose ps --all
\`\`\`

Lệnh kéo image chưa thay tiến trình đang phục vụ. Lệnh \`up\` mới thay container khi image thay đổi. Với một bản web duy nhất, hãy dự kiến một khoảng gián đoạn. Gọi \`GET /books\` qua HTTPS, kiểm tra mã 200 và đối chiếu một bản ghi đã biết trong 50 dòng đầu.

Nếu bản mới lỗi, lưu log, trả \`image\` về digest cũ rồi lặp lại chuỗi lệnh và phép kiểm tra. Cách này giả định schema vẫn tương thích. Nếu có thay đổi phá vỡ schema, cần phương án khôi phục dữ liệu đã thử trước khi phát hành. Volume trên cùng máy cũng sẽ mất nếu ổ đĩa hỏng. Hãy giữ bản sao lưu ngoài máy và thử phục hồi vào môi trường riêng.`, false],
      ['Trắc nghiệm: chọn thao tác khi có sự cố', 6, null, false, {
        quiz: [
          { prompt: 'Từ web, địa chỉ nào dẫn tới PostgreSQL trong cấu hình đã học?', options: ['127.0.0.1:5432', 'db:8080', 'db:5432', 'web:3000'], correctIndex: 2, explanation: 'DNS của mạng Compose phân giải tên db. PostgreSQL nghe cổng 5432 bên trong mạng đó.' },
          { prompt: 'pg_isready trong db báo thành công. Bạn biết chắc điều gì?', options: ['Máy chủ đang nhận kết nối', 'reader có quyền đọc bảng books', 'API đã trả JSON hợp lệ', 'Mật khẩu trong reader.txt còn đúng'], correctIndex: 0, explanation: 'Phép kiểm tra này xác định trạng thái máy chủ. Quyền đọc cần được kiểm tra bằng truy vấn của ứng dụng.' },
          { prompt: 'web đã thoát ngay khi khởi động. Bạn muốn xem thông báo lỗi gần nhất. Chọn lệnh nào?', options: ['docker compose exec web node', 'docker compose pull web', 'docker compose config --quiet', 'docker compose logs --tail 50 web'], correctIndex: 3, explanation: 'Log của container đã dừng vẫn có thể đọc được khi container còn tồn tại và dùng cấu hình ghi log mặc định.' },
          { prompt: 'Sau khi đổi mật khẩu trong reader.txt, bạn tạo lại web và nhận 28P01. Việc nào phù hợp nhất?', options: ['Tăng timeout của pg_isready', 'Đối chiếu mật khẩu của reader', 'Cấp thêm quyền SELECT trên books', 'Công bố cổng 5432 trên máy chủ'], correctIndex: 1, explanation: '28P01 là lỗi mật khẩu. Tệp được đọc lúc khởi động và mật khẩu của vai trò trong PostgreSQL được quản lý riêng.' },
          { prompt: 'Bản web mới lỗi, schema giữ nguyên. Bạn cần chọn đúng image đã phục vụ trước đó. Dùng thông tin nào?', options: ['Tag latest vừa được cập nhật', 'Tên volume của bản trước', 'Digest cũ đã lưu', 'IP cũ của container web'], correctIndex: 2, explanation: 'Digest xác định nội dung image cụ thể. IP thuộc về một lần chạy và tag có thể đổi đích.' },
        ],
      }],
      ['Bài viết: bàn giao ca trực khi danh mục sách lỗi', 30, `Bạn nhận ca trực ngay sau khi thay image của \`web\` từ r1 sang r2. Bản r1 đọc \`public.books\` bình thường. Bản r2 chuyển sang đọc view \`public.available_books\` vừa được tạo, vẫn dùng vai trò \`reader\`. Bảng cũ còn nguyên và bản r1 vẫn tương thích. Người dùng nhận HTTP 503 khi mở danh mục. \`docker compose ps\` cho thấy \`db\` healthy và \`web\` đang chạy. Log của \`web\` ghi \`GET /books 42501\`. Bạn có digest của cả hai bản.

Viết ghi chú bàn giao từ 250 đến 400 từ cho người tiếp tục xử lý. Phân biệt bằng chứng đã có với giả thuyết cần kiểm tra. Nêu cách kiểm tra quyền bằng đúng vai trò của ứng dụng và giải thích vì sao trạng thái healthy chưa trả lời được câu hỏi đó. Không đưa mật khẩu hay nội dung tệp secret vào ghi chú.

Ưu tiên khôi phục tra cứu sách. Ghi rõ khi nào bạn quay lui, sửa gì trong Compose, chạy lệnh nào và vì sao có thể giữ nguyên \`db\`. Đề xuất cách cấp quyền tối thiểu nếu giả thuyết được xác nhận, cách kiểm tra lại trước khi phát hành r2 lần nữa và tiêu chí báo dịch vụ đã phục hồi. Không tự ghi nhận kết quả của thao tác bạn chưa thực hiện.

Nguồn tham khảo: Manage secrets securely in Docker Compose https://docs.docker.com/compose/how-tos/use-secrets/
PostgreSQL Error Codes https://www.postgresql.org/docs/17/errcodes-appendix.html
GRANT https://www.postgresql.org/docs/17/sql-grant.html
Use Compose in production https://docs.docker.com/compose/how-tos/production/
docker compose up https://docs.docker.com/reference/cli/docker/compose/up/
docker image pull https://docs.docker.com/reference/cli/docker/image/pull/
Backup and Restore https://www.postgresql.org/docs/17/backup.html`, false, {
        assignment: {
          kind: 'ESSAY',
          rubric: [
            { name: 'Giải thích 42501, giới hạn của healthcheck và phần còn phải xác minh', points: 25 },
            { name: 'Kiểm tra bằng reader và đề xuất quyền tối thiểu, bảo vệ mật khẩu', points: 25 },
            { name: 'Đưa ra trình tự quay lui theo digest, giữ nguyên dữ liệu và nêu điều kiện tương thích', points: 30 },
            { name: 'Nêu cách xác nhận phục hồi và thử lại r2 trước khi phát hành', points: 20 },
          ],
        },
      }],
    ]],
  ],
};
