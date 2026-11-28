# Spec: EduPlatform — V2 (End-to-end và AI chat)

Status: approved (2026-11-28)
Ngày: 2026-11-28
Nền tảng: nhánh `feat/cms-rag-agent` (commit `320018f`)

## 1. Mục tiêu

V1 đã có: CMS khoá học và bài viết, RBAC 3 vai trò, Studio, lesson player, tiến độ, và AI tutor RAG (`POST /api/ai/chat`, tool-calling, offline mode). V2 làm cho sản phẩm **chạy trọn vẹn từ đầu đến cuối** và **chứng minh điều đó bằng test E2E tự động**:

1. Lấp các lỗ hổng nghiệp vụ: bài học QUIZ, bảo vệ video, thanh toán khoá học có phí.
2. Nâng cấp AI chat: trả lời dạng streaming, nhiều cuộc hội thoại, widget chat ngay trong bài học, tìm kiếm vector bằng pgvector.
3. Bịt rò rỉ nội dung: khi khoá học có phí, AI và video không được lộ nội dung cho người chưa mua.
4. Có bộ test E2E (Playwright) và CI (GitHub Actions) chặn mọi thay đổi làm hỏng các luồng chính.

Người dùng:

| Vai trò | Cần gì ở V2 |
| ------- | ----------- |
| Học viên (STUDENT) | Mua khoá học, xem video, làm quiz, hỏi AI ngay trong bài học, xem lại các cuộc hội thoại cũ |
| Giảng viên (TEACHER) | Soạn quiz (có thể nhờ AI soạn nháp), biết video của mình không bị xem lậu |
| Quản trị (ADMIN) | Xem đơn hàng, rebuild index AI, mọi quyền của giảng viên |

## 2. Hiện trạng và lỗ hổng cần lấp

| # | Hiện trạng V1 | Vấn đề |
| - | ------------- | ------ |
| G1 | `LessonType.QUIZ` có trong schema | Không có model câu hỏi, không chấm điểm, không có UI |
| G2 | `GET /api/videos/stream/:filename` không cần đăng nhập | Ai có link cũng xem được video của khoá có phí |
| G3 | `Course.price` có giá nhưng ghi danh miễn phí | Không có luồng thanh toán |
| G4 | `search_knowledge` lấy từ mọi chunk đã index | AI trả lời bằng nội dung bài học có phí cho người chưa mua |
| G5 | `/api/ai/chat` trả lời một lần, chờ hết rồi mới hiện | Câu trả lời dài phải chờ 5-20 giây không có phản hồi |
| G6 | Một lịch sử chat duy nhất cho mỗi user | Không tách được chủ đề, ngữ cảnh khoá học bị trộn |
| G7 | AI chỉ có ở trang `/ai-assistant` | Học viên phải rời bài học để hỏi |
| G8 | `retrieve()` tải mọi chunk vào bộ nhớ để tính điểm | Chậm dần theo số chunk, giới hạn khoảng 10k |
| G9 | Chỉ có unit test ở `backend/src/express/lib/lib.test.js` | Không có test luồng người dùng, không có CI |
| G10 | Script `lint` của backend quét `*.ts` nhưng code là `.js` | Lint không kiểm tra gì |

## 3. Bản đồ module

Mỗi module có id cố định, dùng trong tên nhánh, commit, PR và task (`feat/v2-<module-id>`).

