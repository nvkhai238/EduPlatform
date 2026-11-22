const { Router } = require('express');
const { UserRole } = require('@prisma/client');
const {
  optionalAuth,
  requireAuth,
  requireRoles,
} = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { articlesService } = require('../services/articles.service');
const { articleSchema } = require('../validation/schemas');

const articlesRouter = Router();
const staffOnly = [requireAuth, requireRoles(UserRole.TEACHER, UserRole.ADMIN)];

articlesRouter.get('/', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : undefined;
    return res.json(await articlesService.listPublished({ q }));
  } catch (error) {
    return next(error);
  }
});

articlesRouter.get('/mine', ...staffOnly, async (req, res, next) => {
  try {
    return res.json(await articlesService.listForAuthor(req.user));
  } catch (error) {
    return next(error);
  }
});

articlesRouter.get('/:idOrSlug', optionalAuth, async (req, res, next) => {
  try {
    const article = await articlesService.getForViewer(req.params.idOrSlug, req.user);
    if (!article) return res.status(404).json({ message: 'Article not found' });
    return res.json(article);
  } catch (error) {
    return next(error);
  }
});

articlesRouter.post('/', ...staffOnly, validateBody(articleSchema), async (req, res, next) => {
  try {
    return res.status(201).json(await articlesService.create(req.user.userId, req.body));
  } catch (error) {
    return next(error);
  }
});

/** Loads the article into req.article and enforces author-or-admin. */
async function loadOwnedArticle(req, res, next) {
  try {
    const article = await articlesService.findById(req.params.id);
    if (!article) return res.status(404).json({ message: 'Article not found' });
    if (!articlesService.canManage(req.user, article)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    req.article = article;
    return next();
  } catch (error) {
    return next(error);
  }
}

articlesRouter.patch(
  '/:id',
  ...staffOnly,
  loadOwnedArticle,
  validateBody(articleSchema.partial()),
  async (req, res, next) => {
    try {
      return res.json(await articlesService.update(req.article, req.body));
    } catch (error) {
      return next(error);
    }
  },
);

articlesRouter.delete('/:id', ...staffOnly, loadOwnedArticle, async (req, res, next) => {
  try {
    await articlesService.remove(req.article.id);
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

module.exports = { articlesRouter };
