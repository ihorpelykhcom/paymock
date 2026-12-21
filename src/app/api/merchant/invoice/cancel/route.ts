import { NextRequest, NextResponse } from 'next/server';
import { validateMerchantToken } from '@/server/auth/merchant';
import { InvoicesRepository } from '@/server/db/invoices.repository';
import { dispatchWebhook } from '@/server/webhook';
import { cancelInvoiceSchema } from './schema';
import { computeRefundPlan, parseCancelList } from './refund';
import type { CancelInvoiceResponse } from '@/shared/types/acquiring';

export async function POST(req: NextRequest) {
  const auth = await validateMerchantToken(req);
  if (auth instanceof NextResponse) return auth;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { errCode: 'BAD_REQUEST', errText: 'invalid JSON body' },
      { status: 400 }
    );
  }

  const parsed = cancelInvoiceSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const isAmountError = firstIssue?.path[0] === 'amount';
    return NextResponse.json(
      {
        errCode: isAmountError ? 'INVALID_AMOUNT' : 'BAD_REQUEST',
        errText: isAmountError
          ? "'amount' must be a positive integer"
          : "missing 'invoiceId' in body",
      },
      { status: 400 }
    );
  }
  const body = parsed.data;

  const invoicesRepo = new InvoicesRepository();
  const invoice = await invoicesRepo.findById(body.invoiceId);

  if (!invoice || invoice.project_id !== auth.project.id) {
    return NextResponse.json(
      { errCode: 'NOT_FOUND', errText: 'invoice not found' },
      { status: 404 }
    );
  }

  if (invoice.status !== 'success' && invoice.status !== 'hold') {
    return NextResponse.json(
      { errCode: 'INVALID_STATUS', errText: `cannot cancel invoice with status '${invoice.status}'` },
      { status: 400 }
    );
  }

  const existingCancelList = parseCancelList(invoice.cancel_list_json);
  const refundPlan = computeRefundPlan(invoice.amount, existingCancelList, body.amount);
  if (!refundPlan.ok) {
    return NextResponse.json(
      { errCode: refundPlan.errCode, errText: refundPlan.errText },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const cancelItem = {
    status: 'success' as const,
    amount: refundPlan.refundAmount,
    ccy: invoice.ccy,
    createdDate: now,
    modifiedDate: now,
    approvalCode: '992144',
    rrn: Math.floor(100000000000 + Math.random() * 900000000000).toString(),
    extRef: body.extRef || undefined,
  };

  const updatedInvoice = await invoicesRepo.updateStatus(
    invoice.id,
    refundPlan.nextStatus,
    {
      cancelItem,
      finalAmount: refundPlan.finalAmount,
    },
    invoice
  );

  if (updatedInvoice) {
    dispatchWebhook(updatedInvoice);
  }

  const response: CancelInvoiceResponse = {
    status: 'success',
    createdDate: invoice.created_date,
    modifiedDate: now,
  };

  return NextResponse.json(response);
}