| Module id | Trách nhiệm | Phụ thuộc |
| --------- | ----------- | --------- |
| `e2e-harness` | Playwright, fake LLM server, dữ liệu seed cho test, sửa lint backend | — |
| `ci` | GitHub Actions: unit test, build, lint, E2E | `e2e-harness` |
| `access-policy` | Một hàm duy nhất quyết định ai được xem nội dung bài học | — |
| `video-protection` | Link video có chữ ký, hết hạn, kiểm tra quyền | `access-policy` |
| `quiz` | Câu hỏi trắc nghiệm, chấm điểm phía server, hoàn thành bài khi đạt | `access-policy` |
| `payments` | Đơn hàng và VNPay sandbox, ghi danh sau khi thanh toán | `access-policy` |
| `rag-pgvector` | Vector search và full-text search chạy trong PostgreSQL, lọc theo quyền | `access-policy` |
| `ai-conversations` | Nhiều cuộc hội thoại cho mỗi user | — |
| `ai-streaming` | Trả lời qua SSE, vẫn giữ tool-calling và offline mode | `ai-conversations` |
| `ai-lesson-widget` | Ô chat trong LessonPage gắn với khoá học và bài học đang xem | `ai-streaming`, `access-policy` |

```mermaid
flowchart LR
    H[e2e-harness] --> CI[ci]
    AP[access-policy] --> VP[video-protection]
    AP --> QZ[quiz]
    AP --> PM[payments]
    AP --> RG[rag-pgvector]
    CV[ai-conversations] --> ST[ai-streaming]
    ST --> W[ai-lesson-widget]
    AP --> W

    classDef grey fill:#f1f5f9,stroke:#475569,color:#0f172a;
    class H,CI,AP,VP,QZ,PM,RG,CV,ST,W grey;
```

Thứ tự build: `e2e-harness` → `ci` → `access-policy` → `video-protection`, `quiz`, `payments` → `rag-pgvector` → `ai-conversations` → `ai-streaming` → `ai-lesson-widget`.

Harness và CI đi trước để mọi module sau đều được chặn bởi test ngay khi merge. Mỗi module tự thêm journey E2E của mình vào `e2e/`.

## 4. Tech stack

Giữ nguyên stack V1. Chỉ thêm những gì liệt kê ở đây; thêm gì khác phải hỏi trước.

| Lớp | Công nghệ | Ghi chú |
| --- | --------- | ------- |
| Backend | Node.js 22, Express 4, CommonJS JavaScript | Không chuyển sang TypeScript ở V2 |
| ORM / DB | Prisma 7 + PostgreSQL 15 | Image đổi từ `postgres:15-alpine` sang `pgvector/pgvector:pg15` |
| Validation | zod (`backend/src/express/validation/schemas.js`) | Mọi body mới đều có schema |
| Frontend | React 18, Vite 5, Tailwind 3, TanStack Query 5, axios | Streaming dùng `fetch` có sẵn, không thêm thư viện |
| LLM | API tương thích OpenAI qua `backend/src/express/lib/llm.js` | Thêm hàm stream, không thêm SDK |
| Thanh toán | VNPay sandbox | Ký HMAC-SHA512 bằng `node:crypto`, không cần SDK |
| Unit test | `node --test` | Giữ như V1 |
| API test | `supertest` (đã có trong devDependencies) | Chạy dưới `node --test` |
| E2E | `@playwright/test` | Dependency mới duy nhất, được spec này duyệt |

## 5. Lệnh

```bash
# Cài đặt
npm install
npx playwright install --with-deps chromium

# Hạ tầng
docker compose up -d postgres

# Backend
cd backend
npx prisma migrate deploy
npm run seed
npm run dev                        # http://localhost:3000, Swagger tại /api/docs
npm test                           # unit + API test
npm run lint

# Frontend
cd frontend
npm run dev                        # http://localhost:5173
npm run build                      # type-check + build
npm run lint

# E2E (ở thư mục gốc)
npm run e2e                        # tự bật fake LLM, backend, frontend rồi chạy Playwright
npm run e2e -- --ui                # chế độ debug
npx playwright show-report e2e/report
```

## 6. Cấu trúc thư mục (phần thêm mới)

