import assert from 'node:assert';
import { checkoutActionSchema } from '../../src/app/pay/[invoiceId]/action/schema';

function runTests() {
  console.log('🧪 Running checkout action validation tests...');

  for (const action of ['success', 'failure', 'expired', 'processing']) {
    const parsed = checkoutActionSchema.safeParse({ action });
    assert.strictEqual(parsed.success, true, `expected '${action}' to be valid`);
    if (parsed.success) {
      assert.strictEqual(parsed.data.action, action);
    }
  }

  const invalidCases = [
    {},
    { action: '' },
    { action: 'paid' },
    { action: 'SUCCESS' },
    { action: 'refund' },
    { action: 123 },
    { action: null },
    null,
    'success',
  ];

  for (const input of invalidCases) {
    const parsed = checkoutActionSchema.safeParse(input);
    assert.strictEqual(
      parsed.success,
      false,
      `expected invalid input to fail: ${JSON.stringify(input)}`
    );
  }

  console.log('✅ Checkout action validation tests passed!');
}

runTests();
