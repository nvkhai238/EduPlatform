const fs = require('node:fs/promises');
const path = require('node:path');
const { EnrollmentStatus } = require('@prisma/client');
const { prisma } = require('../lib/prisma');

const AI_HISTORY_FILE = path.join(
  __dirname,
  '..',
  '..',
  '..',
  'uploads',
  'ai',
  'chat-history.json',
);

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'how',
  'in',
  'is',
  'it',
  'of',
  'on',
  'or',
  'that',
  'the',
  'this',
  'to',
  'what',
  'when',
  'where',
  'which',
  'who',
  'why',
  'with',
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !STOP_WORDS.has(word));
}

async function ensureHistoryFile() {
  const dir = path.dirname(AI_HISTORY_FILE);
  await fs.mkdir(dir, { recursive: true });

  try {
    await fs.access(AI_HISTORY_FILE);
  } catch {
    await fs.writeFile(AI_HISTORY_FILE, '[]', 'utf8');
  }
}

async function readHistoryRecords() {
  await ensureHistoryFile();
  const raw = await fs.readFile(AI_HISTORY_FILE, 'utf8');

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch {
    return [];
  }
}

async function writeHistoryRecords(records) {
  await ensureHistoryFile();
  await fs.writeFile(AI_HISTORY_FILE, JSON.stringify(records, null, 2), 'utf8');
}

async function getUserHistory(userId, limit = 20) {
  const records = await readHistoryRecords();
  return records
    .filter((entry) => entry.userId === userId)
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    )
    .slice(-limit);
}

async function appendHistory(userId, role, content) {
  const records = await readHistoryRecords();
  records.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    userId,
    role,
    content,
    createdAt: new Date().toISOString(),
  });
  await writeHistoryRecords(records);
}

function buildContextSummary(enrollments) {
  if (!enrollments.length) {
    return 'User has not enrolled in any course yet.';
  }

  return enrollments
    .map((enrollment) => {
      const lessons = enrollment.course.sections.flatMap(
        (section) => section.lessons,
      );
      const lessonTitles = lessons.slice(0, 5).map((lesson) => lesson.title);
      return `Course: ${enrollment.course.title} (${enrollment.course.level}), progress ${Math.round(
        enrollment.progress,
      )}%. Focus lessons: ${lessonTitles.join(', ')}`;
    })
    .join('\n');
}

async function getLearnerContext(userId) {
  const enrollments = await prisma.enrollment.findMany({
    where: {
      studentId: userId,
      status: EnrollmentStatus.ACTIVE,
    },
    include: {
      course: {
        include: {
          sections: {
            include: {
              lessons: {
                orderBy: { position: 'asc' },
                select: {
                  title: true,
                  description: true,
                },
              },
            },
            orderBy: { order: 'asc' },
          },
          category: true,
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
  });

  const profile = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      role: true,
    },
  });

  return {
    profile,
    enrollments,
    contextSummary: buildContextSummary(enrollments),
  };
}

async function callOpenAI({ message, history, contextSummary, userName }) {
  const key = process.env.OPENAI_API_KEY;

  if (!key) {
    return null;
  }

  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const recentHistory = history.slice(-6).map((entry) => ({
    role: entry.role === 'assistant' ? 'assistant' : 'user',
    content: entry.content,
  }));

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      messages: [
        {
          role: 'system',
          content:
            'You are EduPlatform AI tutor. Be concise, practical, and course-focused. Give actionable next steps and keep answers under 180 words unless asked.',
        },
        {
          role: 'system',
          content: `Learner: ${userName || 'Unknown'}\nContext:\n${contextSummary}`,
        },
        ...recentHistory,
        {
          role: 'user',
          content: message,
        },
      ],
    }),
  });

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || null;
}

