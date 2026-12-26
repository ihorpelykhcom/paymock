import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  Plus,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  formatMoney,
  type Invoice,
  paymockRequest,
  type Project,
  type ProjectStats,
} from '@/lib/paymock-api';

const STATUS_STYLE: Record<string, string> = {
  success: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  hold: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  created: 'bg-primary/12 text-primary',
  reversed: 'bg-muted text-muted-foreground',
  failure: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  expired: 'bg-muted text-muted-foreground',
};

export function InvoicesView({
  project,
  onOpenCreate,
  refreshKey,
}: {
  project: Project;
  onOpenCreate: () => void;
  refreshKey: number;
}) {
  const [items, setItems] = useState<Invoice[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await paymockRequest<{ items: Invoice[]; stats: ProjectStats }>(
        `/invoices?projectId=${encodeURIComponent(project.id)}&status=${statusFilter}`,
      );
      setItems(res.items);
      setStats(res.stats);
    } finally {
      setLoading(false);
    }
  }, [project.id, statusFilter]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const handleCapture = async (inv: Invoice) => {
    setBusy(true);
    try {
      const updated = await paymockRequest<Invoice>(`/invoices/${encodeURIComponent(inv.id)}/finalize`, {
        method: 'POST',
        body: { projectId: project.id, amount: inv.amount },
      });
      setSelected(updated);
      await load();
      flash('Hold списано (captured)');
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async (inv: Invoice) => {
    const minor = refundAmount ? Math.round(Number(refundAmount) * 100) : inv.finalAmount;
    setBusy(true);
    try {
      const updated = await paymockRequest<Invoice>(`/invoices/${encodeURIComponent(inv.id)}/refund`, {
        method: 'POST',
        body: { projectId: project.id, amount: minor },
      });
      setSelected(updated);
      setRefundAmount('');
      await load();
      flash('Повернення виконано');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-5">
      {notice && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Оплачений обсяг', val: formatMoney(stats?.totalVolume || 0, 980), icon: CreditCard },
          { label: 'Успішні', val: String(stats?.successCount || 0), icon: CheckCircle2 },
          { label: 'У Hold', val: String(stats?.holdCount || 0), icon: Lock },
          { label: 'Повернення / Відмови', val: `${stats?.reversedCount || 0} / ${stats?.failedCount || 0}`, icon: XCircle },
        ].map(({ label, val, icon: Icon }) => (
          <Card key={label} className="rounded-2xl border-border/70 shadow-none">
            <CardContent className="flex flex-col gap-2 p-4">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="size-3.5" /> {label}
              </span>
              <div className="text-2xl font-semibold tabular-nums">{val}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-2xl border-border/70 shadow-none">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <CardTitle className="text-sm font-semibold">Інвойси ({items.length})</CardTitle>
          <div className="flex flex-wrap gap-1 rounded-xl border border-border/70 bg-muted/30 p-1 text-xs">
            {['all', 'created', 'hold', 'success', 'reversed', 'failure'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize ${
                  statusFilter === st ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {loading ? (
            <p className="py-8 text-center text-xs text-muted-foreground">Завантаження інвойсів…</p>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-xs text-muted-foreground">Ще немає жодного інвойсу.</p>
              <Button type="button" variant="outline" size="sm" onClick={onOpenCreate} className="h-8 gap-1.5 rounded-xl text-xs">
                <Plus className="size-3.5" /> Створити тестовий платіж
              </Button>
            </div>
          ) : (
            items.map((inv) => (
              <button
                key={inv.id}
                type="button"
                onClick={() => {
                  setSelected(inv);
                  setRefundAmount('');
                }}
                className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/40 px-4 py-3 text-left text-xs transition-colors hover:bg-muted/70"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium">{inv.id}</span>
                    <Badge className={`rounded-md text-[10px] uppercase hover:opacity-100 ${STATUS_STYLE[inv.status] || ''}`}>
                      {inv.status}
                    </Badge>
                    {inv.paymentType === 'hold' && (
                      <Badge variant="outline" className="rounded-md text-[10px]">HOLD</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-muted-foreground">{inv.destination || inv.reference || 'Без опису'}</p>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-sm font-semibold">{formatMoney(inv.amount, inv.ccy)}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {new Date(inv.createdAt * 1000).toLocaleString('uk-UA')}
                  </div>
                </div>
              </button>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="rounded-2xl sm:max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-base font-semibold">
                  <span className="font-mono">{selected.id}</span>
                  <Badge className={`rounded-md text-[10px] uppercase ${STATUS_STYLE[selected.status] || ''}`}>
                    {selected.status}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Сума: <b>{formatMoney(selected.amount, selected.ccy)}</b> · Залишок:{' '}
                  <b>{formatMoney(selected.finalAmount, selected.ccy)}</b>
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 rounded-xl text-xs">
                    <a href={`/pay/${selected.id}`} target="_blank" rel="noopener noreferrer">
                      Відкрити Checkout <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                  {selected.status === 'hold' && (
                    <Button type="button" size="sm" disabled={busy} onClick={() => void handleCapture(selected)} className="h-8 gap-1.5 rounded-xl text-xs">
                      <CheckCircle2 className="size-3.5" /> Списати Hold (Capture)
                    </Button>
                  )}
                </div>

                {(selected.status === 'success' || selected.status === 'hold') && (
                  <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border/70 bg-muted/30 p-3">
                    <div className="flex flex-1 flex-col gap-1">
                      <Label htmlFor="ref-amt" className="text-xs">
                        Сума повернення (порожньо = повний рефанд)
                      </Label>
                      <Input
                        id="ref-amt"
                        type="number"
                        step="0.01"
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        placeholder={String((selected.finalAmount || selected.amount) / 100)}
                        className="h-8 rounded-lg text-xs"
                      />
                    </div>
                    <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => void handleRefund(selected)} className="h-8 gap-1.5 rounded-lg text-xs">
                      <RotateCcw className="size-3.5" /> Повернути
                    </Button>
                  </div>
                )}

                {selected.cancelList.length > 0 && (
                  <div className="space-y-1.5 text-xs">
                    <div className="font-medium text-muted-foreground">Історія повернень</div>
                    {selected.cancelList.map((c, i) => (
                      <div key={i} className="flex justify-between rounded-lg bg-muted/40 px-3 py-2">
                        <span>{c.extRef || 'refund'}</span>
                        <span className="font-semibold tabular-nums">−{formatMoney(c.amount, c.ccy)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
