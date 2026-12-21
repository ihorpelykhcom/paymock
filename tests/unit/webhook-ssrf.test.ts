import assert from 'node:assert';
import { isSafeWebhookUrl } from '../../src/server/webhook';

function runTests() {
  console.log('🧪 Running webhook SSRF unit tests...');

  const blocked = [
    'http://localhost/hook',
    'https://sub.localhost/hook',
    'http://127.0.0.1/hook',
    'http://127.0.0.2:8080/hook',
    'http://127.1/hook',
    'http://0.0.0.0/hook',
    'http://0/hook',
    'http://[::1]/hook',
    'http://[::]/hook',
    'http://[0:0:0:0:0:0:0:1]/hook',
    'http://[::ffff:127.0.0.1]/hook',
    'http://[::ffff:7f00:0001]/hook',
    'http://[::ffff:169.254.169.254]/hook',
    'http://[fe80::1]/hook',
    'http://[fc00::1]/hook',
    'http://[fd12:3456:789a::1]/hook',
    'http://169.254.169.254/latest/meta-data/',
    'http://2130706433/hook', // 127.0.0.1 decimal
    'http://0x7f000001/hook', // 127.0.0.1 hex
    'http://0177.0.0.1/hook', // 127.0.0.1 octal
    'http://0x7f.0.0.1/hook', // 127.0.0.1 mixed hex
    'http://service.local/hook',
    'http://db.internal/hook',
    'file:///etc/passwd',
    'ftp://example.com/hook',
    'not-a-url',
  ];

  for (const url of blocked) {
    assert.strictEqual(isSafeWebhookUrl(url), false, `expected blocked URL: ${url}`);
  }

  const allowed = [
    'https://example.com/webhook',
    'https://api.merchant.ua/paymock/callback?env=prod',
    'http://93.184.216.34/webhook',
    'https://hooks.slack.com/services/T000/B000/XXXX',
  ];

  for (const url of allowed) {
    assert.strictEqual(isSafeWebhookUrl(url), true, `expected allowed URL: ${url}`);
  }

  const prevEnv = process.env.NODE_ENV;
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    assert.strictEqual(isSafeWebhookUrl('http://10.0.0.1/hook'), false, 'blocks 10.0.0.1 in production');
    assert.strictEqual(isSafeWebhookUrl('http://192.168.1.1/hook'), false, 'blocks 192.168.1.1 in production');
    assert.strictEqual(isSafeWebhookUrl('http://172.16.0.1/hook'), false, 'blocks 172.16.0.1 in production');
    assert.strictEqual(isSafeWebhookUrl('http://172.31.255.254/hook'), false, 'blocks 172.31.255.254 in production');
    assert.strictEqual(isSafeWebhookUrl('http://172.32.0.1/hook'), true, 'allows 172.32.0.1 in production');
    assert.strictEqual(isSafeWebhookUrl('http://[::ffff:10.0.0.1]/hook'), false, 'blocks mapped 10.0.0.1 in production');
  } finally {
    if (prevEnv === undefined) {
      delete (process.env as Record<string, string | undefined>).NODE_ENV;
    } else {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    }
  }

  console.log('✅ Webhook SSRF unit tests passed!');
}

runTests();
