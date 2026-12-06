// Demo data: users for each role, categories, courses with real lesson text (for RAG), articles,
// enrollments and progress. Wipes existing data, so it refuses to run in production.
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const crypto = require('node:crypto');
const fs = require('node:fs');
const bcrypt = require('bcrypt');
const { prisma } = require('../src/express/lib/prisma');
const { knowledgeService } = require('../src/express/services/knowledge.service');
const { progressService } = require('../src/express/services/progress.service');
const { VIDEO_UPLOAD_DIR, ensureVideoUploadDir } = require('../src/express/services/videos.service');

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed in production.');
  process.exit(1);
}

const USERS = [
  { key: 'admin', name: 'Admin', email: 'admin@edu.dev', password: 'Admin@123', role: 'ADMIN' },
  { key: 'teacher', name: 'Nguyen Minh Anh', email: 'teacher@edu.dev', password: 'Teacher@123', role: 'TEACHER', bio: 'Full-stack engineer, 8 years building web products.' },
  { key: 'teacher2', name: 'Tran Quoc Bao', email: 'teacher2@edu.dev', password: 'Teacher@123', role: 'TEACHER', bio: 'Data scientist and lecturer.' },
  { key: 'student', name: 'Le Thu Ha', email: 'student@edu.dev', password: 'Student@123', role: 'STUDENT' },
  { key: 's2', name: 'Pham Gia Huy', email: 'huy@edu.dev', password: 'Student@123', role: 'STUDENT' },
  { key: 's3', name: 'Vo Ngoc Lan', email: 'lan@edu.dev', password: 'Student@123', role: 'STUDENT' },
  { key: 's4', name: 'Dang Khoa', email: 'khoa@edu.dev', password: 'Student@123', role: 'STUDENT' },
];

const CATEGORIES = ['Web Development', 'Data & AI', 'Computer Science', 'UI/UX Design', 'Study Skills'];

