// EduPlatform AI agent: an LLM tool-calling loop over RAG retrieval and learner/teacher data,
// with a deterministic offline mode when no LLM key is configured.
const { EnrollmentStatus, UserRole } = require('@prisma/client');
const { prisma } = require('../lib/prisma');
const { chatCompletion, isLlmEnabled } = require('../lib/llm');
const { fold, tokenize, clozeQuestions } = require('../lib/text');
const { rankCourses, planLearningPath } = require('../lib/planner');
const { knowledgeService } = require('./knowledge.service');
const { progressService, DEFAULT_LESSON_MINUTES } = require('./progress.service');

const MAX_TOOL_ROUNDS = 5;
const HISTORY_TURNS = 10;

// ---------- Tools ----------

async function recommendCourses(userId, { interest, limit = 5 } = {}) {
  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: userId, status: { not: EnrollmentStatus.DROPPED } },
    select: {
      courseId: true,
      course: { select: { title: true, level: true, category: { select: { name: true } } } },
    },
  });
  const enrolledIds = new Set(enrollments.map((e) => e.courseId));

  const courses = await prisma.course.findMany({
    where: { isPublished: true, id: { notIn: [...enrolledIds] } },
    select: {
      id: true,
      title: true,
      description: true,
      level: true,
      price: true,
      category: { select: { name: true } },
      teacher: { select: { name: true } },
      _count: { select: { enrollments: true } },
      sections: { select: { lessons: { select: { duration: true } } } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const candidates = courses.map((c) => {
    const lessons = c.sections.flatMap((s) => s.lessons);
    return {
      id: c.id,
      title: c.title,
      description: c.description,
      level: c.level,
      price: c.price,
      teacher: c.teacher.name,
      category: c.category?.name || null,
      enrollmentCount: c._count.enrollments,
      lessonCount: lessons.length,
      minutes: lessons.reduce((sum, l) => sum + (l.duration || DEFAULT_LESSON_MINUTES), 0),
    };
  });

  const ranked = rankCourses(candidates, {
    query: interest,
    favoriteCategories: new Set(enrollments.map((e) => e.course.category?.name).filter(Boolean)),
    favoriteLevels: new Set(enrollments.map((e) => e.course.level)),
    learnedTokens: new Set(enrollments.flatMap((e) => tokenize(e.course.title))),
  });

  return { ranked, top: ranked.slice(0, limit) };
}

async function buildLearningPath(userId, { goal, hoursPerWeek = 5 } = {}) {
  const hours = Math.min(Math.max(Number(hoursPerWeek) || 5, 1), 60);
  const [status, { ranked }] = await Promise.all([
    progressService.learningStatus(userId),
    recommendCourses(userId, { interest: goal, limit: 50 }),
  ]);
  return planLearningPath({ goal, hoursPerWeek: hours, current: status.courses, ranked });
}

async function classInsights(user, { courseId } = {}) {
  const where = {
    ...(user.role === UserRole.ADMIN ? {} : { teacherId: user.userId }),
    ...(courseId ? { id: courseId } : {}),
  };
  const courses = await prisma.course.findMany({
    where,
    select: {
      id: true,
      title: true,
      isPublished: true,
      enrollments: { select: { progress: true, status: true } },
      sections: {
        orderBy: { order: 'asc' },
        select: {
          lessons: {
            orderBy: { position: 'asc' },
            select: {
              id: true,
              title: true,
              _count: { select: { progress: { where: { isCompleted: true } } } },
            },
          },
        },
      },
    },
    take: 20,
  });

  return courses.map((course) => {
    const active = course.enrollments.filter((e) => e.status !== EnrollmentStatus.DROPPED);
    const lessons = course.sections.flatMap((s) => s.lessons);
    const avg = active.length ? active.reduce((sum, e) => sum + e.progress, 0) / active.length : 0;
    return {
      courseId: course.id,
      title: course.title,
      published: course.isPublished,
      students: active.length,
      completed: active.filter((e) => e.status === EnrollmentStatus.COMPLETED).length,
      averageProgress: Math.round(avg),
      // Lessons with the fewest completions are likely where students get stuck or drop off.
      weakestLessons: lessons
        .map((l) => ({ title: l.title, completions: l._count.progress }))
        .sort((a, b) => a.completions - b.completions)
        .slice(0, 3),
    };
  });
}

function buildToolset(user, ctx) {
  const isStaff = user.role === UserRole.TEACHER || user.role === UserRole.ADMIN;

  const tools = {
    search_knowledge: {
      description:
        'Search the platform knowledge base (lesson content, course outlines, articles). Use for every academic question before answering. Returns numbered passages to cite as [n].',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query, keywords work best' },
          courseId: { type: 'string', description: 'Optional: restrict to one course' },
        },
        required: ['query'],
      },
      run: async ({ query, courseId }) => {
        const hits = await knowledgeService.retrieve(query, {
          courseId: courseId || undefined,
          limit: 5,
        });
        return hits.map((hit) => ({ ref: ctx.addSource(hit), title: hit.title, content: hit.content }));
      },
    },
    get_learning_status: {
      description:
        "Get the current user's enrolled courses, progress percentage, next lesson and learning streak.",
      parameters: { type: 'object', properties: {} },
      run: () => progressService.learningStatus(user.userId),
    },
    recommend_courses: {
      description: 'Recommend published courses the user has not enrolled in yet.',
      parameters: {
        type: 'object',
        properties: {
          interest: { type: 'string', description: 'Topic or goal the user mentioned' },
        },
      },
      run: async ({ interest }) =>
        (await recommendCourses(user.userId, { interest, limit: 5 })).top.map((c) => ({
          courseId: c.id,
          title: c.title,
          level: c.level,
          lessons: c.lessonCount,
          reason: c.reason,
        })),
    },
    build_learning_path: {
      description:
        'Build a personalized, ordered learning path with a weekly schedule from the user goal and weekly time budget.',
      parameters: {
        type: 'object',
        properties: {
          goal: { type: 'string', description: 'What the user wants to achieve' },
          hoursPerWeek: { type: 'number', description: 'Study hours per week, default 5' },
        },
        required: ['goal'],
      },
      run: async (args) => {
        const plan = await buildLearningPath(user.userId, args);
        ctx.learningPath = plan;
        return plan;
      },
    },
  };

  if (isStaff) {
    tools.get_class_insights = {
      description:
        "Teaching support: statistics for the instructor's courses (students, average progress, completions, lessons with fewest completions).",
      parameters: {
        type: 'object',
        properties: { courseId: { type: 'string', description: 'Optional single course' } },
      },
      run: (args) => classInsights(user, args),
    };
  }

  return tools;
}

// ---------- Offline mode ----------

function isVietnamese(text) {
  return fold(text) !== String(text).toLowerCase() || /\b(la gi|khong|toi|hoc|giup|nhu the nao)\b/.test(fold(text));
}

async function offlineAgent(user, message, ctx, tools) {
  const vi = isVietnamese(message);
  const t = (viText, enText) => (vi ? viText : enText);
  const text = fold(message);
  const isStaff = Boolean(tools.get_class_insights);

  if (isStaff && /(quiz|trac nghiem|cau hoi|question|kiem tra|exam)/.test(text)) {
    const topic = message.replace(/.*?(ve|about|on|cho)\s+/i, '') || message;
    const passages = await tools.search_knowledge.run({ query: topic, courseId: ctx.courseId });
    const questions = clozeQuestions(passages, 5);
    if (!questions.length) {
      return t(
        'Chưa đủ nội dung bài học về chủ đề này để tạo câu hỏi. Hãy thêm nội dung bài học hoặc thử chủ đề khác.',
        'There is not enough lesson content on this topic to build questions yet. Add lesson content or try another topic.',
      );
    }
    return [
      t('Bộ câu hỏi điền khuyết từ nội dung khóa học:', 'Fill-in-the-blank quiz drafted from your course content:'),
      ...questions.map((q, i) => `${i + 1}. ${q.question} [${q.ref}]`),
      '',
      t('Đáp án:', 'Answer key:'),
      ...questions.map((q, i) => `${i + 1}. ${q.answer}`),
    ].join('\n');
  }

  if (isStaff && /(insight|thong ke|lop|hoc vien|student|class|analytics)/.test(text)) {
    const rows = await tools.get_class_insights.run({ courseId: ctx.courseId });
    if (!rows.length) return t('Bạn chưa có khóa học nào.', 'You have no courses yet.');
    return rows
      .map(
        (r) =>
          `- ${r.title}: ${r.students} ${t('học viên', 'students')}, ${t('tiến độ TB', 'avg progress')} ${r.averageProgress}%, ${r.completed} ${t('hoàn thành', 'completed')}. ${t('Bài ít người hoàn thành nhất', 'Least completed lessons')}: ${r.weakestLessons.map((l) => l.title).join(', ') || '-'}`,
      )
      .join('\n');
  }

  if (/(lo trinh|roadmap|learning path|ke hoach|study plan|plan)/.test(text)) {
    const hours = Number((text.match(/(\d+)\s*(gio|h\b|hour|tieng)/) || [])[1]) || 5;
    const plan = await tools.build_learning_path.run({ goal: message, hoursPerWeek: hours });
    if (!plan.steps.length) {
      return t('Chưa có khóa học phù hợp để lập lộ trình.', 'No suitable courses to build a path yet.');
    }
    return [
      t(
        `Lộ trình ${plan.totalWeeks} tuần với ${plan.hoursPerWeek} giờ/tuần:`,
        `A ${plan.totalWeeks}-week path at ${plan.hoursPerWeek} h/week:`,
      ),
      ...plan.steps.map((s) => `${s.order}. ${s.title} (${s.level}, ~${s.estimatedHours}h) - ${s.reason}`),
    ].join('\n');
  }

  if (/(goi y|recommend|nen hoc|khoa nao|suggest)/.test(text)) {
    const list = await tools.recommend_courses.run({ interest: message });
    if (!list.length) return t('Bạn đã đăng ký tất cả khóa học hiện có.', 'You are enrolled in every available course.');
    return [
      t('Các khóa học phù hợp với bạn:', 'Courses that fit you:'),
      ...list.map((c, i) => `${i + 1}. ${c.title} (${c.level}) - ${c.reason}`),
    ].join('\n');
  }

  if (/(tien do|progress|da hoc|bai tiep|next lesson|streak)/.test(text)) {
    const status = await tools.get_learning_status.run({});
    if (!status.courses.length) {
      return t('Bạn chưa đăng ký khóa học nào. Hãy hỏi tôi "gợi ý khóa học" để bắt đầu.', 'You have no enrollments yet. Ask me to "recommend courses" to start.');
    }
    return [
      t(`Chuỗi học hiện tại: ${status.streakDays} ngày.`, `Current streak: ${status.streakDays} days.`),
      ...status.courses.map(
        (c) =>
          `- ${c.title}: ${Math.round(c.progress)}% (${c.completedLessons}/${c.totalLessons})${c.nextLesson ? `, ${t('bài tiếp', 'next')}: ${c.nextLesson.title}` : ''}`,
      ),
    ].join('\n');
  }

  const passages = await tools.search_knowledge.run({ query: message, courseId: ctx.courseId });
  if (!passages.length) {
    return t(
      'Tôi chưa tìm thấy nội dung liên quan trong tài liệu khóa học. Bạn có thể hỏi về bài học cụ thể, xin gợi ý khóa học, lộ trình học, hoặc tiến độ học tập.',
      'I could not find related material in the course content. Try asking about a specific lesson, course recommendations, a learning path, or your progress.',
    );
  }
  return [
    t('Đây là nội dung liên quan nhất trong tài liệu khóa học:', 'Here is the most relevant course material:'),
    ...passages.slice(0, 3).map((p) => `[${p.ref}] ${p.title}\n${p.content.slice(0, 400)}${p.content.length > 400 ? '...' : ''}`),
  ].join('\n\n');
}

// ---------- LLM mode ----------

function systemPrompt(user, profileName, ctx, isStaff) {
  return [
    `You are EduPlatform Tutor, an AI learning agent for an online course platform. Today is ${new Date().toISOString().slice(0, 10)}.`,
    `User: ${profileName} (role: ${user.role}).`,
    ctx.courseTitle ? `The user is currently studying course "${ctx.courseTitle}" (courseId ${ctx.courseId}). Prefer that courseId when searching.` : '',
    'Rules:',
    '- Reply in the same language as the user (Vietnamese or English).',
    '- For academic or course-content questions, call search_knowledge first and ground the answer in the passages. Cite passages inline as [n]. If nothing relevant is found, say so, then answer from general knowledge and mark it as general knowledge.',
    '- For "what should I learn", plans or roadmaps, call build_learning_path (ask nothing, assume 5 hours/week if unknown) and explain the order and weekly schedule.',
    '- Use get_learning_status for questions about progress, next lessons or motivation.',
    '- Explain step by step with short examples; encourage the learner to try before giving full solutions to exercises.',
    isStaff
      ? '- Teaching support: you can draft quizzes (multiple choice with answer key and the passage each question comes from), lesson outlines, rubrics and feedback. Ground quizzes in search_knowledge results. Use get_class_insights for questions about students.'
      : '',
    '- Keep answers concise and well-structured with short paragraphs or lists. Plain text, no markdown tables.',
  ]
    .filter(Boolean)
    .join('\n');
}

async function llmAgent(user, message, history, ctx, tools, profileName) {
  const isStaff = Boolean(tools.get_class_insights);
  const toolSpecs = Object.entries(tools).map(([name, tool]) => ({
    type: 'function',
    function: { name, description: tool.description, parameters: tool.parameters },
  }));

  const messages = [
    { role: 'system', content: systemPrompt(user, profileName, ctx, isStaff) },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ];

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const reply = await chatCompletion({ messages, tools: toolSpecs });
    if (!reply.tool_calls?.length) return reply.content?.trim() || '';

    messages.push({ role: 'assistant', content: reply.content || '', tool_calls: reply.tool_calls });
    for (const call of reply.tool_calls) {
      const tool = tools[call.function?.name];
      let result;
      try {
        const args = JSON.parse(call.function.arguments || '{}');
        result = tool ? await tool.run(args) : { error: 'Unknown tool' };
      } catch (error) {
        result = { error: error.message };
      }
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result).slice(0, 12000),
      });
    }
  }

  // Tool budget exhausted: force a final answer from what was gathered.
  const final = await chatCompletion({ messages });
  return final.content?.trim() || '';
}

