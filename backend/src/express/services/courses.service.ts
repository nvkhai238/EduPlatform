import { CourseLevel, UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma';

type CreateCourseInput = {
  title: string;
  description: string;
  thumbnail?: string;
  level?: string;
  price?: number;
  isPublished?: boolean;
  categoryId?: string;
  teacherId: string;
};
// type CreateCourseInput = {
//   title: string;
//   description: string;
//   thumbnail?: string;
//   level?: CourseLevel;
//   price?: number;
//   isPublished?: boolean;
//   categoryId?: string;
//   teacherId: string;
// };

// type UpdateCourseInput = Partial<Omit<CreateCourseInput, 'teacherId'>>;

// export const coursesService = {
//   createCourse(data: CreateCourseInput) {
//     return prisma.course.create({
//       data,
//       include: {
//         teacher: {
//           select: {
//             id: true,
//             name: true,
//             email: true,
//           },
//         },
//         category: true,
//       },
//     });
//   },

//   listCourses() {
//     return prisma.course.findMany({
//       where: { isPublished: true },
//       include: {
//         teacher: {
//           select: {
//             id: true,
//             name: true,
//           },
//         },
//         category: true,
//         _count: {
//           select: {
//             sections: true,
//             enrollments: true,
//           },
//         },
//       },
//       orderBy: { createdAt: 'desc' },
//     });
//   },

//   listCoursesForTeacher(teacherId: string) {
//     return prisma.course.findMany({
//       where: { teacherId },
//       include: {
//         category: true,
//         _count: {
//           select: {
//             sections: true,
//             enrollments: true,
//           },
//         },
//       },
//       orderBy: { createdAt: 'desc' },
//     });
//   },

//   findCourseById(courseId: string) {
//     return prisma.course.findUnique({
//       where: { id: courseId },
//       include: {
//         teacher: {
//           select: {
//             id: true,
//             name: true,
//             email: true,
//           },
//         },
//         category: true,
//         sections: {
//           include: {
//             lessons: {
//               orderBy: { position: 'asc' },
//             },
//           },
//           orderBy: { order: 'asc' },
//         },
//       },
//     });
//   },

//   async updateCourse(courseId: string, data: UpdateCourseInput) {
//     return prisma.course.update({
//       where: { id: courseId },
//       data,
//       include: {
//         teacher: {
//           select: {
//             id: true,
//             name: true,
//           },
//         },
//         category: true,
//       },
//     });
//   },

//   deleteCourse(courseId: string) {
//     return prisma.course.delete({ where: { id: courseId } });
//   },

//   async canManageCourse(userId: string, role: UserRole, courseId: string) {
//     if (role === UserRole.ADMIN) {
//       return true;
//     }

//     const course = await prisma.course.findUnique({
//       where: { id: courseId },
//       select: { teacherId: true },
//     });

//     if (!course) {
//       return false;
//     }

//     return course.teacherId === userId;
//   },
// };
