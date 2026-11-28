const { Router } = require('express');
const { OrderStatus, UserRole } = require('@prisma/client');
const { requireAuth, requireRoles } = require('../middlewares/auth.middleware');
const { validateBody } = require('../middlewares/validation.middleware');
const { paymentsService } = require('../services/payments.service');
const { checkoutSchema } = require('../validation/schemas');

const paymentsRouter = Router();

paymentsRouter.get('/config', (_req, res) => res.json(paymentsService.config()));

// Called by VNPay, server to server; authenticated by the signature, not a user token.
paymentsRouter.get('/vnpay/ipn', async (req, res) => {
  try {
    return res.json(await paymentsService.handleIpn(req.query));
  } catch (error) {
    console.error('VNPay IPN failed:', error);
    return res.json({ RspCode: '99', Message: 'Unknown error' });
  }
});

paymentsRouter.post('/checkout', requireAuth, validateBody(checkoutSchema), async (req, res, next) => {
  try {
    // VNPay rejects IPv6 loopback; normalize the common local forms.
    const ip = String(req.ip || '127.0.0.1').replace(/^::ffff:/, '').replace(/^::1$/, '127.0.0.1');
    return res.status(201).json(await paymentsService.checkout(req.user, req.body.courseId, ip));
  } catch (error) {
    return next(error);
  }
});

paymentsRouter.get('/orders', requireAuth, requireRoles(UserRole.ADMIN), async (req, res, next) => {
  try {
    const status = Object.values(OrderStatus).includes(req.query.status) ? req.query.status : undefined;
    return res.json(await paymentsService.listOrders({ status }));
  } catch (error) {
    return next(error);
  }
});

paymentsRouter.get('/orders/:txnRef', requireAuth, async (req, res, next) => {
  try {
    return res.json(await paymentsService.getOrder(req.user, req.params.txnRef));
  } catch (error) {
    return next(error);
  }
});

module.exports = { paymentsRouter };