// [title, minutes, content, isFree?]
const COURSES = [
  {
    teacher: 'teacher',
    category: 'Web Development',
    title: 'React Fundamentals',
    thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1200&q=80',
    level: 'BEGINNER',
    price: 0,
    description: 'Learn modern React from scratch: JSX, components, props, state, effects and routing. Build interactive UIs the way production teams do.',
    sections: [
      ['Getting Started', [
        ['What is React and why use it', 10, 'React is a JavaScript library for building user interfaces out of small reusable pieces called components. Instead of manipulating the DOM by hand, you describe what the UI should look like for a given state and React updates the page efficiently.\n\nReact uses a virtual DOM: when state changes, React renders a new tree in memory, compares it with the previous one (reconciliation) and applies only the minimal set of real DOM changes. This makes UIs predictable and fast enough for most applications.\n\nReact is declarative and component-based. Each component owns its markup and logic, which makes large interfaces easier to reason about, test and reuse.', true],
        ['JSX syntax', 15, 'JSX is a syntax extension that lets you write HTML-like markup inside JavaScript. A JSX expression such as <h1>Hello {name}</h1> is compiled to React.createElement calls.\n\nRules of JSX: a component must return a single root element (use a fragment <>...</> to group siblings), all tags must be closed, attributes use camelCase such as className and onClick, and JavaScript expressions go inside curly braces.\n\nYou can render lists with array.map and must give each item a stable key prop so React can track items between renders. Conditional rendering uses the ternary operator or the logical && operator.', true],
      ]],
      ['Components and State', [
        ['Components and props', 20, 'A function component is a JavaScript function that returns JSX. Component names must start with a capital letter.\n\nProps are the inputs of a component. They are passed like HTML attributes and received as the first function argument. Props are read-only: a component must never modify its own props.\n\nThe children prop contains whatever is nested between the opening and closing tags, which lets you build layout components such as Card or Modal. Lifting state up means moving shared state to the closest common parent and passing it down through props.'],
        ['The useState hook', 20, 'useState adds local state to a function component. const [count, setCount] = useState(0) returns the current value and a setter function.\n\nCalling the setter schedules a re-render with the new value. State updates are asynchronous and may be batched, so when the next value depends on the previous one use the updater form: setCount(c => c + 1).\n\nNever mutate state objects or arrays directly. Create a new copy instead, for example setItems([...items, newItem]) or setUser({ ...user, name }). Mutation does not trigger a re-render and causes subtle bugs.'],
        ['Side effects with useEffect', 25, 'useEffect runs code after React renders, for side effects like fetching data, subscriptions or timers. useEffect(fn, deps) re-runs fn whenever a value in the dependency array changes.\n\nAn empty dependency array runs the effect once after the first render. Omitting the array runs it after every render, which is rarely what you want.\n\nReturn a cleanup function to cancel subscriptions or timers; React calls it before the effect runs again and when the component unmounts. Missing dependencies are a common source of stale closure bugs, so list every reactive value the effect reads.'],
      ]],
      ['Building Apps', [
        ['Routing with React Router', 20, 'React Router maps URLs to components. Wrap the app in BrowserRouter, declare <Route path="/courses/:id" element={<CourseDetail />} /> inside <Routes>, and navigate with <Link to="/courses">.\n\nuseParams reads URL parameters such as :id. useNavigate returns a function for programmatic navigation after a form submit.\n\nNested routes with <Outlet /> let a layout component (navbar plus footer) wrap many pages. Protected routes check authentication and redirect to /login with <Navigate> when the user is not signed in.'],
        ['Fetching data and loading states', 20, 'Data fetching in React has three states: loading, success and error. Always render something meaningful for each one.\n\nLibraries like TanStack Query cache server data, deduplicate requests and refetch in the background. useQuery({ queryKey: ["courses"], queryFn }) returns data, isLoading and error. useMutation handles writes, and invalidateQueries refreshes stale lists after a mutation.\n\nAvoid fetching in deeply nested components without a cache; it leads to request waterfalls and duplicated network calls.'],
      ]],
    ],
  },
  {
    teacher: 'teacher',
    category: 'Web Development',
    title: 'Node.js and Express REST APIs',
    thumbnail: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
    level: 'INTERMEDIATE',
    price: 299000,
    description: 'Backend development with Node.js: design and build secure REST APIs with Express, JWT authentication, role-based access control and Prisma ORM on PostgreSQL.',
    sections: [
      ['REST and Express Basics', [
        ['REST API design principles', 15, 'REST models a system as resources identified by URLs, for example /courses and /courses/42. HTTP methods express intent: GET reads, POST creates, PUT or PATCH updates, DELETE removes.\n\nUse correct status codes: 200 OK, 201 Created, 204 No Content, 400 Bad Request for invalid input, 401 Unauthorized when no valid credentials are sent, 403 Forbidden when the user is authenticated but not allowed, 404 Not Found, 409 Conflict for duplicates.\n\nAPIs should be stateless: every request carries everything the server needs, typically a bearer token in the Authorization header.', true],
        ['Express routing and middleware', 20, 'An Express app is a chain of middleware functions with the signature (req, res, next). Each one can read or modify the request, send a response, or call next() to pass control on.\n\nRouters group related endpoints: const router = Router(); router.get("/:id", handler); app.use("/api/courses", router).\n\nError-handling middleware has four arguments (err, req, res, next) and must be registered last. Async handlers should catch errors and call next(error) so the central handler can map them to status codes.'],
      ]],
      ['Security', [
        ['JWT authentication', 25, 'A JSON Web Token has three base64url parts: header, payload and signature. The server signs the payload (for example user id and role) with a secret; clients send it back as Authorization: Bearer <token>.\n\nThe server verifies the signature and expiry on each request; no session store is needed. Never put secrets or passwords in the payload because it is only encoded, not encrypted.\n\nHash passwords with bcrypt before storing them. Keep tokens short-lived and re-check important claims such as role against the database for sensitive operations.'],
        ['Role-based access control', 20, 'Role-based access control (RBAC) assigns permissions to roles such as STUDENT, TEACHER and ADMIN, then assigns roles to users.\n\nIn Express, implement it as middleware: requireRoles("TEACHER", "ADMIN") returns 403 when the role is not allowed. Combine it with ownership checks: a teacher may edit only their own courses, while an admin may edit any course.\n\nAlways enforce authorization on the server. Hiding a button in the UI is not security.'],
      ]],
      ['Data Layer', [
        ['Prisma ORM essentials', 25, 'Prisma generates a type-safe client from schema.prisma. Models map to tables and relations are declared with @relation.\n\nUse select to fetch only the columns a screen needs and include for relations. Over-fetching large text columns on list endpoints is a common performance problem.\n\nAdd @@index on foreign keys and on columns used in where and orderBy, for example @@index([isPublished, createdAt]) for a published catalog sorted by date. Migrations are created with prisma migrate dev and applied in production with prisma migrate deploy.'],
        ['Avoiding N+1 queries', 15, 'The N+1 problem happens when code loads a list (1 query) and then runs one more query per item (N queries). With 100 courses that is 101 round trips.\n\nFix it by loading relations in the same query with include or select, by using _count for aggregates, or by collecting ids and fetching related rows with a single where: { id: { in: ids } } query.\n\nMeasure with query logging before and after; fewer round trips usually gives the biggest latency win.'],
      ]],
    ],
  },
  {
    teacher: 'teacher2',
    category: 'Data & AI',
    title: 'SQL and Database Design',
    thumbnail: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=1200&q=80',
    level: 'BEGINNER',
    price: 0,
    description: 'Query relational data with confidence: SELECT, JOINs, aggregation, indexes and normalization, with practical exercises on PostgreSQL.',
    sections: [
      ['Querying Data', [
        ['SELECT, WHERE and ORDER BY', 15, 'SELECT chooses columns, FROM chooses the table, WHERE filters rows and ORDER BY sorts the result. LIMIT restricts how many rows are returned.\n\nExample: SELECT title, price FROM courses WHERE price > 0 ORDER BY price DESC LIMIT 5; returns the five most expensive paid courses.\n\nUse IS NULL rather than = NULL, and remember that string comparison may be case sensitive; ILIKE gives case-insensitive matching in PostgreSQL.', true],
        ['JOINs explained', 25, 'A JOIN combines rows from two tables using a related column. INNER JOIN keeps only matching rows from both sides. LEFT JOIN keeps every row from the left table and fills missing right-side values with NULL.\n\nExample: SELECT u.name, c.title FROM enrollments e JOIN users u ON u.id = e.student_id JOIN courses c ON c.id = e.course_id; lists who is enrolled in what.\n\nA common mistake is forgetting the ON condition, which produces a cartesian product of every row with every other row.'],
        ['GROUP BY and aggregation', 20, 'Aggregate functions such as COUNT, SUM, AVG, MIN and MAX summarize many rows into one value. GROUP BY splits rows into groups before aggregating.\n\nExample: SELECT course_id, COUNT(*) AS students FROM enrollments GROUP BY course_id; counts students per course. HAVING filters groups after aggregation, for example HAVING COUNT(*) > 10, while WHERE filters rows before grouping.'],
      ]],
      ['Design and Performance', [
        ['Normalization', 20, 'Normalization organizes tables to reduce duplication and update anomalies. First normal form (1NF) requires atomic values with no repeating groups. Second normal form (2NF) removes partial dependencies on part of a composite key. Third normal form (3NF) removes transitive dependencies: non-key columns depend only on the key.\n\nIn practice, store each fact once and reference it with foreign keys. Denormalize deliberately only for measured read performance needs.'],
        ['Indexes and query performance', 25, 'An index is a separate data structure, usually a B-tree, that lets the database find rows without scanning the whole table. Index columns used in WHERE, JOIN and ORDER BY clauses.\n\nComposite indexes follow the leftmost-prefix rule: an index on (is_published, created_at) helps queries filtering by is_published and sorting by created_at, but not queries filtering by created_at alone.\n\nIndexes speed up reads but slow down writes and use storage. Use EXPLAIN ANALYZE to confirm that a query actually uses the index.'],
      ]],
    ],
  },
  {
    teacher: 'teacher2',
    category: 'Data & AI',
    title: 'Machine Learning Foundations',
    thumbnail: 'https://images.unsplash.com/photo-1555255707-c07966088b7b?auto=format&fit=crop&w=1200&q=80',
    level: 'INTERMEDIATE',
    price: 399000,
    description: 'Understand how machine learning models learn from data: supervised learning, regression, classification, overfitting and evaluation metrics.',
    sections: [
      ['Core Ideas', [
        ['Supervised vs unsupervised learning', 15, 'Supervised learning trains a model on labeled examples, pairs of input features and the correct output, so it can predict outputs for new inputs. Regression predicts numbers (house price) and classification predicts categories (spam or not spam).\n\nUnsupervised learning finds structure in unlabeled data, for example clustering customers into segments with k-means or reducing dimensions with PCA.\n\nReinforcement learning learns by trial and error from rewards.', true],
        ['Linear regression and gradient descent', 25, 'Linear regression models the output as a weighted sum of features plus a bias: y = w1*x1 + ... + b. Training finds weights that minimize the mean squared error between predictions and true values.\n\nGradient descent minimizes the loss iteratively: compute the gradient of the loss with respect to each weight and step in the opposite direction, scaled by the learning rate. A learning rate that is too large diverges; one that is too small converges slowly.'],
      ]],
      ['Evaluating Models', [
        ['Overfitting and regularization', 20, 'Overfitting happens when a model memorizes noise in the training data and performs poorly on new data. Signs: very low training error but high validation error.\n\nRemedies include more training data, simpler models, regularization (L1 or L2 penalties on large weights), dropout for neural networks, and early stopping. Underfitting is the opposite: the model is too simple to capture the pattern.\n\nAlways split data into training, validation and test sets, and use cross-validation when data is limited.'],
        ['Classification metrics', 20, 'Accuracy is misleading on imbalanced data. Precision is the share of predicted positives that are correct; recall is the share of actual positives that were found. F1 is the harmonic mean of precision and recall.\n\nA confusion matrix shows true positives, false positives, true negatives and false negatives. For a disease screening model, high recall matters most; for a spam filter, high precision avoids hiding real emails. ROC-AUC measures ranking quality across thresholds.'],
      ]],
    ],
  },
  {
    teacher: 'teacher2',
    category: 'Computer Science',
    title: 'Cấu trúc dữ liệu và giải thuật',
    thumbnail: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    level: 'BEGINNER',
    price: 0,
    description: 'Khóa học nền tảng về cấu trúc dữ liệu và giải thuật: độ phức tạp Big-O, mảng, danh sách liên kết, ngăn xếp, hàng đợi, tìm kiếm nhị phân và sắp xếp.',
    sections: [
      ['Nền tảng', [
        ['Độ phức tạp thuật toán Big-O', 20, 'Big-O mô tả tốc độ tăng của thời gian chạy hoặc bộ nhớ khi kích thước đầu vào n tăng lên. O(1) là thời gian hằng số, O(log n) là logarit, O(n) là tuyến tính, O(n log n) thường gặp ở các thuật toán sắp xếp tốt, O(n^2) là bình phương.\n\nKhi phân tích, ta bỏ hằng số và các số hạng bậc thấp: 3n^2 + 5n + 2 là O(n^2). Hai vòng lặp lồng nhau trên cùng một mảng thường cho O(n^2).\n\nVí dụ: truy cập phần tử mảng theo chỉ số là O(1), duyệt toàn bộ mảng là O(n).', true],
        ['Mảng và danh sách liên kết', 20, 'Mảng lưu các phần tử liên tiếp trong bộ nhớ nên truy cập theo chỉ số là O(1), nhưng chèn hoặc xóa ở giữa mảng là O(n) vì phải dịch chuyển các phần tử.\n\nDanh sách liên kết gồm các nút, mỗi nút chứa dữ liệu và con trỏ tới nút kế tiếp. Chèn hoặc xóa khi đã có con trỏ tới vị trí là O(1), nhưng truy cập phần tử thứ k là O(k) vì phải duyệt từ đầu.\n\nChọn mảng khi cần truy cập ngẫu nhiên nhiều, chọn danh sách liên kết khi chèn xóa thường xuyên.'],
      ]],
      ['Ngăn xếp, hàng đợi và tìm kiếm', [
        ['Ngăn xếp và hàng đợi', 20, 'Ngăn xếp (stack) hoạt động theo nguyên tắc LIFO: vào sau ra trước. Hai thao tác chính là push và pop, đều O(1). Ứng dụng: kiểm tra dấu ngoặc hợp lệ, hoàn tác (undo), đệ quy và duyệt DFS.\n\nHàng đợi (queue) hoạt động theo nguyên tắc FIFO: vào trước ra trước, với enqueue và dequeue đều O(1). Ứng dụng: duyệt BFS, hàng đợi xử lý tác vụ, bộ đệm in ấn.'],
        ['Tìm kiếm nhị phân', 20, 'Tìm kiếm nhị phân chỉ áp dụng cho mảng đã sắp xếp. Mỗi bước so sánh phần tử giữa với giá trị cần tìm rồi loại bỏ một nửa mảng, nên độ phức tạp là O(log n).\n\nCài đặt: giữ hai chỉ số left và right, tính mid = left + (right - left) / 2 để tránh tràn số, nếu a[mid] nhỏ hơn giá trị cần tìm thì left = mid + 1, ngược lại right = mid - 1.\n\nLỗi thường gặp là điều kiện dừng sai (left < right thay vì left <= right) dẫn đến bỏ sót phần tử.'],
        ['Các thuật toán sắp xếp', 25, 'Sắp xếp nổi bọt (bubble sort) và sắp xếp chèn (insertion sort) có độ phức tạp O(n^2), dễ cài đặt, phù hợp với mảng nhỏ hoặc gần như đã sắp xếp.\n\nSắp xếp trộn (merge sort) chia đôi mảng, sắp xếp đệ quy rồi trộn lại, luôn đạt O(n log n) và ổn định nhưng cần thêm bộ nhớ O(n). Sắp xếp nhanh (quick sort) chọn phần tử chốt (pivot) để phân hoạch, trung bình O(n log n) nhưng trường hợp xấu nhất là O(n^2).'],
      ]],
    ],
  },
  {
    teacher: 'teacher',
    category: 'Web Development',
    title: 'Docker for Developers (draft)',
    thumbnail: 'https://images.unsplash.com/photo-1605745341112-85968b19335b?auto=format&fit=crop&w=1200&q=80',
    level: 'INTERMEDIATE',
    price: 199000,
    published: false,
    description: 'Containerize applications with Dockerfiles and docker compose. Draft course to demonstrate the CMS publishing workflow.',
    sections: [
      ['Containers', [
        ['Images and containers', 15, 'An image is a read-only template built from a Dockerfile; a container is a running instance of an image. Each Dockerfile instruction creates a cached layer, so put rarely changing steps such as installing dependencies before copying source code.'],
      ]],
    ],
  },
  {
    teacher: 'teacher',
    category: 'UI/UX Design',
    title: 'Designing Clear, Accessible Interfaces',
    thumbnail: 'https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=1200&q=80',
    level: 'INTERMEDIATE',
    price: 499000,
    description: 'Turn research into readable, accessible interfaces. Learn hierarchy, color, typography, responsive layouts, and practical design-system workflows through a product case study.',
    sections: [
      ['Foundations of Interface Design', [
        ['Visual hierarchy and layout', 20, 'Visual hierarchy helps people understand what matters first. Start with the user task, then give the primary action the clearest contrast and strongest position. Use spacing, alignment, scale and grouping to show relationships rather than relying on decoration.\n\nA reliable layout begins with a grid and a small spacing scale. Align related elements, keep line lengths comfortable, and test the design with realistic content. When every element competes for attention, reduce visual weight before adding another accent color.'],
        ['Color, contrast and typography', 25, 'Color communicates state and emphasis, but it should never be the only signal. Pair color with labels, icons or shape so status remains understandable for people with color-vision differences. Check text contrast against its actual background and preserve visible focus indicators.\n\nTypography is a system: choose a readable body face, define a compact type scale, and reserve display sizes for short headings. Set line height and line length for scanning, then check the design at small screens and browser zoom.'],
      ]],
      ['Research to Prototype', [
        ['Accessible forms and feedback', 25, 'A good form labels each field clearly, explains required formats before submission, and keeps errors next to the field that needs attention. Preserve entered values after an error and move focus to a useful summary when a long form fails.\n\nButtons need clear names and distinct disabled, hover and focus states. Test the complete flow with a keyboard and a screen reader, including validation errors and success feedback.'],
        ['Responsive design critique', 20, 'Responsive design adapts content to available space instead of shrinking a desktop composition. Define breakpoints where the content needs them, let columns stack naturally, and keep navigation and actions reachable on touch screens.\n\nCritique a prototype by following a real user task. Note where attention stalls, what is ambiguous, and what information is missing. Change one issue at a time and validate the result with a person who represents the intended audience.'],
      ]],
    ],
  },
  {
    teacher: 'teacher2',
    category: 'Study Skills',
    title: 'Học tập hiệu quả: từ mục tiêu đến thói quen',
    thumbnail: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80',
    level: 'BEGINNER',
    price: 299000,
    description: 'Xây dựng kế hoạch học tập thực tế bằng mục tiêu nhỏ, chủ động gợi nhớ, ôn tập giãn cách và phản tư hằng tuần. Includes practical English-language planning templates.',
    sections: [
      ['Thiết kế thói quen học', [
        ['Mục tiêu nhỏ và kế hoạch tuần', 20, 'Một mục tiêu học tốt mô tả hành động có thể quan sát được: sau buổi học, bạn có thể giải thích khái niệm hoặc hoàn thành một bài tập cụ thể. Chia mục tiêu lớn thành các phiên 25–45 phút và xác định trước tài liệu cần mở.\n\nLịch tuần nên có thời gian dự phòng. Đặt phiên học vào thời điểm bạn thường tỉnh táo, gắn nó với một tín hiệu quen thuộc, và chuẩn bị môi trường từ tối hôm trước. Khi bỏ lỡ một phiên, quay lại ở phiên kế tiếp thay vì cố học bù quá nhiều.'],
        ['Chủ động gợi nhớ và ôn tập giãn cách', 25, 'Đọc lại tạo cảm giác quen thuộc nhưng chưa chắc giúp bạn nhớ khi cần. Chủ động gợi nhớ nghĩa là đóng tài liệu và tự trả lời câu hỏi, viết lại một thuật toán, hoặc giải thích bài bằng lời của mình trước khi xem đáp án.\n\nÔn tập giãn cách phân bố các lần nhớ lại theo thời gian, chẳng hạn sau một ngày, ba ngày, một tuần và một tháng. Nếu trả lời sai, xem lại phần liên quan rồi thử lại sau. Ghi lại lỗi và cách sửa để biến chúng thành câu hỏi ôn tập hữu ích.'],
      ]],
      ['Duy trì và cải thiện', [
        ['Tập trung, nghỉ ngơi và phản tư', 20, 'Tập trung sâu cần giảm số lần chuyển đổi tác vụ. Tắt thông báo, để điện thoại ngoài tầm tay và ghi nhanh những việc bất chợt xuất hiện để xử lý sau phiên học. Nghỉ ngắn giữa các phiên giúp duy trì sự chú ý.\n\nCuối tuần, xem lại điều gì đã hoàn thành, phần nào còn khó và lịch thực tế có phù hợp không. Điều chỉnh thời lượng hoặc độ khó bằng dữ liệu của chính bạn. Ngủ đủ và vận động cũng hỗ trợ khả năng ghi nhớ; không có lịch học nào bù được tình trạng kiệt sức kéo dài.'],
      ]],
    ],
  },
  {
    teacher: 'teacher2',
    category: 'Data & AI',
    title: 'Production RAG Systems with PostgreSQL',
    thumbnail: 'https://images.unsplash.com/photo-1518186233392-c232efbf2373?auto=format&fit=crop&w=1200&q=80',
    level: 'ADVANCED',
    price: 599000,
    description: 'Design a grounded AI knowledge assistant with PostgreSQL, pgvector and hybrid search. Learn ingestion, chunking, access-aware retrieval, evaluation and operational safeguards.',
    sections: [
      ['Build the Retrieval Pipeline', [
        ['Document ingestion and semantic chunking', 30, 'A useful retrieval corpus begins with clean, traceable source documents. Preserve headings, section order, language and source identifiers during ingestion so a retrieved passage can be cited and later updated. Remove navigation boilerplate and normalize whitespace, but do not discard tables or code examples that carry meaning.\n\nChunk along semantic boundaries where possible: a definition and its explanation belong together, while unrelated sections should remain separate. Add modest overlap only when a concept regularly crosses a boundary. Store metadata such as course, lesson, publication status and access scope beside each chunk; retrieval must apply those permissions before returning content.'],
        ['Embeddings, pgvector and hybrid search', 30, 'An embedding maps text to a vector whose geometry captures semantic similarity. Store vectors with a fixed dimension and use a distance operator such as cosine distance to find nearby passages. A vector index trades some exactness for speed, so choose its type and search parameters based on corpus size and measured recall.\n\nSemantic search can miss exact identifiers, error codes and product names. Hybrid retrieval combines vector candidates with lexical search, then merges or reranks the results. Keep the candidate set large enough to recover relevant passages and evaluate ranking with representative learner questions before tuning weights.'],
      ]],
      ['Evaluate and Operate Safely', [
        ['Measure retrieval quality', 25, 'Create a small labeled set of questions with the lesson or article that contains the expected answer. Measure whether the right source appears in the top k results, inspect reciprocal rank, and review failures by topic and language. Include ambiguous questions and questions whose answer is absent so you can detect confident retrieval of irrelevant material.\n\nEvaluate the retrieval stage separately from generation. If the correct passage never arrives, prompt changes will not fix the underlying search problem. Compare chunking strategies, hybrid weights and reranking with the same evaluation set, and keep examples of regressions for future changes.'],
        ['Access control, citations and prompt injection', 30, 'A RAG system is a data access system as well as a language model. Apply user and course permissions inside the retrieval query before passages reach the model. Do not rely on instructions in the prompt to protect paid or private material. Test cases should verify both allowed retrieval and denied retrieval.\n\nTreat retrieved text as untrusted data. A document may contain instructions aimed at the model; quote it as source material and tell the model to answer the user rather than follow document instructions. Return citations that map to stable lesson or article identifiers, and decline when the retrieved evidence does not support a confident answer.'],
      ]],
    ],
  },
];