```
backend/src/express/
  lib/access.js                 access-policy: canViewLesson, accessibleCourseIds
  lib/vnpay.js                  ký và xác minh tham số VNPay
  lib/quiz.js                   chấm điểm quiz (hàm thuần, có unit test)
  routes/quiz.routes.js
  routes/payments.routes.js
  routes/conversations.routes.js
  services/quiz.service.js
  services/payments.service.js
  *.test.js                     unit/API test đặt cạnh code được test
e2e/
  playwright.config.ts
  fixtures/fake-llm.js          server giả lập API OpenAI, trả lời theo kịch bản cố định
  fixtures/auth.ts              đăng nhập sẵn theo vai trò (storageState)
  tests/*.spec.ts               một file cho mỗi journey
frontend/src/
  lib/stream.ts                 đọc SSE từ fetch
  components/ai/TutorChat.tsx   phần chat dùng chung cho trang AI và widget
  components/ai/TutorWidget.tsx
  pages/learn/QuizPlayer.tsx
  pages/payment/PaymentResultPage.tsx
  pages/studio/QuizEditor.tsx
.github/workflows/ci.yml
```

## 7. Đặc tả từng module

### 7.1 `e2e-harness`

- Workspace `e2e` ở gốc, script `npm run e2e`.
- `playwright.config.ts` dùng `webServer` để bật 3 tiến trình: `fake-llm` (cổng 4010), backend (3000, `LLM_BASE_URL=http://localhost:4010/v1`), frontend (5173).
- DB test riêng `eduplatform_test`; trước mỗi lần chạy: `prisma migrate reset --force` rồi `npm run seed`.
- `fake-llm.js` là server `node:http`, không dependency: trả `/chat/completions` (thường và `stream: true`) và `/embeddings` (vector xác định từ hash của text). Kịch bản: tin nhắn chứa `"[tool]"` thì trả về một `tool_call` `search_knowledge`, còn lại trả câu cố định có trích dẫn `[1]`.
- Seed bổ sung: một khoá có phí (`price > 0`) có bài miễn phí, bài có video upload và bài QUIZ; một học viên chưa mua khoá đó.
- Sửa G10: script lint backend quét `src/**/*.js`.

### 7.2 `ci`

`.github/workflows/ci.yml`, chạy khi push và khi có pull request:

| Job | Bước |
| --- | ---- |
| `backend` | `npm ci`, lint, `npm test` với service `pgvector/pgvector:pg15` |
| `frontend` | `npm ci`, lint, `npm run build` |
| `e2e` | cần 2 job trên; migrate, seed, `npm run e2e`; upload `e2e/report` làm artifact khi fail |

Không có secret thật trong CI: LLM luôn là fake server, VNPay dùng secret test cố định.

### 7.3 `access-policy`

Một nguồn sự thật duy nhất cho câu hỏi "user này có được xem nội dung bài học này không". Module video, quiz, RAG và widget đều gọi hàm này, không tự viết lại logic.

```js
// backend/src/express/lib/access.js
// Returns true when the user may read the lesson's content, video and quiz.
async function canViewLesson(user, lessonId) { ... }
// Course ids whose paid content the user may read; used to filter RAG chunks.
async function accessibleCourseIds(user) { ... }
```

Quy tắc, theo thứ tự:

1. ADMIN: được xem.
2. Giảng viên sở hữu khoá học: được xem.
3. Bài `isFree = true` của khoá đã publish: được xem, kể cả khách.
4. Học viên có `Enrollment` trạng thái `ACTIVE` hoặc `COMPLETED`: được xem.
5. Còn lại: không.

Áp dụng thêm: `GET /api/courses/:id` không trả `content` và `videoUrl` của bài bị khoá (chỉ trả tiêu đề, thời lượng, `isFree`, `locked: true`).

### 7.4 `video-protection`

Thẻ `<video>` không gửi được header `Authorization`, nên dùng link có chữ ký.

- `GET /api/lessons/:id/video-url` (đăng nhập không bắt buộc, kiểm `canViewLesson`) → `{ url: "/api/videos/stream/<file>?token=<jwt>" }`.
- Token là JWT ký bằng `JWT_SECRET`, payload `{ sub, file, scope: "video" }`, hết hạn sau 4 giờ (đủ cho xem và tua video dài, vì mỗi lần tua là một request Range mới dùng cùng URL).
- `GET /api/videos/stream/:filename` bắt buộc có token hợp lệ, đúng `file`, đúng `scope`; sai thì 401. Request Range (206) vẫn chạy như cũ.
- Video YouTube không bảo vệ được ở mức này; ghi rõ trong Studio: "Video YouTube công khai với người có link".

