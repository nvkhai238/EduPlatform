// import { Router } from 'express';
// import { requireAuth } from '../middlewares/auth.middleware';
// import { validateBody } from '../middlewares/validation.middleware';
// import { enrollmentsService } from '../services/enrollments.service';
// import { enrollSchema } from '../validation/schemas';
// import { AuthenticatedRequest } from '../types/auth.types';

// export const enrollmentsRouter = Router();

// enrollmentsRouter.use(requireAuth);

// enrollmentsRouter.post('/', validateBody(enrollSchema), async (req: AuthenticatedRequest, res, next) => {
//   try {
//     const { courseId } = req.body;
//     const enrollment = await enrollmentsService.enroll(req.user!.userId, courseId);
//     return res.status(201).json(enrollment);
//   } catch (error) {
//     if (error instanceof Error && error.message === 'ALREADY_ENROLLED') {
//       return res.status(409).json({ message: 'Already enrolled' });
//     }
//     return next(error);
//   }
// });

// enrollmentsRouter.get('/my', async (req: AuthenticatedRequest, res, next) => {
//   try {
//     const enrollments = await enrollmentsService.listMyEnrollments(req.user!.userId);
//     return res.json(enrollments);
//   } catch (error) {
//     return next(error);
//   }
// });

// enrollmentsRouter.delete('/:courseId', async (req: AuthenticatedRequest, res, next) => {
//   try {
//     await enrollmentsService.dropCourse(req.user!.userId, req.params.courseId);
//     return res.status(204).send();
//   } catch (error) {
//     return next(error);
//   }
// });
