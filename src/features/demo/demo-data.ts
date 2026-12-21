import type {
  InvoiceRecord,
  InvoiceStats,
  Project,
  WebhookLogRecord,
} from '@/shared/types/models';
import type { InvoiceStatus } from '@/shared/types/acquiring';

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

export interface PaymockDemoStore {
  projects: Project[];
  invoices: InvoiceRecord[];
  webhookLogs: WebhookLogRecord[];
}

export function computeInvoiceStats(invoices: InvoiceRecord[]): InvoiceStats {
  let totalAmount = 0;
  let successCount = 0;
  let failureCount = 0;
  let createdCount = 0;

  for (const inv of invoices) {
    if (inv.status === 'success') {
      successCount++;
      totalAmount += inv.final_amount ?? inv.amount;
    } else if (inv.status === 'failure' || inv.status === 'expired') {
      failureCount++;
    } else if (inv.status === 'created' || inv.status === 'processing') {
      createdCount++;
    }
  }

  return {
    totalCount: invoices.length,
    totalAmount,
    successCount,
    failureCount,
    createdCount,
  };
}

function makeInitialStore(): PaymockDemoStore {
  const now = Date.now();
  const iso = (msOffset: number) => new Date(now - msOffset).toISOString();

  const projects: Project[] = [
    {
      id: 'proj_demo_store',
      user_id: 'demo_user',
      name: 'Demo Online Store',
      edrpou: '41928374',
      logo_url: null,
      default_webhook_url: 'https://demo-store.ihorpelykh.com/api/webhooks/paymock',
      default_success_url: 'https://demo-store.ihorpelykh.com/checkout/success',
      default_fail_url: 'https://demo-store.ihorpelykh.com/checkout/fail',
      created_at: iso(35 * DAY_MS),
      updated_at: iso(2 * DAY_MS),
    },
    {
      id: 'proj_demo_saas',
      user_id: 'demo_user',
      name: 'SaaS Billing Sandbox',
      edrpou: '43019285',
      logo_url: null,
      default_webhook_url: 'https://saas-demo.ihorpelykh.com/webhooks/acquiring',
      default_success_url: 'https://saas-demo.ihorpelykh.com/billing?ok=1',
      default_fail_url: 'https://saas-demo.ihorpelykh.com/billing?err=1',
      created_at: iso(18 * DAY_MS),
      updated_at: iso(1 * DAY_MS),
    },
  ];

  const seedRows: Array<{
    id: string;
    projectId: string;
    amount: number;
    ccy: number;
    status: InvoiceStatus;
    ref: string;
    dest: string;
    daysAgo: number;
    hoursAgo?: number;
    errCode?: string;
    failureReason?: string;
  }> = [
    {
      id: 'inv_demo_94a21c',
      projectId: 'proj_demo_store',
      amount: 149900,
      ccy: 980,
      status: 'created',
      ref: 'ORD-2026-1048',
      dest: 'Pro Plan — Місячна підписка',
      daysAgo: 0,
      hoursAgo: 0.2,
    },
    {
      id: 'inv_demo_93f10b',
      projectId: 'proj_demo_store',
      amount: 325000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1047',
      dest: 'Механічна клавіатура Keychron Q1',
      daysAgo: 0,
      hoursAgo: 2,
    },
    {
      id: 'inv_demo_92e04a',
      projectId: 'proj_demo_store',
      amount: 89000,
      ccy: 980,
      status: 'failure',
      ref: 'ORD-2026-1046',
      dest: 'Чохол MagSafe Leather',
      daysAgo: 0,
      hoursAgo: 5,
      errCode: '51',
      failureReason: 'Insufficient funds',
    },
    {
      id: 'inv_demo_91d88c',
      projectId: 'proj_demo_store',
      amount: 215000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1045',
      dest: 'Навушники AirPods Pro (USB-C)',
      daysAgo: 1,
    },
    {
      id: 'inv_demo_90c71e',
      projectId: 'proj_demo_store',
      amount: 64500,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1044',
      dest: 'Зарядний блок GaN 65W',
      daysAgo: 1,
      hoursAgo: 6,
    },
    {
      id: 'inv_demo_89b52f',
      projectId: 'proj_demo_store',
      amount: 184000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1043',
      dest: 'Монітор-лампа BenQ ScreenBar',
      daysAgo: 2,
    },
    {
      id: 'inv_demo_88a43d',
      projectId: 'proj_demo_store',
      amount: 42000,
      ccy: 980,
      status: 'failure',
      ref: 'ORD-2026-1042',
      dest: 'Кабель Thunderbolt 4 (1m)',
      daysAgo: 2,
      hoursAgo: 8,
      errCode: '54',
      failureReason: 'Expired card',
    },
    {
      id: 'inv_demo_87932c',
      projectId: 'proj_demo_store',
      amount: 299000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1041',
      dest: 'Мікрофон Shure MV7+',
      daysAgo: 3,
    },
    {
      id: 'inv_demo_86821b',
      projectId: 'proj_demo_store',
      amount: 128000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1040',
      dest: 'Підставка під MacBook Twelve South',
      daysAgo: 4,
    },
    {
      id: 'inv_demo_85719a',
      projectId: 'proj_demo_store',
      amount: 175000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1039',
      dest: 'SSD Samsung T7 Shield 1TB',
      daysAgo: 5,
    },
    {
      id: 'inv_demo_84608f',
      projectId: 'proj_demo_store',
      amount: 95000,
      ccy: 980,
      status: 'created',
      ref: 'ORD-2026-1038',
      dest: 'Хаб USB-C Satechi Pro',
      daysAgo: 6,
    },
    {
      id: 'inv_demo_83501e',
      projectId: 'proj_demo_store',
      amount: 249000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1037',
      dest: 'Веб-камера Logitech MX Brio',
      daysAgo: 7,
    },
    {
      id: 'inv_demo_82490d',
      projectId: 'proj_demo_store',
      amount: 139000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1036',
      dest: 'Миша Logitech MX Master 3S',
      daysAgo: 9,
    },
    {
      id: 'inv_demo_81382c',
      projectId: 'proj_demo_store',
      amount: 312000,
      ccy: 980,
      status: 'success',
      ref: 'ORD-2026-1035',
      dest: 'Компактний штатив Peak Design',
      daysAgo: 11,
    },
    // Second project invoices
    {
      id: 'inv_saas_501a',
      projectId: 'proj_demo_saas',
      amount: 4900,
      ccy: 840,
      status: 'created',
      ref: 'SUB-2026-089',
      dest: 'Team Workspace — 5 Seats (Monthly)',
      daysAgo: 0,
      hoursAgo: 0.5,
    },
    {
      id: 'inv_saas_500b',
      projectId: 'proj_demo_saas',
      amount: 2900,
      ccy: 840,
      status: 'success',
      ref: 'SUB-2026-088',
      dest: 'Indie Pro Plan — Annual',
      daysAgo: 1,
    },
    {
      id: 'inv_saas_499c',
      projectId: 'proj_demo_saas',
      amount: 9900,
      ccy: 840,
      status: 'success',
      ref: 'SUB-2026-087',
      dest: 'Enterprise API Credits (100k)',
      daysAgo: 3,
    },
    {
      id: 'inv_saas_498d',
      projectId: 'proj_demo_saas',
      amount: 1900,
      ccy: 840,
      status: 'failure',
      ref: 'SUB-2026-086',
      dest: 'Starter Plan Renewal',
      daysAgo: 4,
      errCode: '51',
      failureReason: 'Insufficient funds',
    },
  ];

  const invoices: InvoiceRecord[] = seedRows.map((r) => {
    const offset = r.daysAgo * DAY_MS + (r.hoursAgo ?? 3) * HOUR_MS;
    const createdDate = iso(offset);
    const modifiedDate = iso(Math.max(0, offset - 45_000));
    const proj = projects.find((p) => p.id === r.projectId) ?? projects[0];
    return {
      id: r.id,
      project_id: r.projectId,
      amount: r.amount,
      ccy: r.ccy,
      final_amount: r.status === 'success' ? r.amount : null,
      status: r.status,
      payment_type: 'debit',
      reference: r.ref,
      destination: r.dest,
      comment: null,
      basket_json: null,
      redirect_url: proj.default_success_url,
      success_url: proj.default_success_url,
      fail_url: proj.default_fail_url,
      webhook_url: proj.default_webhook_url,
      validity: 3600,
      failure_reason: r.failureReason ?? null,
      err_code: r.errCode ?? null,
      payment_info_json:
        r.status === 'success'
          ? JSON.stringify({
              maskedPan: '4441 11** **** 3333',
              paymentSystem: 'visa',
              approvalCode: '849201',
            })
          : null,
      cancel_list_json: null,
      created_date: createdDate,
      modified_date: modifiedDate,
    };
  });

  const webhookLogs: WebhookLogRecord[] = invoices
    .filter((inv) => inv.status === 'success' || inv.status === 'failure')
    .slice(0, 10)
    .map((inv, idx) => {
      const isTimeout = idx === 4;
      const body = JSON.stringify(
        {
          invoiceId: inv.id,
          status: inv.status,
          amount: inv.amount,
          ccy: inv.ccy,
          reference: inv.reference,
          modifiedDate: inv.modified_date,
          ...(inv.err_code ? { errCode: inv.err_code, failureReason: inv.failure_reason } : {}),
        },
        null,
        2
      );
      return {
        id: `wh_demo_${idx + 1}`,
        project_id: inv.project_id,
        invoice_id: inv.id,
        url: inv.webhook_url || 'https://demo-store.ihorpelykh.com/api/webhooks/paymock',
        status_code: isTimeout ? 500 : 200,
        request_body: body,
        response_body: isTimeout ? '{"error":"Upstream timeout"}' : '{"received":true}',
        duration_ms: isTimeout ? 1420 : 34 + idx * 7,
        error: isTimeout ? 'HTTP 500 Internal Server Error' : null,
        created_at: inv.modified_date,
      };
    });

  return { projects, invoices, webhookLogs };
}

let demoStore: PaymockDemoStore | null = null;

export function getPaymockDemoStore(): PaymockDemoStore {
  if (!demoStore) {
    demoStore = makeInitialStore();
  }
  return demoStore;
}