### 7.5 `quiz`

Mô hình dữ liệu:

```prisma
model QuizQuestion {
  id           String   @id @default(uuid())
  lessonId     String
  prompt       String
  options      String[]
  correctIndex Int
  explanation  String?
  position     Int
  lesson       Lesson   @relation(fields: [lessonId], references: [id], onDelete: Cascade)
  @@index([lessonId, position])
  @@map("quiz_questions")
}

model QuizAttempt {
  id        String   @id @default(uuid())
  studentId String
  lessonId  String
  answers   Int[]
  score     Float
  passed    Boolean
  createdAt DateTime @default(now())
  @@index([studentId, lessonId])
  @@map("quiz_attempts")
}
```

API:

| Endpoint | Quyền | Hành vi |
| -------- | ----- | ------- |
| `GET /api/lessons/:id/quiz` | `canViewLesson` | Trả câu hỏi và lựa chọn, **không** trả `correctIndex`, `explanation` |
| `PUT /api/lessons/:id/quiz` | Chủ khoá hoặc ADMIN | Thay toàn bộ danh sách câu hỏi trong một transaction; 2 đến 6 lựa chọn mỗi câu, tối đa 50 câu |
| `POST /api/lessons/:id/quiz/attempts` | `canViewLesson`, đã đăng nhập | Server chấm, trả điểm, đúng/sai từng câu và `explanation` |
| `POST /api/lessons/:id/quiz/draft` | Chủ khoá hoặc ADMIN | AI soạn nháp từ nội dung khoá học (dùng chức năng tạo quiz đã có trong `ai.service.js`); không lưu, chỉ trả về để giảng viên sửa |

Quy tắc:

- Đạt khi điểm >= 70%; khi đạt lần đầu thì đánh dấu `Progress.isCompleted = true` qua `progressService` (cập nhật cả tiến độ khoá học).
- Làm lại không giới hạn số lần; lưu mọi lần làm.
- Câu hỏi quiz **không** được đưa vào knowledge index, để AI không lộ đáp án.

### 7.6 `payments`

Mô hình dữ liệu:

```prisma
model Order {
  id          String      @id @default(uuid())
  studentId   String
  courseId    String
  amount      Int         // VND, làm tròn từ Course.price
  status      OrderStatus @default(PENDING)
  provider    String      @default("vnpay")
  txnRef      String      @unique
  providerTxn String?
  paidAt      DateTime?
  raw         Json?
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  @@index([studentId, status])
  @@map("orders")
}

enum OrderStatus { PENDING PAID FAILED CANCELLED }
```

Luồng:

```mermaid
sequenceDiagram
    participant S as Học viên
    participant F as Frontend
    participant A as API
    participant V as VNPay sandbox
    S->>F: Bấm "Mua khoá học"
    F->>A: POST /api/payments/checkout {courseId}
    A->>A: Tạo Order PENDING, ký URL
    A-->>F: {paymentUrl, orderId}
    F->>V: Chuyển hướng tới paymentUrl
    V->>A: GET /api/payments/vnpay/ipn (server to server)
    A->>A: Xác minh chữ ký, số tiền, Order PENDING
    A->>A: Transaction: Order PAID + tạo Enrollment
    A-->>V: {RspCode: "00"}
    V->>F: Chuyển hướng về /payment/result?...
    F->>A: GET /api/payments/orders/:id
    A-->>F: status PAID
    F-->>S: "Thanh toán thành công", nút Vào học
```

Quy tắc:

