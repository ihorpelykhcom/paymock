'use client';

import * as React from 'react';
import { Suspense } from 'react';
import Link from 'next/link';
import { useDashboard } from '@/features/dashboard/components/dashboard-context';
import { DashboardShell } from '@/features/dashboard/components/dashboard-shell';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/shared/components/ui/table';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from '@/shared/components/ui/dialog';
import { PageHeader } from '@/features/dashboard/components/page-header';
import { StatusBadge } from '@/shared/components/ui/status-badge';
import { CopyButton } from '@/shared/components/ui/copy-button';
import { EmptyState } from '@/shared/components/ui/empty-state';
import { formatCurrencyAmount } from '@/shared/utils/cn';
import { ExternalLink, Receipt, CreditCard, Search, Eye, Terminal } from 'lucide-react';
import { DemoCheckoutModal } from '@/features/demo/demo-checkout-modal';
import type { InvoiceRecord } from '@/shared/types/models';
import type { BasketItem, CancelItem, PaymentInfo } from '@/shared/types/acquiring';
import { DashboardRuntime } from '@/features/dashboard/components/dashboard-runtime';

function parseJsonSafe<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function InvoicesContent() {
  const { isDemo, simulateDemoPayment, invoices, selectedProject } = useDashboard();
  const [filterStatus, setFilterStatus] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [demoCheckoutId, setDemoCheckoutId] = React.useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = React.useState<InvoiceRecord | null>(null);
  const [snippetTab, setSnippetTab] = React.useState<'curl' | 'ts'>('curl');
  const demoCheckoutInvoice = React.useMemo(
    () => invoices.find((i) => i.id === demoCheckoutId) ?? null,
    [demoCheckoutId, invoices]
  );

  const counts = React.useMemo(() => {
    let success = 0;
    let created = 0;
    let failure = 0;
    for (const inv of invoices) {
      if (inv.status === 'success') success++;
      else if (inv.status === 'created' || inv.status === 'processing') created++;
      else if (inv.status === 'failure' || inv.status === 'expired') failure++;
    }
    return { all: invoices.length, success, created, failure };
  }, [invoices]);

  const filteredInvoices = React.useMemo(() => {
    const byStatus =
      filterStatus === 'all'
        ? invoices
        : filterStatus === 'failure'
          ? invoices.filter((inv) => inv.status === 'failure' || inv.status === 'expired')
          : filterStatus === 'created'
            ? invoices.filter((inv) => inv.status === 'created' || inv.status === 'processing')
            : invoices.filter((inv) => inv.status === filterStatus);

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter(
      (inv) =>
        inv.id.toLowerCase().includes(q) ||
        (inv.destination && inv.destination.toLowerCase().includes(q)) ||
        (inv.reference && inv.reference.toLowerCase().includes(q))
    );
  }, [invoices, filterStatus, searchQuery]);

  const selectedBasket = React.useMemo(
    () => parseJsonSafe<BasketItem[]>(selectedInvoice?.basket_json) ?? [],
    [selectedInvoice]
  );
  const selectedPaymentInfo = React.useMemo(
    () => parseJsonSafe<PaymentInfo>(selectedInvoice?.payment_info_json),
    [selectedInvoice]
  );
  const selectedCancelList = React.useMemo(
    () => parseJsonSafe<CancelItem[]>(selectedInvoice?.cancel_list_json) ?? [],
    [selectedInvoice]
  );

  const apiBaseUrl = React.useMemo(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      return window.location.origin;
    }
    return process.env.NEXT_PUBLIC_APP_URL || 'https://paymock.ihorpelykh.com';
  }, []);

  const curlSnippet = React.useMemo(() => {
    if (!selectedInvoice) return '';
    return [
      `# Get invoice status`,
      `curl "${apiBaseUrl}/api/merchant/invoice/status?invoiceId=${selectedInvoice.id}" \\`,
      `  -H "X-Token: $PAYMOCK_TOKEN"`,
      ``,
      `# Create similar invoice`,
      `curl -X POST "${apiBaseUrl}/api/merchant/invoice/create" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -H "X-Token: $PAYMOCK_TOKEN" \\`,
      `  -d '${JSON.stringify({
        amount: selectedInvoice.amount,
        ccy: selectedInvoice.ccy,
        merchantPaymInfo: {
          reference: selectedInvoice.reference || 'order_1001',
          destination: selectedInvoice.destination || 'Order payment',
        },
      })}'`,
    ].join('\n');
  }, [selectedInvoice, apiBaseUrl]);

  const tsSnippet = React.useMemo(() => {
    if (!selectedInvoice) return '';
    return [
      `// Query invoice status`,
      `const res = await fetch(`,
      `  '${apiBaseUrl}/api/merchant/invoice/status?invoiceId=${selectedInvoice.id}',`,
      `  { headers: { 'X-Token': process.env.PAYMOCK_TOKEN! } }`,
      `);`,
      `const invoice = await res.json();`,
      ``,
      `// Create similar invoice`,
      `const created = await fetch('${apiBaseUrl}/api/merchant/invoice/create', {`,
      `  method: 'POST',`,
      `  headers: {`,
      `    'Content-Type': 'application/json',`,
      `    'X-Token': process.env.PAYMOCK_TOKEN!,`,
      `  },`,
      `  body: JSON.stringify({`,
      `    amount: ${selectedInvoice.amount},`,
      `    ccy: ${selectedInvoice.ccy},`,
      `    merchantPaymInfo: {`,
      `      reference: ${JSON.stringify(selectedInvoice.reference || 'order_1001')},`,
      `      destination: ${JSON.stringify(selectedInvoice.destination || 'Order payment')},`,
      `    },`,
      `  }),`,
      `}).then((r) => r.json());`,
    ].join('\n');
  }, [selectedInvoice, apiBaseUrl]);

  return (
    <div className="px-4 lg:px-6 py-4 md:py-6 space-y-6">
      <PageHeader
        title="Рахунки (Invoices)"
        description={`Історія транзакцій та платежів мерчанта ${selectedProject?.name || ''}`}
        icon={<Receipt className="h-5 w-5 text-primary" />}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-52">
            <Search className="absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
            <Input
              placeholder="Пошук за ID, ref..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-7 pl-8 text-xs bg-background/50"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <Button
              variant={filterStatus === 'all' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setFilterStatus('all')}
              className="h-7 text-xs"
            >
              Всі ({counts.all})
            </Button>
            <Button
              variant={filterStatus === 'success' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setFilterStatus('success')}
              className="h-7 text-xs text-emerald-400"
            >
              Успішні ({counts.success})
            </Button>
            <Button
              variant={filterStatus === 'created' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setFilterStatus('created')}
              className="h-7 text-xs text-amber-400"
            >
              Очікують ({counts.created})
            </Button>
            <Button
              variant={filterStatus === 'failure' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setFilterStatus('failure')}
              className="h-7 text-xs text-rose-400"
            >
              Відхилені ({counts.failure})
            </Button>
          </div>
        </div>
      </PageHeader>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-36">Invoice ID</TableHead>
                <TableHead>Призначення та деталі</TableHead>
                <TableHead>Сума</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Створено</TableHead>
                <TableHead className="text-right">Дії</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.length === 0 ? (
                <EmptyState
                  isTableRow
                  colSpan={6}
                  icon={<Receipt className="h-5 w-5" />}
                  title="Рахунків не знайдено"
                  description="За вказаним фільтром операцій не виявлено."
                />
              ) : (
                filteredInvoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-xs font-medium">
                      <div className="flex items-center gap-1">
                        <span className="text-foreground">{inv.id}</span>
                        <CopyButton
                          value={inv.id}
                          size="icon"
                          className="h-5 w-5 opacity-60 hover:opacity-100"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-medium text-foreground">{inv.destination || 'Оплата замовлення'}</div>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground font-mono">
                        {inv.reference && <span>Ref: {inv.reference}</span>}
                        {inv.payment_type && <span>Type: {inv.payment_type}</span>}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold text-xs text-foreground">
                      {formatCurrencyAmount(inv.amount, inv.ccy)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={inv.status} type="invoice" />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {new Date(inv.created_date).toLocaleString('uk-UA')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs gap-1 cursor-pointer"
                          onClick={() => setSelectedInvoice(inv)}
                        >
                          <Eye className="h-3 w-3" />
                          Деталі
                        </Button>
                        {isDemo ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1 cursor-pointer"
                            onClick={() => setDemoCheckoutId(inv.id)}
                          >
                            <CreditCard className="h-3 w-3" />
                            Чекаут
                          </Button>
                        ) : (
                          <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1">
                            <Link href={`/pay/${inv.id}`} target="_blank">
                              Чекаут
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!selectedInvoice} onOpenChange={(open) => !open && setSelectedInvoice(null)}>
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              Рахунок <span className="font-mono">{selectedInvoice?.id}</span>
              {selectedInvoice && <StatusBadge status={selectedInvoice.status} type="invoice" />}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {selectedInvoice?.destination || 'Оплата замовлення'}
            </DialogDescription>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
                <div>
                  <span className="text-[10px] uppercase text-muted-foreground block">Сума</span>
                  <span className="font-semibold font-mono">{formatCurrencyAmount(selectedInvoice.amount, selectedInvoice.ccy)}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-muted-foreground block">Reference</span>
                  <span className="font-mono">{selectedInvoice.reference || '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-muted-foreground block">Тип оплати</span>
                  <span className="font-mono uppercase">{selectedInvoice.payment_type || 'debit'}</span>
                </div>
              </div>

              {(selectedInvoice.failure_reason || selectedInvoice.err_code) && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-400 block">
                    Причина відмови
                  </span>
                  <p className="text-rose-300">{selectedInvoice.failure_reason || '—'}</p>
                  {selectedInvoice.err_code && (
                    <p className="font-mono text-[11px] text-rose-400/90">Code: {selectedInvoice.err_code}</p>
                  )}
                </div>
              )}

              {selectedPaymentInfo && (
                <div className="rounded-lg border border-border/60 bg-secondary/30 p-3 space-y-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Payment Info
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                    {selectedPaymentInfo.maskedPan && <div>PAN: {selectedPaymentInfo.maskedPan}</div>}
                    {selectedPaymentInfo.paymentSystem && <div>System: {selectedPaymentInfo.paymentSystem}</div>}
                    {selectedPaymentInfo.approvalCode && <div>Approval: {selectedPaymentInfo.approvalCode}</div>}
                    {selectedPaymentInfo.rrn && <div>RRN: {selectedPaymentInfo.rrn}</div>}
                    {selectedPaymentInfo.paymentMethod && <div>Method: {selectedPaymentInfo.paymentMethod}</div>}
                    {selectedPaymentInfo.country && <div>Country: {selectedPaymentInfo.country}</div>}
                  </div>
                </div>
              )}

              {selectedBasket.length > 0 && (
                <div className="rounded-lg border border-border/60 bg-secondary/20 p-3 space-y-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Кошик ({selectedBasket.length})
                  </span>
                  <div className="divide-y divide-border/50">
                    {selectedBasket.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between py-1.5 gap-2">
                        <span className="truncate">{item.name} × {item.qty}</span>
                        <span className="font-mono shrink-0">
                          {formatCurrencyAmount(item.total ?? (item.sum ?? item.price ?? 0) * (item.qty || 1), selectedInvoice.ccy)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedCancelList.length > 0 && (
                <div className="rounded-lg border border-border/60 bg-secondary/20 p-3 space-y-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    Скасування / Повернення ({selectedCancelList.length})
                  </span>
                  <div className="divide-y divide-border/50 font-mono text-[11px]">
                    {selectedCancelList.map((c, idx) => (
                      <div key={idx} className="flex items-center justify-between py-1.5 gap-2">
                        <span>{c.status} {c.extRef ? `(${c.extRef})` : ''}</span>
                        <span>{formatCurrencyAmount(c.amount, c.ccy ?? selectedInvoice.ccy)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-border/60 bg-secondary/20 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      API Snippet Export
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant={snippetTab === 'curl' ? 'secondary' : 'ghost'}
                      size="sm"
                      onClick={() => setSnippetTab('curl')}
                      className="h-6 px-2 text-[11px] font-mono cursor-pointer"
                    >
                      cURL
                    </Button>
                    <Button
                      type="button"
                      variant={snippetTab === 'ts' ? 'secondary' : 'ghost'}
                      size="sm"
                      onClick={() => setSnippetTab('ts')}
                      className="h-6 px-2 text-[11px] font-mono cursor-pointer"
                    >
                      TypeScript
                    </Button>
                    <CopyButton
                      value={snippetTab === 'curl' ? curlSnippet : tsSnippet}
                      label="Copy"
                      variant="outline"
                      size="sm"
                      className="h-6 px-2 text-[11px] cursor-pointer"
                    />
                  </div>
                </div>
                <pre className="overflow-x-auto rounded-md border border-border/60 bg-background p-2.5 font-mono text-[10px] leading-relaxed text-foreground/90">
                  <code>{snippetTab === 'curl' ? curlSnippet : tsSnippet}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      </Dialog>

      {isDemo && demoCheckoutInvoice && (
        <DemoCheckoutModal
          invoice={demoCheckoutInvoice}
          onSimulate={simulateDemoPayment}
          onClose={() => setDemoCheckoutId(null)}
        />
      )}
    </div>
  );
}

export function PageContent() {
  return (
    <DashboardRuntime>

      <Suspense fallback={<div className="p-8 text-xs text-muted-foreground">Завантаження рахунків...</div>}>
          <DashboardShell pageTitle="Рахунки">
            <InvoicesContent />
          </DashboardShell>
      </Suspense>

    </DashboardRuntime>
  );
}
