// import { CourseLevel, UserRole } from '@prisma/client';
// import { z } from 'zod';

// export const registerSchema = z.object({
//   email: z.string().trim().email(),
//   password: z.string().min(6),
//   name: z.string().trim().min(1),
//   role: z.nativeEnum(UserRole).optional(),
// });

// export const loginSchema = z.object({
//   email: z.string().trim().email(),
//   password: z.string().min(1),
// });

// export const googleAuthSchema = z.object({
//   token: z.string().min(1),
// });

// export const aiChatSchema = z.object({
//   message: z.string().trim().min(1),
// });

// export const aiRecommendSchema = z.object({
//   userId: z.string().trim().min(1),
// });

// export const createCourseSchema = z.object({
//   title: z.string().trim().min(1),
//   description: z.string().trim().min(1),
//   thumbnail: z.string().trim().url().optional(),
//   level: z.nativeEnum(CourseLevel).optional(),
//   price: z.number().nonnegative().optional(),
//   isPublished: z.boolean().optional(),
//   categoryId: z.string().trim().min(1).optional(),
// });

// export const updateCourseSchema = createCourseSchema.partial();

// export const enrollSchema = z.object({
//   courseId: z.string().trim().min(1),
// });