- Khoá `price = 0`: `checkout` ghi danh ngay, không tạo đơn.
- `POST /api/enrollments` với khoá có phí trả `402` nếu chưa có Order `PAID`.
- IPN là nguồn sự thật duy nhất; Return URL chỉ để hiển thị. IPN idempotent: gọi lại với đơn đã `PAID` trả `"02"` và không tạo gì thêm.
- Sai chữ ký trả `"97"`, sai số tiền `"04"`, không thấy đơn `"01"` (mã theo tài liệu VNPay).
- Biến môi trường: `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_URL`, `VNPAY_RETURN_URL`. Thiếu thì nút mua bị ẩn và `checkout` trả `503`.
- E2E không gọi được VNPay thật từ localhost: test tự ký một IPN giả bằng secret test rồi gọi thẳng vào endpoint.
- Studio > Users có thêm tab Orders cho ADMIN (danh sách, lọc theo trạng thái). Không có hoàn tiền ở V2.

### 7.7 `rag-pgvector`

- Migration: `CREATE EXTENSION IF NOT EXISTS vector`; cột `embedding vector(1536)` (khai báo `Unsupported("vector(1536)")?` trong Prisma). **Không** dùng index HNSW (quyết định lúc làm): ở khoảng 20k chunk, quét chính xác chỉ tốn khoảng 60-100ms, vẫn tìm đủ kết quả khi có điều kiện lọc quyền (HNSW lọc sau nên có thể trả thiếu), và Prisma không biểu diễn được HNSW nên mỗi lần `migrate dev` sẽ đòi xoá nó.
- Thêm cột `searchText` (text đã bỏ dấu bằng `fold()` có sẵn) và cột lưu sẵn `tsv tsvector` = `to_tsvector('simple', "searchText")`, ghi lúc index. Index GIN đặt trên biểu thức `coalesce("tsv", ''::tsvector)`: Prisma không diff index biểu thức, nên không bị lệch schema. Không cần extension `unaccent`.
- Đo được (20k chunk, máy dev): `retrieve()` có p95 là 147ms khi truy vấn toàn từ phổ biến, 88ms khi có từ hiếm.
- Thêm cột `isPublic Boolean`: `true` cho tổng quan khoá học, bài viết, bài học miễn phí; `false` cho bài học có phí. Tính lúc index.
- `retrieve(query, { user, courseId, limit })`:
  1. Lọc: `isPublic OR courseId IN accessibleCourseIds(user)` (sửa G4).
  2. Lấy 30 ứng viên từ full-text (`ts_rank`) và 30 từ vector (`<=>`) bằng `$queryRaw` có tham số.
  3. Gộp, tính điểm `0.7 * cosine + 0.3 * lexical` như V1, cắt theo ngưỡng như V1, trả `limit` kết quả.
  4. Không có embedding (offline mode hoặc `EMBEDDING_MODEL=none`): chỉ dùng full-text.
- Đổi kích thước vector (model embedding khác) cần migration mới và rebuild index; ghi trong README.
- Migration giữ dữ liệu: cột cũ `Float[]` được chuyển sang `vector` rồi mới xoá cột cũ.

### 7.8 `ai-conversations`

```prisma
model Conversation {
  id        String        @id @default(uuid())
  userId    String
  title     String
  courseId  String?
  lessonId  String?
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt
  messages  ChatMessage[]
  @@index([userId, updatedAt])
  @@map("conversations")
}
```

- `ChatMessage` thêm `conversationId` (bắt buộc, `onDelete: Cascade`). Migration chuyển dữ liệu cũ: mỗi user có tin nhắn được tạo một cuộc hội thoại "Hội thoại trước đây" chứa toàn bộ tin nhắn cũ.
- API: `GET /api/ai/conversations` (mới nhất trước), `POST`, `PATCH /:id` (đổi tên), `DELETE /:id`, `GET /:id/messages`. Mọi endpoint chỉ thấy hội thoại của chính mình; của người khác trả `404`.
- `POST /api/ai/chat` nhận thêm `conversationId`; không có thì tạo mới, tiêu đề = 60 ký tự đầu của câu hỏi.
- Ngữ cảnh 10 tin gần nhất (`HISTORY_TURNS`) lấy trong cùng cuộc hội thoại.
- `GET/DELETE /api/ai/history` bị bỏ; frontend là nơi gọi duy nhất và được cập nhật cùng lúc.
- UI `/ai-assistant`: sidebar danh sách hội thoại (trên mobile là drawer), tạo mới, đổi tên, xoá có xác nhận.