function fallbackChatResponse(message, context) {
  const normalized = message.toLowerCase();
  const hasCourses = context.enrollments.length > 0;

  if (normalized.includes('recommend') || normalized.includes('goi y')) {
    if (!hasCourses) {
      return 'Ban chua co lich su hoc, hay bat dau voi 1 khoa beginner va hoc deu 30 phut moi ngay. Toi co the goi y tiep neu ban cho biet chu de quan tam.';
    }

    const topCourse = context.enrollments[0]?.course;
    return `Du tren tien do hien tai, ban nen tiep tuc khoa "${topCourse.title}" va dat muc tieu hoan thanh 2 bai tiep theo trong 3 ngay. Sau do, chuyen sang 1 khoa cung cap do kho cao hon.`;
  }

  if (normalized.includes('summary') || normalized.includes('tom tat')) {
    if (!hasCourses) {
      return 'Toi chua co du lieu khoa hoc cua ban de tom tat. Hay enroll mot khoa hoc, sau do toi se tom tat theo tung lesson.';
    }

    const latest = context.enrollments[0].course;
    const keyLessons = latest.sections
      .flatMap((section) => section.lessons)
      .slice(0, 3)
      .map((lesson) => lesson.title)
      .join(', ');
    return `Tom tat nhanh cho khoa "${latest.title}": ban can nam cac phan ${keyLessons}. Moi phan nen hoc theo chu ky: xem bai, ghi 3 y chinh, va lam 1 bai tap nho.`;
  }

  return hasCourses
    ? 'Toi da xem context hoc tap cua ban. Ban co the hoi toi ve: lap ke hoach hoc 7 ngay, giai thich bai hoc dang vuong, hoac de xuat tai nguyen bo sung theo khoa dang hoc.'
    : 'Toi san sang ho tro 24/7. Hay cho toi biet ban muon hoc linh vuc nao, muc tieu trong 30 ngay la gi, toi se de xuat lo trinh bat dau.';
}

function makeRecommendationReason(course, profile) {
  const reasons = [];

  if (profile.favoriteCategories.has(course.category?.name || '')) {
    reasons.push('category match');
  }

  if (profile.favoriteLevels.has(course.level)) {
    reasons.push('level match');
  }

  if (course._count.enrollments > 0) {
    reasons.push('popular');
  }

  return reasons.length ? reasons.join(', ') : 'based on your learning goal';
}

