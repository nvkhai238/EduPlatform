import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { aiService } from '../services/ai.service';
import { validateBody } from '../middlewares/validation.middleware';
import { aiChatSchema, aiRecommendSchema } from '../validation/schemas';

export const aiRouter = Router();

aiRouter.use(requireAuth);

aiRouter.post('/chat', validateBody(aiChatSchema), async (req, res, next) => {
  try {
    const { message } = req.body;

    const response = await aiService.chat(message);
    return res.json(response);
  } catch (error) {
    return next(error);
  }
});

aiRouter.post(
  '/recommend',
  validateBody(aiRecommendSchema),
  async (req, res, next) => {
    try {
      const { userId } = req.body;

      const response = await aiService.recommendCourses(userId);
      return res.json(response);
    } catch (error) {
      return next(error);
    }
  },
);