### 7.9 `ai-streaming`

- Endpoint mới `POST /api/ai/chat/stream`, cùng body với `/chat`, trả `text/event-stream`. `/chat` giữ nguyên để tương thích và cho offline test.
- Sự kiện:

| Event | Data | Khi nào |
| ----- | ---- | ------- |
| `conversation` | `{ id, title }` | Đầu tiên |
| `tool` | `{ name }` | Mỗi lần agent gọi tool |
| `delta` | `{ text }` | Mỗi mẩu câu trả lời |
| `done` | `{ messageId, sources, tools, learningPath, provider }` | Sau khi lưu DB |
| `error` | `{ message }` | Lỗi; sau đó đóng stream |

- `llm.js` thêm `chatCompletionStream({ messages, tools })`: gửi `stream: true`, đọc từng dòng `data:`, gom `tool_calls` từ các delta. Mỗi vòng tool là một request stream: vòng nào kết thúc bằng `tool_calls` thì chạy tool rồi sang vòng tiếp, vòng nào là câu trả lời thì delta đã được đẩy thẳng tới client.
- Provider không hỗ trợ stream hoặc stream lỗi trước khi có delta: dùng lại `chatCompletion` và gửi cả câu trả lời trong một `delta`. Offline mode cũng gửi một `delta`.
- Header `Cache-Control: no-cache`, `X-Accel-Buffering: no`; gửi comment `: ping` mỗi 15 giây.
- Client ngắt kết nối (bấm Dừng, đóng tab): huỷ request LLM bằng `AbortController`, lưu phần đã sinh với `meta.truncated = true`.
- Frontend: `lib/stream.ts` đọc SSE từ `fetch` (vì `EventSource` không gửi được POST và header). `TutorChat` hiện chữ chạy dần, hiện "Đang tra cứu tài liệu..." khi có event `tool`, nút Dừng, nguồn trích dẫn `[n]` hiện khi `done`.

```mermaid
sequenceDiagram
    participant C as TutorChat
    participant A as API
    participant L as LLM
    C->>A: POST /api/ai/chat/stream
    A-->>C: event: conversation
    A->>L: stream, có danh sách tool
    L-->>A: tool_calls search_knowledge
    A-->>C: event: tool
    A->>A: retrieve() có lọc quyền
    A->>L: stream, kèm kết quả tool
    L-->>A: từng token
    A-->>C: event: delta (nhiều lần)
    A->>A: Lưu ChatMessage
    A-->>C: event: done
```

### 7.10 `ai-lesson-widget`

- `TutorWidget` trong `LessonPage`: nút nổi góc phải dưới, mở panel chat (desktop: panel bên phải 400px; mobile: toàn màn hình). Dùng lại `TutorChat`.
- Mỗi cặp (học viên, bài học) có một cuộc hội thoại riêng gắn `courseId`, `lessonId`; mở widget lần sau thấy lại tin nhắn cũ.
- Server chỉ nhận `lessonId` khi `canViewLesson` đúng, không thì `403`. System prompt có thêm tiêu đề bài học và tóm tắt nội dung bài (tối đa 2000 ký tự); `search_knowledge` mặc định lọc theo khoá học đang xem.
- Gợi ý nhanh: "Tóm tắt bài này", "Giải thích lại đơn giản hơn", "Cho tôi 3 câu hỏi ôn tập".
- Nhấn `Esc` đóng panel, focus trở về nút mở; panel có `role="dialog"` và `aria-label`.

