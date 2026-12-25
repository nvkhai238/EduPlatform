export type Role = "STUDENT" | "TEACHER" | "ADMIN";
export type Level = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type LessonType = "VIDEO" | "TEXT" | "QUIZ" | "ASSIGNMENT";
export type ArticleStatus = "DRAFT" | "PUBLISHED";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar?: string | null;
  bio?: string | null;
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface CourseCard {
  id: string;
  title: string;
  description: string;
  thumbnail: string | null;
  level: Level;
  price: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  teacher: { id: string; name: string };
  category: Category | null;
  _count: { sections: number; enrollments: number };
  rating: Rating;
}

export interface Lesson {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  videoUrl: string | null;
  duration: number | null;
  position: number;
  isFree: boolean;
  type: LessonType;
  sectionId: string;
  locked?: boolean;
}

export interface Section {
  id: string;
  title: string;
  order: number;
  courseId: string;
  lessons: Lesson[];
}

export interface CourseDetail extends Omit<CourseCard, "_count" | "teacher" | "rating"> {
  teacherId: string;
  categoryId: string | null;
  teacher: { id: string; name: string; bio: string | null; avatar: string | null };
  _count: { enrollments: number };
  sections: Section[];
  access: { canManage: boolean; enrolled: boolean; progress: number; status: string | null };
}

export interface ArticleCard {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  status: ArticleStatus;
  publishedAt: string | null;
  updatedAt: string;
  author: { id: string; name: string };
  category: Category | null;
}

export interface PublishedArticleCard extends ArticleCard {
  readingMinutes: number;
}

export interface Article extends PublishedArticleCard {
  content: string;
  categoryId: string | null;
  canManage: boolean;
  author: { id: string; name: string; bio?: string | null };
}

export interface LearningCourse {
  courseId: string;
  title: string;
  level: Level;
  category: string | null;
  status: string;
  progress: number;
  totalLessons: number;
  completedLessons: number;
  nextLesson: { id: string; title: string } | null;
  remainingMinutes: number;
}

export interface ClassInsight {
  courseId: string;
  title: string;
  published: boolean;
  students: number;
  completed: number;
  averageProgress: number;
  weakestLessons: { title: string; completions: number }[];
}

export interface Dashboard {
  role: Role;
  learning: {
    courses: LearningCourse[];
    completedLessons: number;
    streakDays: number;
    enrolled: number;
    completedCourses: number;
    activity: { day: string; count: number }[];
    badges: Badge[];
    dueCards: number;
  };
  teaching?: {
    courses: ClassInsight[];
    totalCourses: number;
    publishedCourses: number;
    totalStudents: number;
    averageProgress: number;
    articles: number;
  };
}

export interface LearningPath {
  goal: string | null;
  hoursPerWeek: number;
  totalWeeks: number;
  steps: {
    order: number;
    courseId: string;
    title: string;
    level: Level;
    status: "in-progress" | "up-next";
    reason: string;
    estimatedHours: number;
  }[];
  weeks: { week: number; minutes: number; courses: string[] }[];
}

export interface ChatSource {
  ref: number;
  title: string;
  sourceType: "COURSE" | "LESSON" | "ARTICLE";
  sourceId: string;
  courseId: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  meta?: {
    provider?: string;
    sources?: ChatSource[];
    tools?: string[];
    learningPath?: LearningPath | null;
    lessonId?: string | null;
    truncated?: boolean;
  } | null;
}

export interface Conversation {
  id: string;
  title: string;
  courseId: string | null;
  lessonId: string | null;
  updatedAt: string;
}

export interface QuizQuestion {
  id?: string;
  prompt: string;
  options: string[];
  position?: number;
  /** Only sent to the course owner. */
  correctIndex?: number;
  explanation?: string | null;
}

export interface Quiz {
  lessonId: string;
  questions: QuizQuestion[];
  lastAttempt: { score: number; passed: boolean; createdAt: string } | null;
}

