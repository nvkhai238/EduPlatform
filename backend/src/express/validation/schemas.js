const { CourseLevel, UserRole } = require('@prisma/client');
const { z } = require('zod');

const registerSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
  name: z.string().trim().min(1),
  role: z.nativeEnum(UserRole).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const googleAuthSchema = z.object({
  token: z.string().min(1),
});

const aiChatSchema = z.object({
  message: z.string().trim().min(1),
});

const aiRecommendSchema = z.object({
  userId: z.string().trim().min(1),
});

const createCourseSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  thumbnail: z.string().trim().url().optional(),
  level: z.nativeEnum(CourseLevel).optional(),
  price: z.number().nonnegative().optional(),
  isPublished: z.boolean().optional(),
  categoryId: z.string().trim().min(1).optional(),
});

const updateCourseSchema = createCourseSchema.partial();

const enrollSchema = z.object({
  courseId: z.string().trim().min(1),
});

module.exports = {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  aiChatSchema,
  aiRecommendSchema,
  createCourseSchema,
  updateCourseSchema,
  enrollSchema,
};