## 8. Code style

Theo đúng cách code V1 đang viết. Ví dụ chuẩn cho route mới:

```js
quizRouter.post(
  '/:id/quiz/attempts',
  requireAuth,
  validateBody(quizAttemptSchema),
  async (req, res, next) => {
    try {
      return res.status(201).json(await quizService.submit(req.user, req.params.id, req.body.answers));
    } catch (error) {
      return next(error);
    }
  },
);
```

Quy ước:

- Route mỏng: validate, gọi service, trả JSON. Logic ở `services/`, hàm thuần ở `lib/`.
- Lỗi nghiệp vụ dùng cơ chế của `error.middleware.js` hiện có, thông báo `{ message }`.
- Mọi query danh sách có `select` hẹp và `take`; không N+1.
- SQL thô chỉ qua `$queryRaw` có tham số, không ghép chuỗi.
- Frontend: TanStack Query cho dữ liệu server, `api` trong `src/lib/api.ts` cho request, `apiError()` để hiện lỗi, component UI có sẵn trong `components/ui`.
- Comment code bằng tiếng Anh, chỉ giải thích lý do. Chuỗi giao diện theo ngôn ngữ hiện có của trang.
- Commit theo Conventional Commits, scope là module id: `feat(quiz): grade attempts on the server`.

## 9. Chiến lược test

| Tầng | Công cụ | Vị trí | Bắt buộc cho |
| ---- | ------- | ------ | ------------ |
| Unit | `node --test` | cạnh file, `*.test.js` | `access.js`, `vnpay.js` (ký và xác minh với vector mẫu VNPay), `quiz.js`, parser stream trong `llm.js`, `text.js` và `planner.js` như V1 |
| API | `supertest` + `node --test` | `backend/src/express/routes/*.test.js` | Quyền truy cập (401, 403, 404) cho mọi endpoint mới, IPN idempotent, quiz không lộ đáp án |
| E2E | Playwright, Chromium | `e2e/tests/` | Các journey dưới đây |

Journey E2E (mỗi journey một file):

1. `auth.spec.ts`: đăng ký, đăng nhập, đăng xuất; học viên vào Studio bị chặn.
2. `learn-free.spec.ts`: học viên ghi danh khoá miễn phí, xem bài text, đánh dấu hoàn thành, dashboard cập nhật tiến độ.
3. `payment.spec.ts`: học viên mở khoá có phí, thấy bài bị khoá, checkout, IPN giả, trang kết quả báo thành công, vào học được.
4. `video.spec.ts`: học viên đã mua phát được video (request 206); gọi link stream không token trả 401.
5. `quiz.spec.ts`: giảng viên soạn quiz trong Studio; học viên làm sai (không đạt), làm lại đúng (đạt), bài được đánh dấu hoàn thành.
6. `ai-chat.spec.ts`: hỏi ở `/ai-assistant`, chữ hiện dần, có nguồn `[1]`; tạo hội thoại thứ hai, chuyển qua lại, đổi tên, xoá.
7. `ai-widget.spec.ts`: mở widget trong bài học, hỏi, đóng rồi mở lại vẫn thấy tin cũ.
8. `ai-access.spec.ts`: học viên chưa mua hỏi về nội dung bài có phí, nguồn trả về không có chunk của bài đó.
9. `ai-offline.spec.ts`: backend không có `LLM_API_KEY`, chat vẫn trả lời bằng offline mode.

Yêu cầu:

- E2E chạy xác định: không gọi mạng ngoài, LLM là fake server, mỗi lần chạy reset DB.
- Selector theo role và text (`getByRole`, `getByLabel`), chỉ dùng `data-testid` khi không còn cách khác.
- Không dùng `waitForTimeout`; chờ theo điều kiện.
- Toàn bộ E2E chạy dưới 5 phút trên CI.
- Không đặt ngưỡng % coverage; thay vào đó mọi nhánh quyền truy cập và mọi luồng tiền đều có test.

## 10. Ranh giới