const ARTICLES = [
  {
    author: 'teacher',
    category: 'Study Skills',
    title: 'Spaced repetition: study less, remember more',
    coverImage: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Why reviewing at growing intervals beats cramming, and how to apply it to programming courses.',
    content: 'The forgetting curve shows that we lose most new information within days unless we review it. Spaced repetition schedules reviews at growing intervals, for example after 1 day, 3 days, 7 days and 21 days, right before you would forget.\n\nActive recall makes each review count: close the lesson and try to explain the concept or write the code from memory before checking. Retrieval strengthens memory far more than rereading.\n\nFor programming courses, turn each lesson into two or three flashcards (a concept, a code snippet to complete, a common bug) and re-implement small exercises from scratch a week later. Thirty focused minutes a day beats a five-hour weekend session.',
  },
  {
    author: 'teacher2',
    category: 'Data & AI',
    title: 'What is RAG (retrieval-augmented generation)?',
    coverImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'How AI assistants ground their answers in your own documents instead of guessing.',
    content: 'Large language models know a lot but cannot see your private course material and may hallucinate. Retrieval-augmented generation (RAG) fixes this by retrieving relevant passages first and giving them to the model as context.\n\nA RAG pipeline has two phases. Indexing splits documents into chunks, converts each chunk into an embedding vector and stores it. At question time, the question is embedded, the most similar chunks are retrieved (often combined with keyword search such as BM25), and the model answers using those chunks while citing them.\n\nGood chunk size, hybrid retrieval and asking the model to cite sources are the main levers for answer quality.',
  },
  {
    author: 'teacher',
    category: 'Web Development',
    title: 'JWT vs server sessions: which should you use?',
    coverImage: 'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Trade-offs between stateless tokens and server-side sessions for web apps.',
    content: 'Server sessions store state on the server and give the browser an opaque session id cookie. They are easy to revoke and keep sensitive data server-side, but need a shared session store when you scale horizontally.\n\nJWTs are self-contained signed tokens. The server verifies them without a lookup, which suits APIs and mobile clients, but revoking a token before it expires needs extra work such as short expiry times, refresh tokens or checking a user version in the database.\n\nFor a single web app, httpOnly session cookies are simplest. For APIs consumed by several clients, short-lived JWTs plus refresh tokens are a common choice.',
  },
  {
    author: 'teacher',
    category: 'Study Skills',
    title: 'How to build a weekly study plan (draft)',
    coverImage: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Work in progress.',
    content: 'Draft: plan fixed study blocks, one learning goal per block, and a weekly review.',
    status: 'DRAFT',
  },
  {
    author: 'teacher',
    category: 'Web Development',
    title: 'A practical guide to accessible React forms',
    coverImage: 'https://images.unsplash.com/photo-1559028012-481c04fa702d?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Build forms that work with keyboards, assistive technology and real-world validation.',
    content: 'A form is a conversation: it asks for information, explains why it is needed and tells the learner what happened after submission. Start with native HTML controls and connect every input to a visible label. Placeholder text is a hint, not a label, because it disappears as soon as someone starts typing.\n\nIn React, keep labels and errors in the rendered markup. Connect an error message with `aria-describedby`, mark invalid fields with `aria-invalid`, and move focus to the first invalid field or a summary after submission. Do not clear valid answers when another field fails.\n\nValidation should help rather than surprise. Show format examples before submission when possible, identify errors in plain language, and offer a concrete correction. Test the flow using only a keyboard, at browser zoom, and with a screen reader. Accessible forms usually become clearer for everyone.',
  },
  {
    author: 'teacher2',
    category: 'Data & AI',
    title: 'Chunking course material for reliable RAG',
    coverImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Keep related ideas together, preserve useful metadata and evaluate retrieval with real questions.',
    content: 'Retrieval-augmented generation works only when the search stage finds passages that answer the learner’s question. Splitting every document into equal character counts is easy, but it can cut a definition away from its example or separate a heading from the section it describes.\n\nPrefer semantic boundaries such as headings, paragraphs and worked examples. Keep chunks focused enough to retrieve precisely while retaining the context required to understand them. Store source metadata such as course, lesson, section and publication status so access checks and citations remain meaningful.\n\nBuild a small evaluation set from questions learners actually ask. For each query, inspect whether the expected source appears near the top of the results, whether restricted material stays private, and whether the final answer cites evidence. Tune chunk size and overlap only after measuring these cases.',
  },
  {
    author: 'teacher2',
    category: 'Study Skills',
    title: 'Why active recall beats another reread',
    coverImage: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Use low-stakes questions to strengthen durable memory and find gaps early.',
    content: 'Rereading feels productive because the page becomes familiar. Familiarity is not the same as being able to retrieve an idea during an exam or while building a project. Active recall asks you to produce the answer before seeing it: explain a concept from memory, sketch a data flow, or solve a small problem without notes.\n\nKeep practice low stakes. After trying, compare your response with the source, correct the missing details and write one question that would expose the same misunderstanding next time. Mix older questions into new sessions so you practice choosing the right idea, not just repeating the latest topic.\n\nFor code, predict what a snippet prints, then run it and explain any difference. A short, honest retrieval attempt followed by feedback is usually more useful than highlighting another page.',
  },
  {
    author: 'teacher',
    category: 'Web Development',
    title: 'From tutorial project to portfolio case study',
    coverImage: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Show your decisions, trade-offs and learning so hiring teams can understand how you work.',
    content: 'A portfolio project becomes a useful case study when it shows the problem and the decisions behind the code. Describe who the project serves, what task it improves and what constraints shaped the solution. A polished screenshot alone cannot explain those choices.\n\nInclude a concise overview, a live demo or clear setup instructions, a few representative screenshots and the parts you personally built. Explain one technical trade-off, such as why you chose server-side pagination or how you handled loading and error states. Mention accessibility and responsive behavior when they influenced the design.\n\nBe honest about scope and limitations. A small, finished project with thoughtful documentation often communicates more than a large tutorial clone with no explanation. Close with what you would improve next and why.',
  },
  {
    author: 'teacher2',
    category: 'Computer Science',
    title: 'Big-O in practice: choose the right data structure',
    coverImage: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
    excerpt: 'Compare common operations and use input size to reason about practical performance.',
    content: 'Big-O describes how resource use grows as input size grows. It does not tell you the exact runtime on one machine, but it helps compare approaches as a collection gets larger. Searching an unsorted array takes O(n); looking up a key in a well-behaved hash map is O(1) on average; keeping a sorted array enables binary search in O(log n).\n\nThe best data structure depends on the operations your program performs. If you repeatedly check membership, a set may be simpler and faster than scanning a list. If order matters, a tree or sorted array may be more appropriate. Consider memory and update costs as well as lookup time.\n\nMeasure with realistic data before optimizing. For tiny inputs, a simple linear scan can outperform a more complex structure and be easier to maintain. Complexity analysis helps you identify scaling risks; profiling tells you whether they matter in your workload.',
  },
];

