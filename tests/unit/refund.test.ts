import assert from 'node:assert';
import {
  computeRefundPlan,
  parseCancelList,
  sumRefundedAmount,
} from '../../src/app/api/merchant/invoice/cancel/refund';
import type { CancelItem } from '../../src/shared/types/acquiring';

function makeCancel(amount: number, status: CancelItem['status'] = 'success'): CancelItem {
  return {
    status,
    amount,
    ccy: 980,
    createdDate: '2026-01-01T00:00:00.000Z',
    modifiedDate: '2026-01-01T00:00:00.000Z',
  };
}

function runTests() {
  console.log('🧪 Running partial & full refund unit tests...');

  // Default full refund (no amount specified)
  const fullDefault = computeRefundPlan(10000, []);
  assert.strictEqual(fullDefault.ok, true);
  if (fullDefault.ok) {
    assert.strictEqual(fullDefault.refundAmount, 10000);
    assert.strictEqual(fullDefault.finalAmount, 0);
    assert.strictEqual(fullDefault.isFullRefund, true);
    assert.strictEqual(fullDefault.nextStatus, 'reversed');
  }

  // First partial refund keeps invoice in 'success' status
  const partial1 = computeRefundPlan(10000, [], 3000);
  assert.strictEqual(partial1.ok, true);
  if (partial1.ok) {
    assert.strictEqual(partial1.refundAmount, 3000);
    assert.strictEqual(partial1.refundedTotalBefore, 0);
    assert.strictEqual(partial1.refundedTotalAfter, 3000);
    assert.strictEqual(partial1.finalAmount, 7000);
    assert.strictEqual(partial1.isFullRefund, false);
    assert.strictEqual(partial1.nextStatus, 'success');
  }

  // Second partial refund accumulates correctly and still stays 'success'
  const partial2 = computeRefundPlan(10000, [makeCancel(3000)], 2500);
  assert.strictEqual(partial2.ok, true);
  if (partial2.ok) {
    assert.strictEqual(partial2.refundAmount, 2500);
    assert.strictEqual(partial2.refundedTotalBefore, 3000);
    assert.strictEqual(partial2.refundedTotalAfter, 5500);
    assert.strictEqual(partial2.finalAmount, 4500);
    assert.strictEqual(partial2.isFullRefund, false);
    assert.strictEqual(partial2.nextStatus, 'success');
  }

  // Final refund covering remaining balance transitions to 'reversed' with finalAmount 0
  const finalPartial = computeRefundPlan(10000, [makeCancel(3000), makeCancel(2500)], 4500);
  assert.strictEqual(finalPartial.ok, true);
  if (finalPartial.ok) {
    assert.strictEqual(finalPartial.refundAmount, 4500);
    assert.strictEqual(finalPartial.finalAmount, 0);
    assert.strictEqual(finalPartial.isFullRefund, true);
    assert.strictEqual(finalPartial.nextStatus, 'reversed');
  }

  // Reject over-refund
  const overRefund = computeRefundPlan(10000, [makeCancel(6000)], 4001);
  assert.strictEqual(overRefund.ok, false);
  if (!overRefund.ok) {
    assert.strictEqual(overRefund.errCode, 'INVALID_AMOUNT');
  }

  // Reject zero or negative amount
  const zeroRefund = computeRefundPlan(10000, [], 0);
  assert.strictEqual(zeroRefund.ok, false);
  const negRefund = computeRefundPlan(10000, [], -100);
  assert.strictEqual(negRefund.ok, false);

  // Reject refund when already fully refunded
  const alreadyRefunded = computeRefundPlan(10000, [makeCancel(10000)], 100);
  assert.strictEqual(alreadyRefunded.ok, false);
  if (!alreadyRefunded.ok) {
    assert.strictEqual(alreadyRefunded.errCode, 'ALREADY_REFUNDED');
  }

  // Non-success cancel items do not count toward refundedTotal
  assert.strictEqual(
    sumRefundedAmount([makeCancel(3000, 'success'), makeCancel(5000, 'failure'), makeCancel(1000, 'processing')]),
    3000
  );

  // parseCancelList handles invalid JSON gracefully
  assert.deepStrictEqual(parseCancelList(null), []);
  assert.deepStrictEqual(parseCancelList('not-json'), []);
  assert.strictEqual(parseCancelList(JSON.stringify([makeCancel(500)])).length, 1);

  console.log('✅ Partial & full refund unit tests passed!');
}

runTests();
