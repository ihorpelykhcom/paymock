import type { InvoiceRecord, Project, WebhookLogRecord } from '@/shared/types/models';
import { getPaymockDemoStore } from './demo-data';

export function simulateDemoInvoicePayment(
  invoiceId: string,
  outcome: 'success' | 'failure',
  failureReason?: string
): string | null {
  const store = getPaymockDemoStore();
  const nowIso = new Date().toISOString();
  const target = store.invoices.find((i) => i.id === invoiceId);
  if (!target) return null;

  const updated: InvoiceRecord = {
    ...target,
    status: outcome,
    final_amount: outcome === 'success' ? target.amount : null,
    err_code: outcome === 'failure' ? '51' : null,
    failure_reason: outcome === 'failure' ? failureReason || 'Insufficient funds' : null,
    modified_date: nowIso,
    payment_info_json:
      outcome === 'success'
        ? JSON.stringify({
            maskedPan: '4441 11** **** 3333',
            paymentSystem: 'visa',
            approvalCode: String(Math.floor(100000 + Math.random() * 899999)),
          })
        : null,
  };
  store.invoices = store.invoices.map((i) => (i.id === invoiceId ? updated : i));

  const newWebhook: WebhookLogRecord = {
    id: `wh_demo_${Date.now().toString(36)}`,
    project_id: target.project_id,
    invoice_id: target.id,
    url: target.webhook_url || 'https://demo-store.ihorpelykh.com/api/webhooks/paymock',
    status_code: 200,
    request_body: JSON.stringify(
      {
        invoiceId: updated.id,
        status: updated.status,
        amount: updated.amount,
        ccy: updated.ccy,
        reference: updated.reference,
        modifiedDate: updated.modified_date,
        ...(updated.err_code
          ? { errCode: updated.err_code, failureReason: updated.failure_reason }
          : {}),
      },
      null,
      2
    ),
    response_body: '{"received":true}',
    duration_ms: 28 + Math.floor(Math.random() * 40),
    error: null,
    created_at: nowIso,
  };
  store.webhookLogs = [newWebhook, ...store.webhookLogs];
  return target.project_id;
}

export function createDemoProject(name: string) {
  const store = getPaymockDemoStore();
  const nowIso = new Date().toISOString();
  const created: Project = {
    id: `proj_demo_${Date.now().toString(36)}`,
    user_id: 'demo_user',
    name: name.trim(),
    edrpou: String(Math.floor(40000000 + Math.random() * 9999999)),
    logo_url: null,
    default_webhook_url: 'https://demo-store.ihorpelykh.com/api/webhooks/paymock',
    default_success_url: 'https://demo-store.ihorpelykh.com/success',
    default_fail_url: 'https://demo-store.ihorpelykh.com/fail',
    created_at: nowIso,
    updated_at: nowIso,
  };
  store.projects = [created, ...store.projects];
  return {
    project: created,
    token: `pm_demo_${Math.random().toString(36).slice(2, 18)}`,
    webhookSecret: `whsec_demo_${Math.random().toString(36).slice(2, 18)}`,
  };
}

export function updateDemoProject(id: string, patch: Partial<Project>) {
  const store = getPaymockDemoStore();
  store.projects = store.projects.map((p) =>
    p.id === id ? { ...p, ...patch, updated_at: new Date().toISOString() } : p
  );
}

export function deleteDemoProject(id: string) {
  const store = getPaymockDemoStore();
  store.projects = store.projects.filter((p) => p.id !== id);
  store.invoices = store.invoices.filter((i) => i.project_id !== id);
  store.webhookLogs = store.webhookLogs.filter((w) => w.project_id !== id);
}
