import { WebhooksRepository } from '@/server/db/webhooks.repository';
import { ProjectsRepository } from '@/server/db/projects.repository';
import { generateWebhookLogId } from '@/shared/utils/id';
import { logger } from '@/shared/logger';
import { toInvoiceStatusResponse } from '@/shared/services/invoice-mapper';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { hmacSha256Hex } from '@/server/auth/project-token';
import type { InvoiceRecord, WebhookLogRecord } from '@/shared/types/models';

export const MAX_WEBHOOK_BODY_BYTES = 64 * 1024;

export const MAX_WEBHOOK_RESPONSE_BYTES = 8 * 1024;

export const MAX_WEBHOOK_REDIRECTS = 1;

async function readBodyCapped(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) return '';

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let truncated = false;

  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      const remaining = maxBytes - total;
      if (value.length > remaining) {
        chunks.push(value.slice(0, remaining));
        total += remaining;
        truncated = true;
        break;
      }

      chunks.push(value);
      total += value.length;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  const text = new TextDecoder().decode(merged);
  return truncated ? `${text}…[truncated]` : text;
}

function parseIpv4Octets(host: string): [number, number, number, number] | null {
  const parts = host.split('.');
  if (parts.length < 1 || parts.length > 4) return null;

  const parsePart = (part: string): number | null => {
    if (!part) return null;
    if (/^0x[0-9a-f]+$/i.test(part)) {
      const val = Number.parseInt(part, 16);
      return Number.isFinite(val) ? val : null;
    }
    if (/^0[0-7]+$/.test(part)) {
      const val = Number.parseInt(part, 8);
      return Number.isFinite(val) ? val : null;
    }
    if (/^\d+$/.test(part)) {
      const val = Number.parseInt(part, 10);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  };

  const nums: number[] = [];
  for (const part of parts) {
    const parsed = parsePart(part);
    if (parsed === null || parsed < 0) return null;
    nums.push(parsed);
  }

  if (nums.length === 1) {
    const n = nums[0];
    if (n > 0xffffffff) return null;
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  }

  if (nums.length === 2) {
    if (nums[0] > 255 || nums[1] > 0xffffff) return null;
    return [nums[0], (nums[1] >>> 16) & 255, (nums[1] >>> 8) & 255, nums[1] & 255];
  }

  if (nums.length === 3) {
    if (nums[0] > 255 || nums[1] > 255 || nums[2] > 0xffff) return null;
    return [nums[0], nums[1], (nums[2] >>> 8) & 255, nums[2] & 255];
  }

  if (nums.some((n) => n > 255)) return null;
  return [nums[0], nums[1], nums[2], nums[3]];
}

function isBlockedIpv4(octets: [number, number, number, number]): boolean {
  const [a, b] = octets;
  if (a === 0 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (process.env.NODE_ENV === 'production') {
    if (a === 10) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  return false;
}

function extractMappedIpv4(ipv6: string): [number, number, number, number] | null {
  const mappedDotted = ipv6.match(/^(?:::ffff:|(?:0{1,4}:){5}ffff:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mappedDotted) {
    return parseIpv4Octets(mappedDotted[1]);
  }
  const mappedHex = ipv6.match(/^(?:::ffff:|(?:0{1,4}:){5}ffff:)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const hi = Number.parseInt(mappedHex[1], 16);
    const lo = Number.parseInt(mappedHex[2], 16);
    return [(hi >>> 8) & 255, hi & 255, (lo >>> 8) & 255, lo & 255];
  }
  return null;
}

export function isSafeWebhookUrl(inputUrl: string): boolean {
  try {
    const url = new URL(inputUrl);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false;
    }

    const rawHostname = url.hostname.toLowerCase().replace(/\.+$/, '');
    const isBracketedIpv6 = rawHostname.startsWith('[') && rawHostname.endsWith(']');
    const hostname = isBracketedIpv6 ? rawHostname.slice(1, -1) : rawHostname;

    if (
      !hostname ||
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal')
    ) {
      return false;
    }

    if (hostname.includes(':')) {
      if (
        hostname === '::1' ||
        hostname === '::' ||
        /^0{1,4}(?::0{1,4}){6}:0{0,3}[01]$/.test(hostname) ||
        /^fe[89ab]/.test(hostname) ||
        /^f[cd]/.test(hostname)
      ) {
        return false;
      }

      const mapped = extractMappedIpv4(hostname);
      if (mapped && isBlockedIpv4(mapped)) {
        return false;
      }

      return true;
    }

    const ipv4 = parseIpv4Octets(hostname);
    if (ipv4 && isBlockedIpv4(ipv4)) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export interface SignedWebhookHeaders {
  timestamp: string;
  signature: string;
  headers: Record<string, string>;
}

export async function signWebhookPayload(
  secret: string,
  body: string,
  timestampSeconds: number = Math.floor(Date.now() / 1000)
): Promise<SignedWebhookHeaders> {
  const timestamp = String(timestampSeconds);
  const signedPayload = `${timestamp}.${body}`;
  const signature = await hmacSha256Hex(secret, signedPayload);
  return {
    timestamp,
    signature,
    headers: {
      'X-Paymock-Timestamp': timestamp,
      'X-Paymock-Signature': `sha256=${signature}`,
    },
  };
}

export interface TestWebhookResult {
  ok: boolean;
  url: string;
  event: 'test.ping';
  statusCode: number | null;
  durationMs: number;
  responseBody: string | null;
  error: string | null;
  timestamp: string;
  signed: boolean;
}

export async function sendTestWebhook(options: {
  projectId: string;
  url: string;
}): Promise<TestWebhookResult> {
  const projectsRepo = new ProjectsRepository();
  const startTime = Date.now();
  const nowIso = new Date().toISOString();
  const timestampSeconds = Math.floor(Date.now() / 1000);

  if (!isSafeWebhookUrl(options.url)) {
    logger.warn({
      event: 'webhook_test_blocked_ssrf',
      url: options.url,
      projectId: options.projectId,
    });
    return {
      ok: false,
      url: options.url,
      event: 'test.ping',
      statusCode: 400,
      durationMs: 0,
      responseBody: 'Blocked by SSRF protection filter (untrusted or private destination URL)',
      error: 'BLOCKED_BY_SSRF_PROTECTION',
      timestamp: String(timestampSeconds),
      signed: false,
    };
  }

  const payload = {
    event: 'test.ping',
    projectId: options.projectId,
    sentAt: nowIso,
    message: 'Paymock webhook test event',
  };
  const requestBody = JSON.stringify(payload);
  const webhookSecret = await projectsRepo.findWebhookSecret(options.projectId);
  const sig = webhookSecret
    ? await signWebhookPayload(webhookSecret, requestBody, timestampSeconds)
    : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'Paymock-Webhook-Dispatcher/1.0',
    'X-Paymock-Event': 'test.ping',
    'X-Paymock-Timestamp': String(timestampSeconds),
    ...(sig ? sig.headers : {}),
  };

  let statusCode: number | null = null;
  let responseBody: string | null = null;
  let errorMsg: string | null = null;
  let ok = false;

  try {
    let currentUrl = options.url;
    let res = await fetch(currentUrl, {
      method: 'POST',
      headers,
      body: requestBody,
      redirect: 'manual',
      signal: AbortSignal.timeout(7000),
    });

    let redirects = 0;
    while (
      res.status >= 300 &&
      res.status < 400 &&
      redirects < MAX_WEBHOOK_REDIRECTS &&
      res.headers.get('location')
    ) {
      const location = res.headers.get('location')!;
      let nextUrl: string;
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        errorMsg = 'redirect target is not a valid URL';
        break;
      }

      if (!isSafeWebhookUrl(nextUrl)) {
        errorMsg = 'redirect target blocked by SSRF protection filter';
        break;
      }

      currentUrl = nextUrl;
      redirects += 1;

      res = await fetch(currentUrl, {
        method: 'POST',
        headers,
        body: requestBody,
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
      });
    }

    statusCode = res.status;
    responseBody = await readBodyCapped(res, MAX_WEBHOOK_RESPONSE_BYTES);
    ok = res.ok && !errorMsg;
    if (!res.ok && !errorMsg) {
      errorMsg = `remote server returned HTTP ${res.status}`;
    }
  } catch (err: unknown) {
    statusCode = 500;
    const e = err as { name?: string; message?: string };
    errorMsg =
      e?.name === 'TimeoutError'
        ? 'webhook request timed out (7s)'
        : e?.message || 'webhook delivery failed';
  }

  const durationMs = Math.max(1, Date.now() - startTime);

  logger.info({
    event: 'webhook_test_dispatched',
    projectId: options.projectId,
    targetUrl: options.url,
    statusCode: statusCode ?? undefined,
    durationMs,
  });

  return {
    ok,
    url: options.url,
    event: 'test.ping',
    statusCode,
    durationMs,
    responseBody,
    error: errorMsg,
    timestamp: String(timestampSeconds),
    signed: Boolean(sig),
  };
}

export async function sendWebhook(invoice: InvoiceRecord): Promise<WebhookLogRecord> {
  const webhooksRepo = new WebhooksRepository();
  const projectsRepo = new ProjectsRepository();
  const logId = generateWebhookLogId();
  const startTime = Date.now();

  const payload = toInvoiceStatusResponse(invoice);

  const requestBody = JSON.stringify(payload);
  const targetUrl = invoice.webhook_url || '— (URL не вказано в запиті)';
  let statusCode: number | null = 200;
  let responseBody: string | null = null;
  let errorMsg: string | null = null;

  if (invoice.webhook_url) {
    if (!isSafeWebhookUrl(invoice.webhook_url)) {
      logger.warn({
        event: 'webhook_blocked_ssrf',
        url: invoice.webhook_url,
        invoiceId: invoice.id,
      });

      return webhooksRepo.createLog({
        id: logId,
        projectId: invoice.project_id,
        invoiceId: invoice.id,
        url: invoice.webhook_url,
        statusCode: 400,
        requestBody,
        responseBody: 'Blocked by SSRF protection filter (untrusted or private destination URL)',
        durationMs: 0,
        error: 'BLOCKED_BY_SSRF_PROTECTION',
      });
    }

    if (new TextEncoder().encode(requestBody).length > MAX_WEBHOOK_BODY_BYTES) {
      logger.warn({
        event: 'webhook_blocked_too_large',
        invoiceId: invoice.id,
        projectId: invoice.project_id,
      });

      return webhooksRepo.createLog({
        id: logId,
        projectId: invoice.project_id,
        invoiceId: invoice.id,
        url: invoice.webhook_url,
        statusCode: 413,
        requestBody: '[payload too large]',
        responseBody: 'Payload exceeded the maximum webhook body size',
        durationMs: 0,
        error: 'PAYLOAD_TOO_LARGE',
      });
    }

    const webhookSecret = await projectsRepo.findWebhookSecret(invoice.project_id);
    const timestampSeconds = Math.floor(Date.now() / 1000);
    const sig = webhookSecret
      ? await signWebhookPayload(webhookSecret, requestBody, timestampSeconds)
      : null;
    const webhookHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'Paymock-Webhook-Dispatcher/1.0',
      'X-Paymock-Event': 'invoice.status_changed',
      'X-Paymock-Timestamp': String(timestampSeconds),
      ...(sig ? sig.headers : {}),
    };

    try {
      let currentUrl = invoice.webhook_url;
      let res = await fetch(currentUrl, {
        method: 'POST',
        headers: webhookHeaders,
        body: requestBody,
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
      });

      let redirects = 0;
      while (
        res.status >= 300 &&
        res.status < 400 &&
        redirects < MAX_WEBHOOK_REDIRECTS &&
        res.headers.get('location')
      ) {
        const location = res.headers.get('location')!;
        let nextUrl: string;
        try {
          nextUrl = new URL(location, currentUrl).toString();
        } catch {
          errorMsg = 'redirect target is not a valid URL';
          break;
        }

        if (!isSafeWebhookUrl(nextUrl)) {
          logger.warn({
            event: 'webhook_blocked_ssrf',
            url: nextUrl,
            invoiceId: invoice.id,
          });
          errorMsg = 'redirect target blocked by SSRF protection filter';
          break;
        }

        currentUrl = nextUrl;
        redirects += 1;

        res = await fetch(currentUrl, {
          method: 'POST',
          headers: webhookHeaders,
          body: requestBody,
          redirect: 'manual',
          signal: AbortSignal.timeout(7000),
        });
      }

      statusCode = res.status;
      responseBody = await readBodyCapped(res, MAX_WEBHOOK_RESPONSE_BYTES);

      if (!res.ok && !errorMsg) {
        errorMsg = `remote server returned HTTP ${res.status}`;
      }
    } catch (err: any) {
      statusCode = 500;
      errorMsg = err.name === 'TimeoutError' ? 'webhook request timed out (7s)' : err.message;
    }
  } else {
    statusCode = 200;
    responseBody = JSON.stringify({
      status: 'ok',
      simulated: true,
      note: 'Paymock Sandbox: delivery simulated because webhook_url was not provided',
    });
  }

  const durationMs = Math.max(1, Date.now() - startTime);

  const log = await webhooksRepo.createLog({
    id: logId,
    projectId: invoice.project_id,
    invoiceId: invoice.id,
    url: targetUrl,
    statusCode,
    requestBody,
    responseBody,
    durationMs,
    error: errorMsg,
  });

  logger.info({
    event: 'webhook_dispatched',
    invoiceId: invoice.id,
    targetUrl,
    statusCode: statusCode ?? undefined,
    durationMs,
  });

  return log;
}

export function dispatchWebhook(invoice: InvoiceRecord): void {
  const task = sendWebhook(invoice).catch((err: unknown) => {
    logger.error({
      event: 'webhook_dispatch_failed',
      invoiceId: invoice.id,
      error: err instanceof Error ? err.message : String(err),
    });
  });

  try {
    const context = getCloudflareContext({ async: false });
    if (typeof context?.ctx?.waitUntil === 'function') {
      context.ctx.waitUntil(task);
      logger.info({ event: 'webhook_dispatched_deferred', invoiceId: invoice.id });
      return;
    }
    logger.warn({ event: 'webhook_waituntil_unavailable', invoiceId: invoice.id });
  } catch (err) {
    logger.warn({
      event: 'webhook_waituntil_unavailable',
      invoiceId: invoice.id,
      error: err instanceof Error ? err.message : String(err),
    });
  }

  void task;
}