const aiService = {
  async chat(userId, message) {
    const context = await getLearnerContext(userId);
    const history = await getUserHistory(userId, 20);

    await appendHistory(userId, 'user', message);

    const aiText =
      (await callOpenAI({
        message,
        history,
        contextSummary: context.contextSummary,
        userName: context.profile?.name,
      })) || fallbackChatResponse(message, context);

    await appendHistory(userId, 'assistant', aiText);

    return {
      response: aiText,
      provider: process.env.OPENAI_API_KEY ? 'openai' : 'fallback',
      history: await getUserHistory(userId, 20),
    };
  },

  async getChatHistory(userId, limit = 20) {
    return {
      history: await getUserHistory(userId, limit),
    };
  },

  async recommendCourses(userId, limit = 6) {
    const enrollments = await prisma.enrollment.findMany({
      where: {
        studentId: userId,
        status: EnrollmentStatus.ACTIVE,
      },
      include: {
        course: {
          include: {
            category: true,
          },
        },
      },
    });

    const enrolledIds = new Set(enrollments.map((item) => item.courseId));
    const favoriteCategories = new Set(
      enrollments.map((item) => item.course.category?.name).filter(Boolean),
    );
    const favoriteLevels = new Set(
      enrollments.map((item) => item.course.level),
    );
    const profileTokens = new Set(
      enrollments.flatMap((item) => tokenize(item.course.title)).slice(0, 80),
    );

    const candidates = await prisma.course.findMany({
      where: {
        isPublished: true,
      },
      include: {
        category: true,
        teacher: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            enrollments: true,
            sections: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
    });

    const scored = candidates
      .filter((course) => !enrolledIds.has(course.id))
      .map((course) => {
        let score = 0;
        const titleTokens = tokenize(course.title);

        if (favoriteCategories.has(course.category?.name || '')) {
          score += 4;
        }

        if (favoriteLevels.has(course.level)) {
          score += 2;
        }

        score += titleTokens.filter((token) => profileTokens.has(token)).length;
        score += Math.min(course._count.enrollments / 25, 2);
        score += Math.min(course._count.sections / 10, 1);

        return {
          ...course,
          score: Number(score.toFixed(2)),
          reason: makeRecommendationReason(course, {
            favoriteCategories,
            favoriteLevels,
          }),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((course) => ({
        id: course.id,
        title: course.title,
        description: course.description,
        level: course.level,
        price: course.price,
        teacher: course.teacher,
        category: course.category,
        score: course.score,
        reason: course.reason,
      }));

    return {
      recommendations: scored,
      userId,
    };
  },

  async semanticSearch(userId, query, limit = 8) {
    const tokens = tokenize(query);

    if (!tokens.length) {
      return { query, results: [] };
    }

    const enrollments = await prisma.enrollment.findMany({
      where: {
        studentId: userId,
        status: EnrollmentStatus.ACTIVE,
      },
      include: {
        course: {
          include: {
            category: true,
          },
        },
      },
    });

    const favoriteCategories = new Set(
      enrollments.map((item) => item.course.category?.name).filter(Boolean),
    );

    const courses = await prisma.course.findMany({
      where: {
        isPublished: true,
      },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
          },
        },
        category: true,
      },
      take: 120,
      orderBy: {
        createdAt: 'desc',
      },
    });

    const scored = courses
      .map((course) => {
        let score = 0;
        const haystack = `${course.title} ${course.description}`.toLowerCase();

        for (const token of tokens) {
          if (course.title.toLowerCase().includes(token)) {
            score += 3;
          }
          if (haystack.includes(token)) {
            score += 1;
          }
        }

        if (favoriteCategories.has(course.category?.name || '')) {
          score += 1;
        }

        return {
          ...course,
          score,
        };
      })
      .filter((course) => course.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((course) => ({
        id: course.id,
        title: course.title,
        description: course.description,
        level: course.level,
        score: course.score,
        category: course.category,
        teacher: course.teacher,
      }));

    return {
      query,
      results: scored,
    };
  },

  async summarizeCourse(userId, courseId) {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        studentId_courseId: {
          studentId: userId,
          courseId,
        },
      },
      include: {
        course: {
          include: {
            sections: {
              include: {
                lessons: {
                  orderBy: { position: 'asc' },
                },
              },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    const course = enrollment?.course
      ? enrollment.course
      : await prisma.course.findUnique({
          where: { id: courseId },
          include: {
            sections: {
              include: {
                lessons: {
                  orderBy: { position: 'asc' },
                },
              },
              orderBy: { order: 'asc' },
            },
          },
        });

    if (!course) {
      throw new Error('COURSE_NOT_FOUND');
    }

    const lessonTitles = course.sections
      .flatMap((section) => section.lessons)
      .map((lesson) => lesson.title)
      .slice(0, 10);

    const summary = [
      `Khoa hoc ${course.title} tap trung vao cac chu de cot loi trong ${course.sections.length} section.`,
      lessonTitles.length
        ? `Nhung bai hoc can uu tien: ${lessonTitles.slice(0, 5).join(', ')}.`
        : 'Khoa hoc chua co lesson chi tiet.',
      'Goi y cach hoc: moi section dat 1 muc tieu thuc hanh nho, sau moi 2 bai thi tu tong hop lai ghi chu.',
    ].join(' ');

    return {
      courseId: course.id,
      title: course.title,
      summary,
      suggestedNotes: lessonTitles.slice(0, 6),
    };
  },

  async personalizedLearningPath(userId) {
    const enrollments = await prisma.enrollment.findMany({
      where: {
        studentId: userId,
        status: {
          not: EnrollmentStatus.DROPPED,
        },
      },
      include: {
        course: {
          include: {
            category: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    const { recommendations } = await this.recommendCourses(userId, 3);

    const steps = [];

    for (const enrollment of enrollments) {
      steps.push({
        type: 'current-course',
        title: enrollment.course.title,
        status:
          enrollment.progress >= 100
            ? 'completed'
            : enrollment.progress >= 45
              ? 'in-progress'
              : 'starting',
        target: `Dat ${Math.min(100, Math.round(enrollment.progress + 25))}% completion`,
      });
    }

    for (const recommendation of recommendations) {
      steps.push({
        type: 'next-course',
        title: recommendation.title,
        status: 'up-next',
        target: recommendation.reason,
      });
    }

    if (!steps.length) {
      steps.push({
        type: 'starter',
        title: 'Start with a beginner foundation course',
        status: 'starting',
        target: 'Hoc it nhat 20-30 phut moi ngay trong 2 tuan dau',
      });
    }

    return {
      userId,
      generatedAt: new Date().toISOString(),
      steps,
    };
  },
};

module.exports = { aiService };
