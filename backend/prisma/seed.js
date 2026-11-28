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

const CATEGORIES = ['Web Development', 'Data & AI', 'Computer Science', 'Study Skills'];

// [title, minutes, content, isFree?]
const COURSES = [
  {
    teacher: 'teacher',
    category: 'Web Development',
    title: 'React Fundamentals',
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
];

const ARTICLES = [
  {
    author: 'teacher',
    category: 'Study Skills',
    title: 'Spaced repetition: study less, remember more',
    excerpt: 'Why reviewing at growing intervals beats cramming, and how to apply it to programming courses.',
    content: 'The forgetting curve shows that we lose most new information within days unless we review it. Spaced repetition schedules reviews at growing intervals, for example after 1 day, 3 days, 7 days and 21 days, right before you would forget.\n\nActive recall makes each review count: close the lesson and try to explain the concept or write the code from memory before checking. Retrieval strengthens memory far more than rereading.\n\nFor programming courses, turn each lesson into two or three flashcards (a concept, a code snippet to complete, a common bug) and re-implement small exercises from scratch a week later. Thirty focused minutes a day beats a five-hour weekend session.',
  },
  {
    author: 'teacher2',
    category: 'Data & AI',
    title: 'What is RAG (retrieval-augmented generation)?',
    excerpt: 'How AI assistants ground their answers in your own documents instead of guessing.',
    content: 'Large language models know a lot but cannot see your private course material and may hallucinate. Retrieval-augmented generation (RAG) fixes this by retrieving relevant passages first and giving them to the model as context.\n\nA RAG pipeline has two phases. Indexing splits documents into chunks, converts each chunk into an embedding vector and stores it. At question time, the question is embedded, the most similar chunks are retrieved (often combined with keyword search such as BM25), and the model answers using those chunks while citing them.\n\nGood chunk size, hybrid retrieval and asking the model to cite sources are the main levers for answer quality.',
  },
  {
    author: 'teacher',
    category: 'Web Development',
    title: 'JWT vs server sessions: which should you use?',
    excerpt: 'Trade-offs between stateless tokens and server-side sessions for web apps.',
    content: 'Server sessions store state on the server and give the browser an opaque session id cookie. They are easy to revoke and keep sensitive data server-side, but need a shared session store when you scale horizontally.\n\nJWTs are self-contained signed tokens. The server verifies them without a lookup, which suits APIs and mobile clients, but revoking a token before it expires needs extra work such as short expiry times, refresh tokens or checking a user version in the database.\n\nFor a single web app, httpOnly session cookies are simplest. For APIs consumed by several clients, short-lived JWTs plus refresh tokens are a common choice.',
  },
  {
    author: 'teacher',
    category: 'Study Skills',
    title: 'How to build a weekly study plan (draft)',
    excerpt: 'Work in progress.',
    content: 'Draft: plan fixed study blocks, one learning goal per block, and a weekly review.',
    status: 'DRAFT',
  },
];

// [studentKey, courseTitle, lessons completed counting from the first]
const ENROLLMENTS = [
  ['student', 'React Fundamentals', 4],
  ['student', 'SQL and Database Design', 1],
  ['s2', 'React Fundamentals', 7],
  ['s2', 'Node.js and Express REST APIs', 3],
  ['s3', 'React Fundamentals', 2],
  ['s3', 'Machine Learning Foundations', 1],
  ['s4', 'Node.js and Express REST APIs', 1],
  ['s4', 'Cấu trúc dữ liệu và giải thuật', 3],
  ['s4', 'SQL and Database Design', 5],
];

// Extra lessons for V2 features: a quiz the demo student can take and an uploaded (protected) video.
const QUIZ_LESSON = {
  course: 'React Fundamentals',
  title: 'Quiz: React basics',
  questions: [
    { prompt: 'What does useState return?', options: ['Only the current value', 'The current value and a setter function', 'A promise', 'A DOM node'], correctIndex: 1, explanation: 'const [count, setCount] = useState(0) returns the value and its setter.' },
    { prompt: 'Which prop must list items rendered with map have?', options: ['id', 'name', 'key', 'ref'], correctIndex: 2, explanation: 'A stable key lets React track items between renders.' },
    { prompt: 'When does an effect with an empty dependency array run?', options: ['After every render', 'Once after the first render', 'Never', 'Before the first render'], correctIndex: 1, explanation: 'An empty array runs the effect once after the first render.' },
  ],
};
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
        status: published ? 'PUBLISHED' : 'DRAFT',
        publishedAt: published ? new Date() : null,
        authorId: users[a.author].id,
        categoryId: categories[a.category].id,
      },
    });
  }

  {
    const course = lessonsByCourse[QUIZ_LESSON.course];
    const section = await prisma.section.findFirst({ where: { courseId: course.id }, orderBy: { order: 'desc' } });
    const quiz = await prisma.lesson.create({
      data: {
        title: QUIZ_LESSON.title,
        type: 'QUIZ',
        duration: 5,
        position: 99,
        sectionId: section.id,
        description: 'Check what you learned about components, state and effects.',
        quizQuestions: { create: QUIZ_LESSON.questions.map((q, position) => ({ ...q, position })) },
      },
    });
    course.lessons.push(quiz);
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
        data: { id, studentId, courseId, amount: course.price, status: 'PAID', paidAt: new Date(), txnRef: id.replace(/-/g, '') },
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

  console.log('Indexing knowledge base...');
  const stats = await knowledgeService.reindexAll();
  console.log(`Indexed ${stats.chunks} chunks from ${stats.courses} courses and ${stats.articles} articles.`);

  console.log('\nDemo accounts:');
  for (const u of USERS.slice(0, 4)) console.log(`  ${u.role.padEnd(8)} ${u.email} / ${u.password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
