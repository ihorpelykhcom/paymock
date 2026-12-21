import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { guardAdminMutation } from '@/server/auth/admin-guard';
import { ProjectsRepository } from '@/server/db/projects.repository';
import { InvoicesRepository } from '@/server/db/invoices.repository';
import { sendWebhook } from '@/server/webhook';

const NO_STORE = { 'Cache-Control': 'private, no-store' } as const;

const retrySchema = z.object({
  invoiceId: z.string().min(1).max(128),
  projectId: z.string().min(1).max(64),
});

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, {
    action: 'webhook.retry',
    targetType: 'webhook',
    rateLimitBucket: 'webhook.retry',
    limit: 30,
  });
  if (!guard.ok) return guard.error;

  const { actor } = guard.context;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: NO_STORE });
  }

  const parsed = retrySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'invoiceId and projectId are required' },
      { status: 400, headers: NO_STORE }
    );
  }

  const projectsRepo = new ProjectsRepository();
  const project = await projectsRepo.findById(parsed.data.projectId, actor.userId);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404, headers: NO_STORE });
  }

  const invoicesRepo = new InvoicesRepository();
  const invoice = await invoicesRepo.findById(parsed.data.invoiceId);
  if (!invoice || invoice.project_id !== project.id) {
    return NextResponse.json({ error: 'Invoice not found' }, { status: 404, headers: NO_STORE });
  }

  const log = await sendWebhook(invoice);
  return NextResponse.json({ ok: true, log }, { headers: NO_STORE });
}
