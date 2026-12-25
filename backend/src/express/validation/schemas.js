const { ArticleStatus, CourseLevel, LessonType, UserRole } = require('@prisma/client');
const { z } = require('zod');

const INTERVIEW_TOPICS = ['frontend', 'backend', 'database', 'git', 'algorithms', 'behavioral'];
const optionalUrl = z.string().trim().url().nullable().optional();
const optionalId = z.string().trim().min(1).nullable().optional();

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6).max(128),
  name: z.string().trim().min(1).max(100),
  // ADMIN accounts are never self-registered; an admin promotes users from the Studio.
  role: z.enum([UserRole.STUDENT, UserRole.TEACHER]).optional(),
  recaptchaToken: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
  recaptchaToken: z.string().optional(),
});

const googleAuthSchema = z.object({
  token: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(6).max(128),
});

const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email(),
  message: z.string().trim().min(1).max(4000),
});

const aiChatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  courseId: z.string().trim().min(1).optional(),
  lessonId: z.string().trim().min(1).optional(),
  conversationId: z.string().trim().min(1).optional(),
});

const conversationSchema = z.object({
  title: z.string().trim().min(1).max(120),
});

const quizSchema = z.object({
  questions: z
    .array(
      z
        .object({
          prompt: z.string().trim().min(1).max(1000),
          options: z.array(z.string().trim().min(1).max(300)).min(2).max(6),
          correctIndex: z.number().int().min(0),
          explanation: z.string().trim().max(1000).nullable().optional(),
        })
        .refine((q) => q.correctIndex < q.options.length, {
          message: 'correctIndex must point to an option',
          path: ['correctIndex'],
        }),
    )
    .max(50),
});

const quizAttemptSchema = z.object({
  answers: z.array(z.number().int().min(0)).max(50),
});

const checkoutSchema = z.object({
  courseId: z.string().trim().min(1),
});

const aiRecommendSchema = z.object({
  interest: z.string().trim().max(500).optional(),
  limit: z.number().int().min(1).max(20).optional(),
});

const aiSearchSchema = z.object({
  query: z.string().trim().min(1).max(500),
  courseId: z.string().trim().min(1).optional(),
});

const aiLearningPathSchema = z.object({
  goal: z.string().trim().max(500).optional(),
  hoursPerWeek: z.number().min(1).max(60).optional(),
});

const createCourseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1),
  thumbnail: optionalUrl,
  level: z.nativeEnum(CourseLevel).optional(),
  price: z.number().nonnegative().optional(),
  isPublished: z.boolean().optional(),
  categoryId: optionalId,
});

const updateCourseSchema = createCourseSchema.partial();

const sectionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  order: z.number().int().nonnegative().optional(),
});

const lessonSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  content: z.string().nullable().optional(),
  videoUrl: z.string().trim().nullable().optional(),
  duration: z.number().int().nonnegative().optional(),
  position: z.number().int().nonnegative().optional(),
  isFree: z.boolean().optional(),
  type: z.nativeEnum(LessonType).optional(),
});

const articleSchema = z.object({
  title: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().max(500).nullable().optional(),
  content: z.string().min(1),
  coverImage: optionalUrl,
  status: z.nativeEnum(ArticleStatus).optional(),
  categoryId: optionalId,
});

const enrollSchema = z.object({
  courseId: z.string().trim().min(1),
});

const progressSchema = z.object({
  completed: z.boolean().default(true),
});

const roleSchema = z.object({
  role: z.nativeEnum(UserRole),
});

const profileSchema = z.object({
  name: z.string().trim().min(1).max(100),
  bio: z.string().trim().max(500).transform((value) => value || null),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  password: z.string().min(6).max(128),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional().transform((value) => value || null),
});

const commentSchema = z.object({
  content: z.string().trim().min(1).max(4000),
  parentId: z.string().trim().min(1).optional(),
});

const announcementSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(4000),
});

const noteSchema = z.object({
  content: z.string().max(20000),
});

const flashcardSchema = z.object({
  front: z.string().trim().min(1).max(500),
  back: z.string().trim().min(1).max(1000),
  lessonId: z.string().trim().min(1).optional(),
});

const cardReviewSchema = z.object({
  grade: z.enum(['again', 'good', 'easy']),
});

const verifyEmailSchema = z.object({
  token: z.string().min(1),
});

const practiceSchema = z.object({
  courseId: z.string().trim().min(1).optional(),
});

const interviewSchema = z.object({
  topic: z.enum(INTERVIEW_TOPICS),
  level: z.enum(['intern', 'junior', 'middle']),
  language: z.enum(['vi', 'en']),
  jobDescription: z.string().trim().max(4000).optional().transform((value) => value || null),
});

const interviewAnswerSchema = z.object({
  turn: z.number().int().min(0),
  answer: z.string().trim().min(1).max(4000),
});

const assignmentSchema = z
  .object({
    kind: z.enum(['ESSAY', 'CODE']),
    starterCode: z.string().max(10000).nullable().optional(),
    tests: z
      .array(
        z
          .object({ call: z.string().trim().min(1).max(500), expected: z.unknown() })
          .refine((test) => test.expected !== undefined, { message: 'expected is required', path: ['expected'] }),
      )
      .max(20)
      .default([]),
    rubric: z
      .array(z.object({ name: z.string().trim().min(1).max(200), points: z.number().int().min(1).max(100) }))
      .min(1)
      .max(8),
  })
  .transform((data) => (data.kind === 'CODE' ? data : { ...data, starterCode: null, tests: [] }));

const submissionSchema = z.object({
  content: z.string().trim().min(1).max(12000),
});

const gradeSchema = z.object({
  score: z.number().int().min(0).max(100),
  note: z.string().trim().max(2000).optional().transform((value) => value || null),
});

const documentSchema = z.object({
  text: z.string().trim().min(300).max(40000),
});

module.exports = {
  verifyEmailSchema,
  practiceSchema,
  interviewSchema,
  interviewAnswerSchema,
  assignmentSchema,
  submissionSchema,
  gradeSchema,
  documentSchema,
  registerSchema,
  loginSchema,
  googleAuthSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  contactSchema,
  aiChatSchema,
  conversationSchema,
  quizSchema,
  quizAttemptSchema,
  checkoutSchema,
  aiRecommendSchema,
  aiSearchSchema,
  aiLearningPathSchema,
  createCourseSchema,
  updateCourseSchema,
  sectionSchema,
  lessonSchema,
  articleSchema,
  enrollSchema,
  progressSchema,
  roleSchema,
  profileSchema,
  changePasswordSchema,
  reviewSchema,
  commentSchema,
  announcementSchema,
  noteSchema,
  flashcardSchema,
  cardReviewSchema,
};