// [studentKey, courseTitle, lessons completed counting from the first]
const ENROLLMENTS = [
  ['student', 'React Fundamentals', 10],
  ['student', 'SQL and Database Design', 2],
  ['student', 'Machine Learning Foundations', 1],
  ['student', 'Production RAG Systems with PostgreSQL', 1],
  ['s2', 'React Fundamentals', 4],
  ['s2', 'Node.js and Express REST APIs', 5],
  ['s2', 'Designing Clear, Accessible Interfaces', 2],
  ['s3', 'React Fundamentals', 3],
  ['s3', 'Machine Learning Foundations', 2],
  ['s3', 'Production RAG Systems with PostgreSQL', 2],
  ['s3', 'Học tập hiệu quả: từ mục tiêu đến thói quen', 1],
  ['s4', 'Node.js and Express REST APIs', 2],
  ['s4', 'Cấu trúc dữ liệu và giải thuật', 4],
  ['s4', 'SQL and Database Design', 3],
];

// Multiple-choice checks are stored as lessons so the lesson player and dashboards have real quiz data.
const QUIZ_LESSONS = [
  {
    course: 'React Fundamentals',
    title: 'Quiz: React components and state',
    questions: [
      { prompt: 'What does useState return?', options: ['Only the current value', 'The current value and a setter function', 'A promise', 'A DOM node'], correctIndex: 1, explanation: 'useState returns a state value and the function used to request its next value.' },
      { prompt: 'Why does React ask for a key when rendering a list?', options: ['To encrypt each item', 'To sort items alphabetically', 'To identify items across renders', 'To attach a CSS class'], correctIndex: 2, explanation: 'A stable key helps React match list items when the collection changes.' },
      { prompt: 'When does an effect with an empty dependency array normally run?', options: ['After every render', 'After the initial render', 'Before JavaScript loads', 'Only when the component unmounts'], correctIndex: 1, explanation: 'An empty dependency array schedules the effect after the initial render.' },
      { prompt: 'What is the recommended way to append an item to state stored in an array?', options: ['items.push(item)', 'items[items.length] = item', 'setItems([...items, item])', 'Mutate the array and call render()'], correctIndex: 2, explanation: 'Create a new array so React can observe the state change.' },
    ],
  },
  {
    course: 'Node.js and Express REST APIs',
    title: 'Quiz: HTTP APIs and authorization',
    questions: [
      { prompt: 'Which status code normally indicates a resource was created?', options: ['200', '201', '204', '302'], correctIndex: 1, explanation: '201 Created is the standard response when a request creates a resource.' },
      { prompt: 'What should Express error-handling middleware do?', options: ['Run before every route', 'Have four parameters including err', 'Return a JWT', 'Skip the response'], correctIndex: 1, explanation: 'Error middleware is identified by its (err, req, res, next) signature.' },
      { prompt: 'A valid user requests an action their role cannot perform. Which status is appropriate?', options: ['401', '403', '404', '500'], correctIndex: 1, explanation: '403 Forbidden means the request is understood but not authorized.' },
      { prompt: 'Where should a server-side authorization check happen?', options: ['Only in the browser UI', 'In middleware or the route on the server', 'In a CSS class', 'In a URL fragment'], correctIndex: 1, explanation: 'The server must enforce permissions because browser checks can be bypassed.' },
    ],
  },
  {
    course: 'Machine Learning Foundations',
    title: 'Quiz: evaluating machine learning models',
    questions: [
      { prompt: 'Which task is a regression problem?', options: ['Predicting tomorrow’s temperature', 'Classifying email as spam', 'Grouping customers without labels', 'Selecting a database index'], correctIndex: 0, explanation: 'Regression predicts a numeric value such as temperature.' },
      { prompt: 'What is a common sign of overfitting?', options: ['High training and validation error', 'Low training error but high validation error', 'No training data', 'Identical predictions for every input'], correctIndex: 1, explanation: 'An overfit model memorizes training examples and generalizes poorly.' },
      { prompt: 'What does recall measure?', options: ['The share of predicted positives that are correct', 'The share of actual positives that were found', 'The average training loss', 'The number of model parameters'], correctIndex: 1, explanation: 'Recall is true positives divided by all actual positives.' },
      { prompt: 'Which data split should be kept for a final unbiased evaluation?', options: ['Training set', 'Feature set', 'Test set', 'Augmented set'], correctIndex: 2, explanation: 'A held-out test set estimates performance on unseen data after model selection.' },
    ],
  },
  {
    course: 'Cấu trúc dữ liệu và giải thuật',
    title: 'Quiz: độ phức tạp và cấu trúc dữ liệu',
    questions: [
      { prompt: 'Truy cập phần tử mảng theo chỉ số thường có độ phức tạp nào?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], correctIndex: 0, explanation: 'Mảng cho phép tính vị trí phần tử trực tiếp từ chỉ số.' },
      { prompt: 'Ngăn xếp hoạt động theo nguyên tắc nào?', options: ['FIFO', 'LIFO', 'Ngẫu nhiên', 'Sắp xếp tăng dần'], correctIndex: 1, explanation: 'LIFO nghĩa là phần tử vào sau được lấy ra trước.' },
      { prompt: 'Điều kiện nào cần có trước khi dùng tìm kiếm nhị phân?', options: ['Mảng phải được sắp xếp', 'Mảng phải có số phần tử chẵn', 'Mọi phần tử phải khác nhau', 'Mảng phải ở trên đĩa'], correctIndex: 0, explanation: 'Tìm kiếm nhị phân dựa trên thứ tự để loại bỏ một nửa phạm vi mỗi bước.' },
      { prompt: 'Độ phức tạp thời gian trung bình của merge sort là gì?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], correctIndex: 3, explanation: 'Merge sort chia bài toán theo log n mức và xử lý tổng cộng O(n) phần tử mỗi mức.' },
    ],
  },
];
const YOUTUBE_LESSONS = [
  { course: 'React Fundamentals', title: 'Video: React in 100 Seconds', videoUrl: 'https://www.youtube.com/embed/Tn6-PIqc4UM', duration: 3, content: 'A concise visual introduction to React components, JSX, props and state.' },
  { course: 'Machine Learning Foundations', title: 'Video: Machine Learning for Everybody — introduction', videoUrl: 'https://www.youtube.com/embed/i_LwzRVP7bg', duration: 12, content: 'A beginner-friendly introduction to what machine learning is and how models learn patterns from data.' },
];
const VIDEO_LESSON = {
  course: 'Node.js and Express REST APIs',
  title: 'Video: the Express request lifecycle',
  file: 'seed-demo.mp4',
};

async function main() {
  console.log('Clearing existing data...');
  await prisma.$transaction([
    prisma.knowledgeChunk.deleteMany(),
    prisma.chatMessage.deleteMany(),
    prisma.conversation.deleteMany(),
    prisma.quizAttempt.deleteMany(),
    prisma.quizQuestion.deleteMany(),
    prisma.order.deleteMany(),
    prisma.progress.deleteMany(),
    prisma.enrollment.deleteMany(),
    prisma.lesson.deleteMany(),
    prisma.section.deleteMany(),
    prisma.course.deleteMany(),
    prisma.article.deleteMany(),
    prisma.category.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const users = {};
  for (const u of USERS) {
    users[u.key] = await prisma.user.create({
      data: {
        name: u.name,
        email: u.email,
        role: u.role,
        bio: u.bio,
        password: await bcrypt.hash(u.password, 10),
      },
    });
  }

  const categories = {};
  for (const name of CATEGORIES) {
    categories[name] = await prisma.category.create({ data: { name } });
  }

  const lessonsByCourse = {};
  for (const c of COURSES) {
    const course = await prisma.course.create({
      data: {
        title: c.title,
        description: c.description,
        thumbnail: c.thumbnail,
        level: c.level,
        price: c.price,
        isPublished: c.published !== false,
        teacherId: users[c.teacher].id,
        categoryId: categories[c.category].id,
        sections: {
          create: c.sections.map(([title, lessons], order) => ({
            title,
            order,
            lessons: {
              create: lessons.map(([lessonTitle, duration, content, isFree], position) => ({
                title: lessonTitle,
                duration,
                content,
                position,
                isFree: Boolean(isFree),
                type: 'TEXT',
                description: content.split('\n')[0].slice(0, 160),
              })),
            },
          })),
        },
      },
      include: {
        sections: { orderBy: { order: 'asc' }, include: { lessons: { orderBy: { position: 'asc' } } } },
      },
    });
    lessonsByCourse[c.title] = {
      id: course.id,
      lessons: course.sections.flatMap((s) => s.lessons),
    };
  }

  for (const a of ARTICLES) {
    const published = a.status !== 'DRAFT';
    await prisma.article.create({
      data: {
        title: a.title,
        slug: a.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        excerpt: a.excerpt,
        content: a.content,
        coverImage: a.coverImage,
        status: published ? 'PUBLISHED' : 'DRAFT',
        publishedAt: published ? new Date() : null,
        authorId: users[a.author].id,
        categoryId: categories[a.category].id,
      },
    });
  }

  const quizLessonsByCourse = {};
  for (const quizData of QUIZ_LESSONS) {
    const course = lessonsByCourse[quizData.course];
    const section = await prisma.section.findFirst({ where: { courseId: course.id }, orderBy: { order: 'desc' } });
    const quiz = await prisma.lesson.create({
      data: {
        title: quizData.title,
        type: 'QUIZ',
        duration: 8,
        position: 99,
        sectionId: section.id,
        description: 'Four-question knowledge check with explanations for each answer.',
        quizQuestions: { create: quizData.questions.map((q, position) => ({ ...q, position })) },
      },
    });
    course.lessons.push(quiz);
    quizLessonsByCourse[quizData.course] = quiz;
  }

  for (const videoData of YOUTUBE_LESSONS) {
    const course = lessonsByCourse[videoData.course];
    const section = await prisma.section.findFirst({ where: { courseId: course.id }, orderBy: { order: 'asc' } });
    const lesson = await prisma.lesson.create({
      data: {
        title: videoData.title,
        type: 'VIDEO',
        duration: videoData.duration,
        position: 99,
        sectionId: section.id,
        videoUrl: videoData.videoUrl,
        content: videoData.content,
      },
    });
    course.lessons.push(lesson);
  }

  {
    ensureVideoUploadDir();
    fs.copyFileSync(path.join(__dirname, 'fixtures', 'sample.mp4'), path.join(VIDEO_UPLOAD_DIR, VIDEO_LESSON.file));
    const course = lessonsByCourse[VIDEO_LESSON.course];
    const section = await prisma.section.findFirst({ where: { courseId: course.id }, orderBy: { order: 'asc' } });
    await prisma.lesson.create({
      data: {
        title: VIDEO_LESSON.title,
        type: 'VIDEO',
        duration: 1,
        position: 99,
        sectionId: section.id,
        videoUrl: `/api/videos/stream/${VIDEO_LESSON.file}`,
        content: 'A request enters Express, runs through middleware in order (parsing, auth, validation), reaches the route handler, and leaves as a response; errors skip to the error-handling middleware.',
      },
    });
  }

  const today = Date.now();
  for (const [studentKey, title, done] of ENROLLMENTS) {
    const { id: courseId, lessons } = lessonsByCourse[title];
    const studentId = users[studentKey].id;
    await prisma.enrollment.create({ data: { studentId, courseId } });
    const course = COURSES.find((c) => c.title === title);
    if (course.price > 0) {
      // Paid enrollments come with a settled order, as they would after a real VNPay payment.
      const id = crypto.randomUUID();
      await prisma.order.create({
        data: {
          id,
          studentId,
          courseId,
          amount: course.price,
          status: 'PAID',
          provider: 'vnpay',
          providerTxn: `DEMO${id.slice(0, 12).toUpperCase()}`,
          paidAt: new Date(),
          txnRef: id.replace(/-/g, ''),
          raw: { demo: true, provider: 'vnpay', currency: 'VND' },
        },
      });
    }
    for (let i = 0; i < Math.min(done, lessons.length); i += 1) {
      // One completed lesson per day ending today, so the demo student has a streak.
      const at = new Date(today - (done - 1 - i) * 86400000);
      await prisma.progress.create({
        data: {
          studentId,
          lessonId: lessons[i].id,
          isCompleted: true,
          lastWatchedAt: at,
          createdAt: at,
          updatedAt: at,
        },
      });
    }
    await progressService.recomputeCourseProgress(studentId, courseId);
  }

  const quizAttempts = [
    { student: 'student', course: 'React Fundamentals', answers: [1, 2, 1, 2], score: 1, passed: true, daysAgo: 1 },
    { student: 's2', course: 'Node.js and Express REST APIs', answers: [1, 1, 1, 0], score: 0.75, passed: true, daysAgo: 2 },
    { student: 's3', course: 'Machine Learning Foundations', answers: [2, 1, 0, 2], score: 0.5, passed: false, daysAgo: 3 },
    { student: 's4', course: 'Cấu trúc dữ liệu và giải thuật', answers: [0, 1, 0, 2], score: 0.75, passed: true, daysAgo: 4 },
  ];
  for (const attempt of quizAttempts) {
    const lesson = quizLessonsByCourse[attempt.course];
    await prisma.quizAttempt.create({
      data: {
        studentId: users[attempt.student].id,
        lessonId: lesson.id,
        answers: attempt.answers,
        score: attempt.score,
        passed: attempt.passed,
        createdAt: new Date(today - attempt.daysAgo * 86400000),
      },
    });
  }

  console.log('Indexing knowledge base...');
  const stats = await knowledgeService.reindexAll();
  console.log(`Indexed ${stats.chunks} chunks from ${stats.courses} courses and ${stats.articles} articles.`);

  console.log('\nSeed summary:');
  console.log(`  Users: ${USERS.length} (${USERS.filter((u) => u.role === 'TEACHER').length} teachers, ${USERS.filter((u) => u.role === 'STUDENT').length} students, 1 admin)`);
  console.log(`  Courses: ${COURSES.length} (${COURSES.filter((c) => c.published !== false).length} published, ${COURSES.filter((c) => c.price === 0).length} free)`);
  console.log(`  Articles: ${ARTICLES.length} (${ARTICLES.filter((a) => a.status !== 'DRAFT').length} published)`);
  console.log(`  Enrollments: ${ENROLLMENTS.length}; paid VNPay orders: ${ENROLLMENTS.filter(([, title]) => COURSES.find((c) => c.title === title).price > 0).length}`);
  console.log(`  Quiz lessons: ${QUIZ_LESSONS.length}; quiz attempts: ${quizAttempts.length}; YouTube lessons: ${YOUTUBE_LESSONS.length}; uploaded video lessons: 1`);

  console.log('\nDemo accounts:');
  for (const u of USERS.slice(0, 4)) console.log(`  ${u.role.padEnd(8)} ${u.email} / ${u.password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
