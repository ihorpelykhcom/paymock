import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { guardAdminMutation } from '@/server/auth/admin-guard';
import { ProjectsRepository } from '@/server/db/projects.repository';
import { isSafeWebhookUrl, sendTestWebhook } from '@/server/webhook';

const NO_STORE = { 'Cache-Control': 'private, no-store' } as const;

const testWebhookSchema = z.object({
  projectId: z.string().min(1).max(64),
  url: z.string().url().max(2048).optional(),
});

export async function POST(req: NextRequest) {
  const guard = await guardAdminMutation(req, {
    action: 'webhook.test',
    targetType: 'webhook',
    rateLimitBucket: 'webhook.test',
    limit: 20,
  });
  if (!guard.ok) return guard.error;

  const { actor } = guard.context;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: NO_STORE });
  }

  const parsed = testWebhookSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'projectId is required and url must be a valid HTTP(S) URL' },
      { status: 400, headers: NO_STORE }
    );
  }

  const projectsRepo = new ProjectsRepository();
  const project = await projectsRepo.findById(parsed.data.projectId, actor.userId);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404, headers: NO_STORE });
  }

  const targetUrl = parsed.data.url?.trim() || project.default_webhook_url?.trim();
  if (!targetUrl) {
    return NextResponse.json(
      { error: 'No webhook URL configured. Provide a URL or set Default Webhook URL in project settings.' },
      { status: 400, headers: NO_STORE }
    );
  }

  if (!isSafeWebhookUrl(targetUrl)) {
    return NextResponse.json(
      { error: 'Webhook URL is blocked by SSRF protection filter.' },
      { status: 400, headers: NO_STORE }
    );
  }

  const result = await sendTestWebhook({
    projectId: project.id,
    url: targetUrl,
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 502,
    headers: NO_STORE,
  });
}
