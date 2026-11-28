const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { Router } = require('express');
const { UserRole } = require('@prisma/client');
const { requireAuth, requireRoles } = require('../middlewares/auth.middleware');
const {
  videosService,
  ensureVideoUploadDir,
  VIDEO_UPLOAD_DIR,
} = require('../services/videos.service');
const { z } = require('zod');
const { coursesService } = require('../services/courses.service');
const { verifyVideoToken } = require('./lessons.routes');

const uploadRouter = Router();
ensureVideoUploadDir();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, VIDEO_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({ storage });

const uploadBodySchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().optional(),
  sectionId: z.string().trim().min(1),
  position: z.coerce.number().int().nonnegative(),
  isFree: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  duration: z.coerce.number().int().nonnegative().optional(),
});

uploadRouter.post(
  '/upload',
  requireAuth,
  requireRoles(UserRole.TEACHER, UserRole.ADMIN),
  upload.single('video'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'video file is required' });
      }

      const parsed = uploadBodySchema.safeParse(req.body);
      if (!parsed.success) {
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({
          message: 'Invalid request body',
          errors: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        });
      }

      const section = await videosService.findSectionWithCourse(
        parsed.data.sectionId,
      );
      if (!section) {
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(404).json({ message: 'Section not found' });
      }

      const canUpload = videosService.canUploadToSection(
        req.user.userId,
        req.user.role,
        section,
      );

      if (!canUpload) {
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(403).json({ message: 'Forbidden' });
      }

      const lesson = await videosService.createVideoLesson({
        title: parsed.data.title,
        description: parsed.data.description,
        sectionId: parsed.data.sectionId,
        position: parsed.data.position,
        isFree: parsed.data.isFree,
        duration: parsed.data.duration,
        videoUrl: `/api/videos/stream/${req.file.filename}`,
      });
      coursesService.afterCurriculumChange(section.course.id);

      return res.status(201).json(lesson);
    } catch (error) {
      return next(error);
    }
  },
);

uploadRouter.get('/stream/:filename', async (req, res, next) => {
  try {
    const filename = path.basename(req.params.filename);
    // Links come from GET /api/lessons/:id/video-url, which checks the viewer may watch the lesson.
    if (!verifyVideoToken(req.query.token, filename)) {
      return res.status(401).json({ message: 'Video link is missing or expired' });
    }
    const videoPath = path.join(VIDEO_UPLOAD_DIR, filename);

    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;
      const file = fs.createReadStream(videoPath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': 'video/mp4',
      });

      return file.pipe(res);
    }

    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
    });

    return fs.createReadStream(videoPath).pipe(res);
  } catch (error) {
    return next(error);
  }
});

module.exports = { videosRouter: uploadRouter };