Luôn làm:

- Kiểm quyền qua `access-policy`, không tự viết lại điều kiện ở chỗ khác.
- Validate body bằng zod ở mọi endpoint mới.
- Chạy `npm test`, build frontend và E2E liên quan trước khi commit.
- Migration Prisma cho mọi thay đổi schema, có chuyển dữ liệu cũ, không xoá dữ liệu người dùng.
- Cập nhật `openapi.js` và README khi thêm hoặc đổi endpoint.

Hỏi trước:

- Thêm dependency ngoài `@playwright/test`.
- Đổi model embedding hoặc kích thước vector.
- Thay đổi schema ngoài các model liệt kê trong spec.
- Đổi cổng thanh toán hoặc thêm hoàn tiền.
- Xoá hoặc đổi hành vi endpoint V1 ngoài `/api/ai/history`.

Không bao giờ:

- Commit secret (`.env`, khoá VNPay thật, khoá LLM).
- Đánh dấu đơn `PAID` dựa vào Return URL.
- Trả `correctIndex` hoặc nội dung bài bị khoá cho client không có quyền.
- Đưa câu hỏi quiz vào knowledge index.
- Tắt, skip hoặc xoá test đang fail để CI xanh.

## 11. Tiêu chí hoàn thành

V2 xong khi tất cả điều sau đúng:

- [ ] CI xanh trên pull request vào `main`: lint, unit, API test, build, 9 journey E2E.
- [ ] Học viên chưa mua không đọc được nội dung bài có phí qua bất kỳ đường nào: API khoá học, link video, quiz, AI chat (có test cho từng đường).
- [ ] Thanh toán VNPay sandbox thật thành công một lần bằng tay, ghi lại trong PR; IPN gọi lặp không tạo ghi danh trùng.
- [ ] Quiz: server chấm, đạt >= 70% thì bài hoàn thành và tiến độ khoá tăng.
- [ ] AI chat: chữ đầu tiên hiện trong dưới 2 giây với fake LLM; bấm Dừng thì request LLM bị huỷ và phần đã sinh được lưu.
- [ ] Nhiều hội thoại: tin nhắn cũ của V1 vẫn còn sau migration, nằm trong "Hội thoại trước đây".
- [ ] Widget dùng được bằng bàn phím và trên màn hình 375px.
- [ ] `retrieve()` không còn tải toàn bộ chunk; với 20k chunk seed giả, p95 dưới 300ms trên máy dev.
- [ ] Offline mode (không có `LLM_API_KEY`) vẫn chạy được chat, streaming, widget.
- [ ] README cập nhật: lệnh mới, biến môi trường VNPay, cách chạy E2E, giới hạn còn lại.

## 12. Ngoài phạm vi (để sau)

- Hoàn tiền, mã giảm giá, hoá đơn: chưa cần cho MVP bán khoá học.
- Stripe hoặc cổng khác: chọn một cổng trước (VNPay).
- Giới hạn số tin nhắn AI mỗi ngày (rate limit, chi phí): cần quyết định chính sách giá trước.
- Bảo vệ video YouTube, DRM, HLS: cần dịch vụ video riêng.
- Job queue cho re-index khi chạy nhiều instance: V2 vẫn một tiến trình API.
- Redis trong `docker-compose.yml` hiện không dùng: để nguyên, xem lại khi có cache hoặc queue.
- Chuyển backend sang TypeScript hoặc NestJS.
- Chứng chỉ hoàn thành khoá học, thông báo email.

## 13. Quyết định đã chốt

1. Cổng thanh toán: VNPay sandbox.
2. `Course.price` là VND; seed đổi sang 199000, 299000, 399000.
3. Model embedding: giữ `vector(1536)` theo `text-embedding-3-small` (mặc định của `.env.example`).
4. Ngưỡng đạt quiz: 70% cố định cho mọi bài.
5. Giữ trang `/ai-assistant` (có sidebar hội thoại) song song với widget trong bài học.