export interface QuizResult {
  score: number;
  correct: number;
  total: number;
  passed: boolean;
  progress: number | null;
  results: { questionId: string; correct: boolean; explanation: string | null }[];
}

export type OrderStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED";

export interface Order {
  id: string;
  txnRef: string;
  amount: number;
  status: OrderStatus;
  provider: string;
  paidAt: string | null;
  createdAt: string;
  courseId: string;
  course: { id: string; title: string };
  student: { id: string; name: string; email: string };
}

export interface Rating {
  average: number | null;
  count: number;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  updatedAt: string;
  student: { id: string; name: string };
}

export interface LessonComment {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string; isTeacher: boolean };
  canDelete: boolean;
}

export interface LessonQuestion extends LessonComment {
  replies: LessonComment[];
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface Certificate {
  code: string;
  courseId: string | null;
  courseTitle: string;
  issuedAt: string;
}

export interface LessonRef {
  id: string;
  title: string;
  courseId: string;
  courseTitle: string;
}

export interface Note {
  content: string;
  updatedAt: string;
  lesson: LessonRef;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  box: number;
  dueAt: string;
  lesson: LessonRef | null;
}

export interface Badge {
  id: string;
  value: number;
  target: number;
  earned: boolean;
}

export interface AppNotification {
  id: string;
  type: "REVIEW" | "QUESTION" | "REPLY" | "ANNOUNCEMENT" | "CERTIFICATE" | "SUBMISSION" | "GRADED";
  data: Partial<Record<"name" | "course" | "lesson" | "excerpt" | "title", string>> & { rating?: number; score?: number };
  link: string;
  readAt: string | null;
  createdAt: string;
}

export interface PracticeSet {
  id: string;
  createdAt: string;
  questions: { prompt: string; options: string[] }[];
}

export interface PracticeOverview {
  topics: { lesson: LessonRef; answered: number; wrong: number }[];
  sets: { id: string; score: number; createdAt: string }[];
  /** The latest set when it is not submitted yet. */
  open: PracticeSet | null;
}

export interface PracticeResult {
  score: number;
  results: { correct: boolean; correctIndex: number; explanation: string | null; lesson: Omit<LessonRef, "courseTitle"> | null }[];
}

export type InterviewTopic = "frontend" | "backend" | "database" | "git" | "algorithms" | "behavioral";
export type InterviewLevel = "intern" | "junior" | "middle";

export interface InterviewSummary {
  id: string;
  topic: InterviewTopic;
  level: InterviewLevel;
  /** 0 to 100; null until the interview is finished. */
  score: number | null;
  createdAt: string;
}

export interface Interview extends InterviewSummary {
  total: number;
  turns: { question: string; answer?: string; score?: number; feedback?: string; better?: string }[];
  report: { summary: string; strengths: string[]; improvements: string[]; lessons: Omit<LessonRef, "courseTitle">[] } | null;
}

export interface CodeTest {
  /** A JavaScript expression, for example sum([1, 2]). */
  call: string;
  expected: unknown;
}

export interface Assignment {
  lessonId: string;
  kind: "ESSAY" | "CODE";
  starterCode: string | null;
  tests: CodeTest[];
  rubric: { name: string; points: number }[];
}

export interface Submission {
  id: string;
  content: string;
  /** Null while it waits for the teacher. */
  score: number | null;
  feedback: { summary: string; suggestions: string[]; criteria: { name: string; points: number; max: number; comment: string }[] } | null;
  gradedBy: "AI" | "TEACHER" | null;
  teacherNote: string | null;
  createdAt: string;
}

export interface TeacherSubmission extends Submission {
  student: { id: string; name: string };
  lesson: LessonRef;
}

export interface AiUsage {
  used: number;
  limit: number;
  /** The quota stays small until the email address is confirmed. */
  mustVerify: boolean;
}
