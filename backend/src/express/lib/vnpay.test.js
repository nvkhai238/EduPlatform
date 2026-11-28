const test = require('node:test');
const assert = require('node:assert/strict');
const { buildPaymentUrl, verify, sign, signData, vnDate } = require('./vnpay');

const secret = 'TESTSECRET';

test('signData sorts keys, drops empty values and encodes spaces as +', () => {
  assert.equal(signData({ b: 'x y', a: '1', c: '' }), 'a=1&b=x+y');
});

test('vnDate formats in GMT+7', () => {
  assert.equal(vnDate(new Date('2026-01-01T17:30:05Z')), '20260102003005');
});

test('payment URL carries a hash that verify accepts', () => {
  const url = new URL(
    buildPaymentUrl({ txnRef: 'abc', amount: 199000, orderInfo: 'Thanh toan khoa hoc', ipAddr: '127.0.0.1', secret, tmnCode: 'TMN' }),
  );
  const query = Object.fromEntries(url.searchParams);
  assert.equal(query.vnp_Amount, '19900000');
  assert.equal(query.vnp_TmnCode, 'TMN');
  assert.equal(verify(query, secret), true);
});

test('verify rejects tampered params, wrong secret and missing hash', () => {
  const signed = sign({ vnp_TxnRef: 'abc', vnp_Amount: '100', vnp_ResponseCode: '00' }, secret);
  assert.equal(verify(signed, secret), true);
  assert.equal(verify({ ...signed, vnp_Amount: '1' }, secret), false);
  assert.equal(verify(signed, 'other'), false);
  assert.equal(verify({ vnp_TxnRef: 'abc' }, secret), false);
});
