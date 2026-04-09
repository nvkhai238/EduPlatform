// import { EnrollmentStatus } from '@prisma/client';
// import { prisma } from '../lib/prisma';

// export const enrollmentsService = {
//   async enroll(studentId: string, courseId: string) {
//     const existing = await prisma.enrollment.findUnique({
//       where: { studentId_courseId: { studentId, courseId } },
//     });

//     if (existing) {
//       if (existing.status === EnrollmentStatus.DROPPED) {
//         return prisma.enrollment.update({
//           where: { id: existing.id },
//           data: { status: EnrollmentStatus.ACTIVE },
//           include: {
//             course: true,
//           },
//         });
//       }

//       throw new Error('ALREADY_ENROLLED');
//     }

//     return prisma.enrollment.create({
//       data: {
//         studentId,
//         courseId,
//       },
//       include: {
//         course: true,
//       },
//     });
//   },

//   listMyEnrollments(studentId: string) {
//     return prisma.enrollment.findMany({
//       where: {
//         studentId,
//         status: {
//           not: EnrollmentStatus.DROPPED,
//         },
//       },
//       include: {
//         course: {
//           include: {
//             teacher: {
//               select: {
//                 id: true,
//                 name: true,
//               },
//             },
//           },
//         },
//       },
//       orderBy: { enrolledAt: 'desc' },
//     });
//   },

//   dropCourse(studentId: string, courseId: string) {
//     return prisma.enrollment.update({
//       where: { studentId_courseId: { studentId, courseId } },
//       data: {
//         status: EnrollmentStatus.DROPPED,
//       },
//     });
//   },
// };
