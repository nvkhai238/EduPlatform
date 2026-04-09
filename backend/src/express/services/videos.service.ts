// import fs from 'fs';
// import path from 'path';
// import { LessonType, UserRole } from '@prisma/client';
// import { prisma } from '../lib/prisma';

// export const VIDEO_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'videos');

// export function ensureVideoUploadDir() {
//   if (!fs.existsSync(VIDEO_UPLOAD_DIR)) {
//     fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });
//   }
// }

// export const videosService = {
//   async createVideoLesson(data: {
//     title: string;
//     description?: string;
//     sectionId: string;
//     position: number;
//     isFree?: boolean;
//     duration?: number;
//     videoUrl: string;
//   }) {
//     return prisma.lesson.create({
//       data: {
//         title: data.title,
//         description: data.description,
//         sectionId: data.sectionId,
//         position: data.position,
//         isFree: data.isFree,
//         duration: data.duration,
//         type: LessonType.VIDEO,
//         videoUrl: data.videoUrl,
//       },
//     });
//   },

//   findSectionWithCourse(sectionId: string) {
//     return prisma.section.findUnique({
//       where: { id: sectionId },
//       include: {
//         course: {
//           select: {
//             id: true,
//             teacherId: true,
//           },
//         },
//       },
//     });
//   },

//   canUploadToSection(
//     userId: string,
//     role: UserRole,
//     section: { course: { teacherId: string } },
//   ) {
//     if (role === UserRole.ADMIN) {
//       return true;
//     }

//     return section.course.teacherId === userId;
//   },
// };
