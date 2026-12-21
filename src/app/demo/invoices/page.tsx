'use client';

import dynamic from 'next/dynamic';

const PageContent = dynamic(
  () => import('@/app/(dashboard)/invoices/invoices-content').then((mod) => mod.PageContent),
  { ssr: false }
);

export default function DemoInvoicesPage() {
  return <PageContent />;
}
