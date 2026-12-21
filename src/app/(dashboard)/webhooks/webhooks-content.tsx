'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { useDashboard } from '@/features/dashboard/components/dashboard-context';
import { DashboardShell } from '@/features/dashboard/components/dashboard-shell';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/shared/components/ui/table';
import { Button } from '@/shared/components/ui/button';
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from '@/shared/components/ui/dialog';
import { PageHeader } from '@/features/dashboard/components/page-header';
import { StatusBadge } from '@/shared/components/ui/status-badge';
import { CopyButton } from '@/shared/components/ui/copy-button';
import { EmptyState } from '@/shared/components/ui/empty-state';
import { Activity, Eye, RefreshCw } from 'lucide-react';
import type { WebhookLogRecord } from '@/shared/types/models';
import { DashboardRuntime } from '@/features/dashboard/components/dashboard-runtime';

function formatJson(raw: string | null | undefined): string {
  if (!raw) return '—';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function WebhooksContent() {
  const { webhookLogs, selectedProject, selectedProjectId, fetchData, isDemo } = useDashboard();
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'success' | 'error'>('all');
  const [selectedLog, setSelectedLog] = React.useState<WebhookLogRecord | null>(null);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [retryFeedback, setRetryFeedback] = React.useState<string | null>(null);

  const counts = React.useMemo(() => {
    let success = 0;
    let error = 0;
    for (const log of webhookLogs) {
      const code = log.status_code ?? 0;
      if (code >= 200 && code < 300) success++;
      else error++;
    }
    return { all: webhookLogs.length, success, error };
  }, [webhookLogs]);

  const filteredLogs = React.useMemo(() => {
    if (statusFilter === 'all') return webhookLogs;
    if (statusFilter === 'success') {
      return webhookLogs.filter((l) => (l.status_code ?? 0) >= 200 && (l.status_code ?? 0) < 300);
    }
    return webhookLogs.filter((l) => !((l.status_code ?? 0) >= 200 && (l.status_code ?? 0) < 300));
  }, [webhookLogs, statusFilter]);

  const handleRetry = async (log: WebhookLogRecord) => {
    if (isDemo) {
      setRetryFeedback('Повторна відправка вебхука недоступна в демо-режимі.');
      setTimeout(() => setRetryFeedback(null), 3000);
      return;
    }
    setRetryingId(log.id);
    setRetryFeedback(null);
    try {
      const res = await fetch('/api/admin/webhooks/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: log.invoice_id,
          projectId: selectedProjectId || log.project_id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Не вдалося повторно відправити вебхук');
      }
      setRetryFeedback(`Вебхук для ${log.invoice_id} повторно надіслано.`);
      await fetchData();
      setTimeout(() => setRetryFeedback(null), 4000);
    } catch (err) {
      setRetryFeedback(err instanceof Error ? err.message : 'Помилка повторної відправки');
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <div className="px-4 lg:px-6 py-4 md:py-6 space-y-6">
      <PageHeader
        title="Webhooks Monitor"
        description={`Журнал та статус доставки сповіщень мерчанта ${selectedProject?.name || ''}`}
        icon={<Activity className="h-5 w-5 text-primary" />}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <Button
            variant={statusFilter === 'all' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setStatusFilter('all')}
            className="h-7 text-xs"
          >
            Всі ({counts.all})
          </Button>
          <Button
            variant={statusFilter === 'success' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setStatusFilter('success')}
            className="h-7 text-xs text-emerald-400"
          >
            2xx Успішні ({counts.success})
          </Button>
          <Button
            variant={statusFilter === 'error' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setStatusFilter('error')}
            className="h-7 text-xs text-rose-400"
          >
            Помилки ({counts.error})
          </Button>
        </div>
      </PageHeader>

      {retryFeedback && (
        <div className="rounded-lg border border-border bg-secondary/50 px-3.5 py-2.5 text-xs text-foreground">
          {retryFeedback}
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32 min-w-[120px]">Статус</TableHead>
                <TableHead className="w-40">Invoice ID</TableHead>
                <TableHead>Target URL</TableHead>
                <TableHead className="w-24">Затримка</TableHead>
                <TableHead className="w-44">Час відправки</TableHead>
                <TableHead className="text-right w-40">Дії</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.length === 0 ? (
                <EmptyState
                  isTableRow
                  colSpan={6}
                  icon={<Activity className="h-5 w-5" />}
                  title="Вебхуків не знайдено"
                  description={
                    statusFilter === 'all'
                      ? "Вони з'являться тут автоматично при зміні статусу будь-якого рахунку."
                      : 'За обраним фільтром статусу вебхуків не виявлено.'
                  }
                />
              ) : (
                filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <StatusBadge
                        status={log.status_code ?? 0}
                        type="webhook"
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs font-medium text-foreground">
                      <div className="flex items-center gap-1">
                        <span>{log.invoice_id}</span>
                        <CopyButton
                          value={log.invoice_id}
                          size="icon"
                          className="h-5 w-5 opacity-60 hover:opacity-100"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground max-w-md truncate">
                      <div className="flex items-center gap-1 truncate">
                        <span title={log.url} className="select-all truncate">
                          {log.url}
                        </span>
                        <CopyButton
                          value={log.url}
                          size="icon"
                          className="h-5 w-5 shrink-0 opacity-60 hover:opacity-100"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {log.duration_ms !== null ? `${log.duration_ms} ms` : '—'}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {new Date(log.created_at).toLocaleString('uk-UA')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs gap-1 cursor-pointer"
                          onClick={() => setSelectedLog(log)}
                        >
                          <Eye className="h-3 w-3" />
                          Деталі
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={retryingId === log.id}
                          className="h-7 px-2 text-xs gap-1 cursor-pointer"
                          onClick={() => handleRetry(log)}
                          title="Повторити відправку вебхука"
                        >
                          <RefreshCw className={`h-3 w-3 ${retryingId === log.id ? 'animate-spin' : ''}`} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <div className="max-h-[75vh] overflow-y-auto space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              Деталі вебхука
              {selectedLog && <StatusBadge status={selectedLog.status_code ?? 0} type="webhook" />}
            </DialogTitle>
            <DialogDescription className="font-mono text-xs break-all">
              {selectedLog?.url}
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-border/60 bg-muted/20 p-3 font-mono">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase">Invoice ID</span>
                  <span className="text-foreground">{selectedLog.invoice_id}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase">Час відповіді</span>
                  <span className="text-foreground">{selectedLog.duration_ms !== null ? `${selectedLog.duration_ms} ms` : '—'}</span>
                </div>
              </div>

              {selectedLog.error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-destructive block mb-1">
                    Error
                  </span>
                  <pre className="font-mono text-[11px] text-destructive whitespace-pre-wrap break-words">
                    {selectedLog.error}
                  </pre>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Request Body
                  </span>
                  {selectedLog.request_body && (
                    <CopyButton value={selectedLog.request_body} size="icon" className="h-6 w-6" />
                  )}
                </div>
                <pre className="rounded-lg border border-border bg-secondary/40 p-3 font-mono text-[11px] overflow-x-auto max-h-56 whitespace-pre-wrap break-words">
                  {formatJson(selectedLog.request_body)}
                </pre>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Response Body
                  </span>
                  {selectedLog.response_body && (
                    <CopyButton value={selectedLog.response_body} size="icon" className="h-6 w-6" />
                  )}
                </div>
                <pre className="rounded-lg border border-border bg-secondary/40 p-3 font-mono text-[11px] overflow-x-auto max-h-56 whitespace-pre-wrap break-words">
                  {formatJson(selectedLog.response_body)}
                </pre>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={retryingId === selectedLog.id}
                  onClick={() => handleRetry(selectedLog)}
                  className="h-8 gap-1.5 text-xs cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${retryingId === selectedLog.id ? 'animate-spin' : ''}`} />
                  Повторити відправку
                </Button>
              </div>
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}

export function PageContent() {
  return (
    <DashboardRuntime>

      <Suspense fallback={<div className="p-8 text-xs text-muted-foreground">Завантаження вебхуків...</div>}>
          <DashboardShell pageTitle="Webhooks Monitor">
            <WebhooksContent />
          </DashboardShell>
      </Suspense>

    </DashboardRuntime>
  );
}
