'use client';

import dynamic from 'next/dynamic';

const PageContent = dynamic(
  () => import('@/app/(dashboard)/overview-content').then((mod) => mod.PageContent),
  { ssr: false }
);

export default function DemoOverviewPage() {
  return <PageContent />;
}
