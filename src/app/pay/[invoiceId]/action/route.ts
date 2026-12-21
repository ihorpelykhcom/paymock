import { NextRequest, NextResponse } from 'next/server';
import { InvoicesRepository } from '@/server/db/invoices.repository';
import { dispatchWebhook } from '@/server/webhook';
import { logger } from '@/shared/logger';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/server/rate-limit';
import type { InvoiceStatus } from '@/shared/types/acquiring';
import { checkoutActionSchema } from './schema';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  const clientIp = getClientIp(req);
  const rateLimit = checkRateLimit({
    key: `pay_action:${clientIp}`,
    limit: 60,
    windowMs: 60_000,
  });
  if (!rateLimit.success) {
    return rateLimitResponse(rateLimit, 'Rate limit exceeded: too many checkout actions.');
  }

  const { invoiceId } = await params;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = checkoutActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid action. Expected one of: success, failure, expired, processing' },
      { status: 400 }
    );
  }
  const { action } = parsed.data;

  const invoicesRepo = new InvoicesRepository();
  const invoice = await invoicesRepo.findById(invoiceId);

  if (!invoice) {
    return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
  }

  if (invoice.status !== 'created' && invoice.status !== 'processing') {
    return NextResponse.json(
      { error: `Invoice is already in terminal status '${invoice.status}'` },
      { status: 400 }
    );
  }

  let newStatus: InvoiceStatus = action;
  let paymentInfo: any = null;
  let failureReason: string | null = null;
  let errCode: string | null = null;

  if (action === 'success') {
    newStatus = 'success';
    paymentInfo = {
      maskedPan: '4441 11** **** 1234',
      approvalCode: '782194',
      rrn: Math.floor(100000000000 + Math.random() * 900000000000).toString(),
      paymentMethod: 'pan',
      paymentSystem: 'Visa',
      country: 'Ukraine',
      fee: 0,
    };
  } else if (action === 'failure') {
    newStatus = 'failure';
    failureReason = 'Payment declined by issuing bank (insufficient funds simulation)';
    errCode = 'PAYMENT_DECLINED';
  } else if (action === 'expired') {
    newStatus = 'expired';
    failureReason = 'Invoice expired / cancelled by customer';
    errCode = 'INVOICE_EXPIRED';
  } else if (action === 'processing') {
    newStatus = 'processing';
  }

  const updatedInvoice = await invoicesRepo.updateStatus(
    invoiceId,
    newStatus,
    {
      paymentInfo: paymentInfo || undefined,
      failureReason: failureReason || undefined,
      errCode: errCode || undefined,
      finalAmount:
        newStatus === 'success'
          ? invoice.amount
          : newStatus === 'processing'
            ? undefined
            : 0,
    },
    invoice
  );

  if (updatedInvoice) {
    dispatchWebhook(updatedInvoice);
  }

  let targetRedirectUrl: string | null = null;
  if (newStatus === 'success') {
    targetRedirectUrl = invoice.success_url || invoice.redirect_url;
  } else if (newStatus === 'failure') {
    targetRedirectUrl = invoice.fail_url || invoice.redirect_url;
  } else if (newStatus === 'expired') {
    targetRedirectUrl = invoice.redirect_url;
  }

  logger.info({
    event: 'invoice_status_updated',
    invoiceId,
    action,
    newStatus,
    redirectUrl: targetRedirectUrl,
  });

  return NextResponse.json({
    ok: true,
    success: true,
    status: newStatus,
    redirectUrl: targetRedirectUrl,
  });
}
