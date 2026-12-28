// Adds the course library to any database, production included. It only creates what is missing
// (matched by title), never edits or deletes, so it is safe to run again.
const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

const crypto = require('node:crypto');
const fs = require('node:fs');
const bcrypt = require('bcrypt');
const { prisma } = require('../src/express/lib/prisma');
const { slugify } = require('../src/express/lib/text');
const { knowledgeService } = require('../src/express/services/knowledge.service');
const { VIDEO_UPLOAD_DIR } = require('../src/express/services/videos.service');
const catalogue = require('./content/catalogue');

// Lists show the newest first, so the courses with videos come last here.
const COURSES = [
  ...catalogue.COURSES.filter((c) => c.published !== false).map((c) => {
    const quiz = catalogue.QUIZ_LESSONS.find((q) => q.course === c.title);
    if (!quiz) return c;
    const sections = c.sections.map(([title, lessons]) => [title, [...lessons]]);
    sections.at(-1)[1].push([quiz.title, 8, null, false, { quiz: quiz.questions }]);
    return { ...c, sections };
  }),
  require('./content/docker-course'),
  require('./content/web-security-course'),
  require('./content/typescript-course'),
  require('./content/llm-apps-course'),
  require('./content/algorithms-course'),
  require('./content/git-course'),
  require('./content/javascript-exercises-course'),
];
const ARTICLES = [...catalogue.ARTICLES.filter((a) => a.status !== 'DRAFT'), ...require('./content/articles').toReversed()];

const lessonData = ([title, duration, content, isFree, { video, quiz, assignment } = {}], position) => ({
  title,
  duration,
  content,
  position,
  isFree: Boolean(isFree),
  type: quiz ? 'QUIZ' : assignment ? 'ASSIGNMENT' : video ? 'VIDEO' : 'TEXT',
  description: content?.split('\n')[0].slice(0, 160),
  videoUrl: video && `/api/videos/stream/${video}`,
  assignment: assignment && { create: assignment },
  quizQuestions: quiz && { create: quiz.map((q, i) => ({ ...q, position: i })) },
});

/** The library belongs to the support mailbox; "Forgot password" on that address opens the account. */
async function findOrCreateOwner() {
  const email = 'support@eduplatform.io.vn';
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: 'Ban biên tập EduPlatform',
      role: 'TEACHER',
      emailVerifiedAt: new Date(),
      password: await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10),
    },
  });
}

async function main() {
  const videos = COURSES.flatMap((c) => c.sections.flatMap(([, lessons]) => lessons.map((l) => l[4]?.video).filter(Boolean)));
  const missing = videos.filter((file) => !fs.existsSync(path.join(VIDEO_UPLOAD_DIR, file)));
  if (missing.length) {
    throw new Error(`Missing in ${VIDEO_UPLOAD_DIR}: ${missing.join(', ')}. Run scripts/fetch-videos.sh first.`);
  }

  const owner = await findOrCreateOwner();
  const category = (name) => ({ connectOrCreate: { where: { name }, create: { name } } });

  for (const c of COURSES) {
    let course = await prisma.course.findFirst({ where: { title: c.title }, select: { id: true } });
    const isNew = !course;
    course ||= await prisma.course.create({
      data: {
        title: c.title,
        description: c.description,
        thumbnail: c.thumbnail,
        level: c.level,
        price: c.price,
        isPublished: true,
        teacher: { connect: { id: owner.id } },
        category: category(c.category),
        sections: {
          create: c.sections.map(([title, lessons], order) => ({
            title,
            order,
            lessons: { create: lessons.map(lessonData) },
          })),
        },
      },
      select: { id: true },
    });
    // Existing courses too: an earlier run may have stopped between creating and indexing.
    const chunks = await knowledgeService.indexCourse(course.id);
    console.log(`${isNew ? 'added ' : 'exists'} ${c.title} (${chunks} chunks)`);
  }

  for (const a of ARTICLES) {
    const slug = slugify(a.title);
    let article = await prisma.article.findUnique({ where: { slug }, select: { id: true } });
    const isNew = !article;
    article ||= await prisma.article.create({
      data: {
        title: a.title,
        slug,
        excerpt: a.excerpt,
        content: a.content,
        coverImage: a.coverImage,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        author: { connect: { id: owner.id } },
        category: category(a.category),
      },
      select: { id: true },
    });
    const chunks = await knowledgeService.indexArticle(article.id);
    console.log(`${isNew ? 'added ' : 'exists'} ${a.title} (${chunks} chunks)`);
  }
  console.log('Knowledge base:', await knowledgeService.stats());
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
