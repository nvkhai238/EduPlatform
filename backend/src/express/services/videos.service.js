const fs = require('fs');
const path = require('path');
const { LessonType, UserRole } = require('@prisma/client');
const { prisma } = require('../lib/prisma');

const VIDEO_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'videos');

function ensureVideoUploadDir() {
  if (!fs.existsSync(VIDEO_UPLOAD_DIR)) {
    fs.mkdirSync(VIDEO_UPLOAD_DIR, { recursive: true });
  }
}

const videosService = {
  createVideoLesson(data) {
    return prisma.lesson.create({
      data: {
        title: data.title,
        description: data.description,
        sectionId: data.sectionId,
        position: data.position,
        isFree: data.isFree,
        duration: data.duration,
        type: LessonType.VIDEO,
        videoUrl: data.videoUrl,
      },
    });
  },

  findSectionWithCourse(sectionId) {
    return prisma.section.findUnique({
      where: { id: sectionId },
      include: {
        course: {
          select: {
            id: true,
            teacherId: true,
          },
        },
      },
    });
  },

  canUploadToSection(userId, role, section) {
    if (role === UserRole.ADMIN) {
      return true;
    }

    return section.course.teacherId === userId;
  },
};

module.exports = {
  videosService,
  ensureVideoUploadDir,
  VIDEO_UPLOAD_DIR,
};
