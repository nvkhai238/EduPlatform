const { Router } = require('express');
const { rateLimit } = require('../middlewares/rate-limit.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { mailService } = require('../services/mail.service');
const { contactSchema } = require('../validation/schemas');

const contactRouter = Router();

contactRouter.post('/', rateLimit({ max: 5 }), validateBody(contactSchema), async (req, res) => {
  if (!mailService.isEnabled()) return res.status(503).json({ message: 'Email is not configured' });
  try {
    await mailService.sendContact(req.body);
    return res.status(204).end();
  } catch (error) {
    console.error('Contact mail failed:', error.message);
    return res.status(502).json({ message: 'Could not send the message' });
  }
});

module.exports = { contactRouter };
