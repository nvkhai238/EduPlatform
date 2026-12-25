// Demo data: users for each role, categories, courses with real lesson text (for RAG), articles,
// enrollments and progress. Wipes existing data, so it refuses to run in production.
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const crypto = require('node:crypto');
const fs = require('node:fs');
const bcrypt = require('bcrypt');
const { localDay } = require('../src/express/lib/day');
const { prisma } = require('../src/express/lib/prisma');
const { knowledgeService } = require('../src/express/services/knowledge.service');
const { progressService } = require('../src/express/services/progress.service');
const { VIDEO_UPLOAD_DIR, ensureVideoUploadDir } = require('../src/express/services/videos.service');
const { CATEGORIES, COURSES, ARTICLES, QUIZ_LESSONS, YOUTUBE_LESSONS } = require('./content/catalogue');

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
        emailVerifiedAt: new Date(),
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
      const key = { userId: studentId, day: localDay(at) };
      await prisma.activityDay.upsert({ where: { userId_day: key }, create: { ...key, count: 1 }, update: { count: { increment: 1 } } });
    }
    await progressService.recomputeCourseProgress(studentId, courseId);
  }

  const quizAttempts = [
    { student: 'student', course: 'React Fundamentals', answers: [1, 2, 1, 2], score: 100, passed: true, daysAgo: 1 },
    { student: 's2', course: 'Node.js and Express REST APIs', answers: [1, 1, 1, 0], score: 75, passed: true, daysAgo: 2 },
    { student: 's3', course: 'Machine Learning Foundations', answers: [2, 1, 0, 2], score: 50, passed: false, daysAgo: 3 },
    { student: 's4', course: 'Cấu trúc dữ liệu và giải thuật', answers: [0, 1, 0, 2], score: 75, passed: true, daysAgo: 4 },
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