// ---------- Public service ----------

function createContext(courseId, courseTitle) {
  const sources = [];
  return {
    courseId,
    courseTitle,
    sources,
    toolsUsed: new Set(),
    learningPath: null,
    addSource(hit) {
      const existing = sources.find((s) => s.chunkId === hit.id);
      if (existing) return existing.ref;
      const ref = sources.length + 1;
      sources.push({
        ref,
        chunkId: hit.id,
        title: hit.title,
        sourceType: hit.sourceType,
        sourceId: hit.sourceId,
        courseId: hit.courseId,
      });
      return ref;
    },
  };
}

const aiService = {
  async chat(user, message, { courseId } = {}) {
    const [profile, course, recent] = await Promise.all([
      prisma.user.findUnique({ where: { id: user.userId }, select: { name: true } }),
      courseId
        ? prisma.course.findUnique({ where: { id: courseId }, select: { id: true, title: true } })
        : null,
      prisma.chatMessage.findMany({
        where: { userId: user.userId },
        orderBy: { createdAt: 'desc' },
        take: HISTORY_TURNS,
        select: { role: true, content: true },
      }),
    ]);

    const ctx = createContext(course?.id, course?.title);
    const tools = buildToolset(user, ctx);
    // Wrap tools so offline mode also records which ones ran.
    for (const [name, tool] of Object.entries(tools)) {
      const run = tool.run;
      tool.run = (args) => {
        ctx.toolsUsed.add(name);
        return run(args);
      };
    }

    let provider = 'offline';
    let reply = '';
    if (isLlmEnabled()) {
      try {
        reply = await llmAgent(user, message, recent.reverse(), ctx, tools, profile?.name || 'Learner');
        provider = 'llm';
      } catch (error) {
        console.error('LLM agent failed, using offline agent:', error.message);
      }
    }
    if (!reply) {
      reply = await offlineAgent(user, message, ctx, tools);
    }

    const meta = {
      provider,
      sources: ctx.sources,
      tools: [...ctx.toolsUsed],
      learningPath: ctx.learningPath,
      courseId: course?.id || null,
    };

    const [, assistantMessage] = await prisma.$transaction([
      prisma.chatMessage.create({ data: { userId: user.userId, role: 'user', content: message } }),
      prisma.chatMessage.create({
        data: { userId: user.userId, role: 'assistant', content: reply, meta },
      }),
    ]);

    return { message: assistantMessage, ...meta };
  },

  async getHistory(userId, limit = 50) {
    const rows = await prisma.chatMessage.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return { history: rows.reverse() };
  },

  async clearHistory(userId) {
    await prisma.chatMessage.deleteMany({ where: { userId } });
  },

  async recommend(userId, { interest, limit = 6 } = {}) {
    const { top } = await recommendCourses(userId, { interest, limit });
    return { recommendations: top };
  },

  learningPath: buildLearningPath,
  classInsights,

  search(query, courseId) {
    return knowledgeService.retrieve(query, { courseId, limit: 8 });
  },

  status() {
    return { llm: isLlmEnabled(), model: isLlmEnabled() ? process.env.LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini' : null };
  },
};

module.exports = { aiService };
