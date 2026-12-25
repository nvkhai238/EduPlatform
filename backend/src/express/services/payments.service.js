const crypto = require('node:crypto');
const { EnrollmentStatus, OrderStatus, UserRole } = require('@prisma/client');
const { prisma } = require('../lib/prisma');
const { buildPaymentUrl, verify, isVnpayEnabled } = require('../lib/vnpay');
const { httpError } = require('../middlewares/error.middleware');
const { enrollmentsService } = require('./enrollments.service');
const { mailService } = require('./mail.service');

const orderSelect = {
  id: true,
  txnRef: true,
  amount: true,
  status: true,
  provider: true,
  paidAt: true,
  createdAt: true,
  courseId: true,
  course: { select: { id: true, title: true } },
  student: { select: { id: true, name: true, email: true } },
};

// VNPay IPN response codes.
const IPN = {
  ok: { RspCode: '00', Message: 'Confirm Success' },
  notFound: { RspCode: '01', Message: 'Order not found' },
  alreadyConfirmed: { RspCode: '02', Message: 'Order already confirmed' },
  invalidAmount: { RspCode: '04', Message: 'Invalid amount' },
  invalidSignature: { RspCode: '97', Message: 'Invalid signature' },
};

const paymentsService = {
  config() {
    return { enabled: isVnpayEnabled(), provider: 'vnpay', currency: 'VND' };
  },

  /** Free courses enroll right away; paid ones get a PENDING order and a signed VNPay URL. */
  async checkout(user, courseId, ipAddr) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true, price: true, isPublished: true },
    });
    if (!course || !course.isPublished) throw httpError(404, 'Course not found');

    const enrollment = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId: user.userId, courseId } },
      select: { status: true },
    });
    if (enrollment && enrollment.status !== EnrollmentStatus.DROPPED) throw httpError(409, 'Already enrolled');

    const amount = Math.round(course.price);
    if (amount <= 0 || enrollment) {
      // A dropped student re-joins without paying again.
      await enrollmentsService.enroll(user.userId, courseId);
      return { enrolled: true };
    }
    if (!isVnpayEnabled()) throw httpError(503, 'Online payment is not configured');

    const id = crypto.randomUUID();
    const txnRef = id.replace(/-/g, '');
    const order = await prisma.order.create({
      data: { id, studentId: user.userId, courseId, amount, txnRef },
      select: { id: true },
    });

    const paymentUrl = buildPaymentUrl({
      txnRef,
      amount,
      orderInfo: `Thanh toan khoa hoc ${txnRef}`,
      ipAddr,
    });
    return { enrolled: false, orderId: order.id, txnRef, paymentUrl };
  },

  /**
   * VNPay server-to-server callback, the only place an order becomes PAID. Idempotent: a repeated
   * call for a settled order changes nothing.
   */
  async handleIpn(query) {
    if (!verify(query)) return IPN.invalidSignature;

    const order = await prisma.order.findUnique({
      where: { txnRef: String(query.vnp_TxnRef || '') },
      include: { student: { select: { email: true } }, course: { select: { title: true } } },
    });
    if (!order) return IPN.notFound;
    if (Number(query.vnp_Amount) !== order.amount * 100) return IPN.invalidAmount;
    if (order.status !== OrderStatus.PENDING) return IPN.alreadyConfirmed;

    const success = query.vnp_ResponseCode === '00' && query.vnp_TransactionStatus === '00';
    const paidNow = await prisma.$transaction(async (tx) => {
      // The status guard makes concurrent IPN deliveries settle the order once.
      const { count } = await tx.order.updateMany({
        where: { id: order.id, status: OrderStatus.PENDING },
        data: {
          status: success ? OrderStatus.PAID : OrderStatus.FAILED,
          paidAt: success ? new Date() : null,
          providerTxn: query.vnp_TransactionNo ? String(query.vnp_TransactionNo) : null,
          raw: query,
        },
      });
      if (!count || !success) return false;
      await tx.enrollment.upsert({
        where: { studentId_courseId: { studentId: order.studentId, courseId: order.courseId } },
        create: { studentId: order.studentId, courseId: order.courseId },
        update: { status: EnrollmentStatus.ACTIVE },
      });
      return true;
    });
    if (paidNow) {
      mailService.sendPurchaseReceipt(order.student.email, {
        txnRef: order.txnRef,
        amount: order.amount,
        courseId: order.courseId,
        courseTitle: order.course.title,
      });
    }
    return IPN.ok;
  },

  async getOrder(user, txnRef) {
    const order = await prisma.order.findUnique({ where: { txnRef }, select: orderSelect });
    if (!order || (user.role !== UserRole.ADMIN && order.student.id !== user.userId)) {
      throw httpError(404, 'Order not found');
    }
    return order;
  },

  listOrders({ status } = {}) {
    return prisma.order.findMany({
      where: status ? { status } : {},
      select: orderSelect,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  },
};

module.exports = { paymentsService, IPN };
