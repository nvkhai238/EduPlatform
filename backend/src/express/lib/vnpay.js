// VNPay payment gateway v2.1.0: build signed payment URLs and verify IPN/return parameters.
// Signing follows VNPay's Node.js sample: sort keys, form-encode values (space as "+"), HMAC-SHA512.
const crypto = require('node:crypto');

const config = () => ({
  tmnCode: process.env.VNPAY_TMN_CODE,
  secret: process.env.VNPAY_HASH_SECRET,
  url: process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  returnUrl:
    process.env.VNPAY_RETURN_URL ||
    `${process.env.CORS_ORIGIN || 'http://localhost:5173'}/payment/result`,
});

const isVnpayEnabled = () => Boolean(config().tmnCode && config().secret);

function signData(params) {
  return Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(params[key])).replace(/%20/g, '+')}`)
    .join('&');
}

const hmac = (secret, data) => crypto.createHmac('sha512', secret).update(Buffer.from(data, 'utf-8')).digest('hex');

/** yyyyMMddHHmmss in Vietnam time (GMT+7), as VNPay expects. */
function vnDate(date) {
  return new Date(date.getTime() + 7 * 3600 * 1000).toISOString().replace(/[-:T]/g, '').slice(0, 14);
}

function buildPaymentUrl({ txnRef, amount, orderInfo, ipAddr, now = new Date(), secret, tmnCode }) {
  const cfg = config();
  const params = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode || cfg.tmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: 'other',
    // VNPay amounts are in VND x 100.
    vnp_Amount: amount * 100,
    vnp_ReturnUrl: cfg.returnUrl,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: vnDate(now),
    vnp_ExpireDate: vnDate(new Date(now.getTime() + 15 * 60 * 1000)),
  };
  const data = signData(params);
  return `${cfg.url}?${data}&vnp_SecureHash=${hmac(secret || cfg.secret, data)}`;
}

/** Signs a parameter object (used by tests to fake VNPay callbacks). */
function sign(params, secret = config().secret) {
  return { ...params, vnp_SecureHash: hmac(secret, signData(params)) };
}

/** True when vnp_SecureHash matches the other vnp_ parameters. */
function verify(query, secret = config().secret) {
  const { vnp_SecureHash: given, vnp_SecureHashType: _type, ...rest } = query || {};
  if (!given || !secret) return false;
  const params = Object.fromEntries(Object.entries(rest).filter(([key]) => key.startsWith('vnp_')));
  const expected = Buffer.from(hmac(secret, signData(params)));
  const actual = Buffer.from(String(given).toLowerCase());
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

module.exports = { buildPaymentUrl, verify, sign, signData, vnDate, isVnpayEnabled };
