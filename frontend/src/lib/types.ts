export type Role = "STUDENT" | "TEACHER" | "ADMIN";
export type Level = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type LessonType = "VIDEO" | "TEXT" | "QUIZ";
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

export interface CourseDetail extends Omit<CourseCard, "_count" | "teacher"> {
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

export interface Article extends ArticleCard {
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
  } | null;
}
