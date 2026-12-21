'use client';

import dynamic from 'next/dynamic';

const PageContent = dynamic(
  () => import('@/app/(dashboard)/webhooks/webhooks-content').then((mod) => mod.PageContent),
  { ssr: false }
);

export default function DemoWebhooksPage() {
  return <PageContent />;
}
