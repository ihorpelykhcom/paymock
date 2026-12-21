'use client';

import dynamic from 'next/dynamic';

const PageContent = dynamic(
  () => import('@/app/(dashboard)/settings/settings-content').then((mod) => mod.PageContent),
  { ssr: false }
);

export default function DemoSettingsPage() {
  return <PageContent />;
}
