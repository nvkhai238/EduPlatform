const nodemailer = require('nodemailer');

const appUrl = () => process.env.CORS_ORIGIN || 'http://localhost:5173';

const verifyUrl = (token) => `${appUrl()}/verify-email?token=${token}`;

const mailService = {
  isEnabled() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
  },

  /** Sends from the SMTP mailbox itself, because the server refuses any other sender. */
  async send(message) {
    const port = Number(process.env.SMTP_PORT || 465);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    await transport.sendMail({
      from: { name: 'EduPlatform', address: process.env.SMTP_USER },
      ...message,
    });
  },

  /**
   * Sends without blocking the request; a mail failure never fails a signup or a payment.
   * shortcut: no retry, a failed mail is only logged; use a job queue when delivery must be guaranteed.
   */
  sendInBackground(message) {
    if (!this.isEnabled()) return;
    this.send(message).catch((error) => console.error(`Mail "${message.subject}" failed:`, error.message));
  },

  // The name is chosen by whoever signs up, possibly with someone else's address, so it stays out of the mail.
  sendWelcome(to, verifyToken) {
    this.sendInBackground({
      to,
      subject: 'Chào mừng bạn đến với EduPlatform',
      text: `Chào bạn,

Tài khoản EduPlatform của bạn đã sẵn sàng. Bắt đầu học tại: ${appUrl()}/courses
${verifyToken ? `
Xác minh email để dùng đủ hạn mức AI mỗi ngày (liên kết có hiệu lực 7 ngày):
${verifyUrl(verifyToken)}
` : ''}
Nếu bạn không tạo tài khoản này, đừng mở liên kết xác minh và hãy trả lời email này để chúng tôi hỗ trợ.

---
Your EduPlatform account is ready. Start learning at the first link.${verifyToken ? ' Open the second one to verify your email and unlock the full daily AI quota.' : ''}
If you did not create this account, do not open the verification link and reply to this email.
`,
    });
  },

  sendVerification(to, token) {
    this.sendInBackground({
      to,
      subject: 'Xác minh email EduPlatform',
      text: `Chào bạn,

Mở liên kết sau để xác minh email (hiệu lực 7 ngày):
${verifyUrl(token)}

Nếu bạn không tạo tài khoản EduPlatform, hãy bỏ qua email này.

---
Open the link above to verify your email (valid for 7 days).
If you did not create an EduPlatform account, ignore this email.
`,
    });
  },

  sendPasswordReset(to, token) {
    this.sendInBackground({
      to,
      subject: 'Đặt lại mật khẩu EduPlatform',
      text: `Chào bạn,

Mở liên kết sau để đặt mật khẩu mới (hiệu lực 30 phút, dùng một lần):
${appUrl()}/reset-password?token=${token}

Nếu bạn không yêu cầu, hãy bỏ qua email này. Mật khẩu của bạn không thay đổi.

---
Open the link above to set a new password (valid for 30 minutes, single use).
If you did not ask for this, ignore this email.
`,
    });
  },

  sendPurchaseReceipt(to, { txnRef, amount, courseId, courseTitle }) {
    this.sendInBackground({
      to,
      subject: 'Xác nhận mua khóa học trên EduPlatform',
      text: `Chào bạn,

Thanh toán của bạn đã thành công.

Khóa học: ${courseTitle}
Số tiền: ${amount.toLocaleString('vi-VN')} VND
Mã giao dịch: ${txnRef}

Vào học: ${appUrl()}/learn/${courseId}

---
Your payment was successful. Open the link above to start the course.
`,
    });
  },

  /** Awaited by the caller: the visitor must know when the message did not go out. */
  sendContact({ name, email, message }) {
    return this.send({
      to: process.env.SMTP_USER,
      replyTo: { name, address: email },
      subject: `Liên hệ từ ${name}`,
      text: `Họ tên: ${name}\nEmail: ${email}\n\n${message}\n`,
    });
  },
};

module.exports = { mailService };
