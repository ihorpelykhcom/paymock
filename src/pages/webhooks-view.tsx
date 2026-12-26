import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Send, ShieldCheck, Webhook, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { paymockRequest, type Project, type WebhookLog } from '@/lib/paymock-api';

export function WebhooksView({ project }: { project: Project }) {
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [pinging, setPinging] = useState(false);
  const [overrideUrl, setOverrideUrl] = useState('');
  const [selected, setSelected] = useState<WebhookLog | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // HMAC Verifier state
  const [verifyTs, setVerifyTs] = useState('');
  const [verifyBody, setVerifyBody] = useState('');
  const [verifySig, setVerifySig] = useState('');
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await paymockRequest<{ items: WebhookLog[] }>(
        `/webhooks?projectId=${encodeURIComponent(project.id)}`,
      );
      setLogs(res.items);
    } finally {
      setLoading(false);
    }
  }, [project.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleTestPing = async () => {
    setPinging(true);
    setError('');
    setNotice('');
    try {
      const entry = await paymockRequest<WebhookLog>('/webhooks/test', {
        method: 'POST',
        body: { projectId: project.id, url: overrideUrl.trim() },
      });
      await load();
      setNotice(
        entry.error
          ? `Помилка доставки: ${entry.error}`
          : `Test ping надіслано (HTTP ${entry.statusCode}, ${entry.durationMs}ms)`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка відправки test.ping');
    } finally {
      setPinging(false);
    }
  };

  const handleRetry = async (logId: string) => {
    await paymockRequest('/webhooks/retry', {
      method: 'POST',
      body: { projectId: project.id, logId },
    });
    await load();
    setNotice('Вебхук надіслано повторно');
  };

  const handleVerify = async () => {
    const res = await paymockRequest<{ valid: boolean }>('/webhooks/verify', {
      method: 'POST',
      body: {
        projectId: project.id,
        timestamp: Number(verifyTs),
        rawBody: verifyBody,
        signature: verifySig,
      },
    });
    setVerifyResult(res.valid);
  };

  return (
    <div className="flex w-full flex-col gap-5">
      {notice && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">{notice}</p>}
      {error && <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">{error}</p>}

      <Card className="rounded-2xl border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Send className="size-4 text-primary" /> Тестовий підписаний вебхук (`test.ping`)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-2">
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="wh-test-url" className="text-xs">
              URL (порожньо = {project.defaultWebhookUrl || 'не задано'})
            </Label>
            <Input
              id="wh-test-url"
              value={overrideUrl}
              onChange={(e) => setOverrideUrl(e.target.value)}
              placeholder={project.defaultWebhookUrl || 'https://webhook.site/...'}
              className="h-9 rounded-xl text-xs"
            />
          </div>
          <Button type="button" disabled={pinging} onClick={() => void handleTestPing()} className="h-9 gap-1.5 rounded-xl px-4 text-xs">
            <Send className="size-3.5" /> {pinging ? 'Надсилаю…' : 'Надіслати test.ping'}
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Webhook className="size-4" /> Журнал доставок ({logs.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {loading ? (
            <p className="py-8 text-center text-xs text-muted-foreground">Завантаження логів…</p>
          ) : logs.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Вебхуків ще не було. Вкажіть URL та оплатіть тестовий інвойс або натисніть «Надіслати test.ping».
            </p>
          ) : (
            logs.map((l) => {
              const ok = l.statusCode >= 200 && l.statusCode < 300 && !l.error;
              return (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/40 px-4 py-3 text-xs">
                  <button type="button" onClick={() => setSelected(l)} className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-2">
                      {ok ? <CheckCircle2 className="size-3.5 text-emerald-500" /> : <XCircle className="size-3.5 text-rose-500" />}
                      <span className="font-mono font-medium">{l.event}</span>
                      <Badge variant="secondary" className="rounded-md font-mono text-[10px]">
                        {l.error ? 'ERR' : `HTTP ${l.statusCode}`}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground tabular-nums">{l.durationMs}ms</span>
                    </div>
                    <p className="mt-0.5 truncate text-muted-foreground">{l.url}</p>
                  </button>
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleRetry(l.id)} className="h-8 gap-1 rounded-lg text-xs">
                    <RefreshCw className="size-3" /> Retry
                  </Button>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="size-4 text-primary" /> Перевірка підпису HMAC-SHA256
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <Input value={verifyTs} onChange={(e) => setVerifyTs(e.target.value)} placeholder="X-Paymock-Timestamp" className="h-9 rounded-xl font-mono text-xs" />
          <Input value={verifySig} onChange={(e) => setVerifySig(e.target.value)} placeholder="X-Paymock-Signature (sha256=...)" className="h-9 rounded-xl font-mono text-xs" />
          <Input value={verifyBody} onChange={(e) => setVerifyBody(e.target.value)} placeholder="Raw JSON body" className="h-9 rounded-xl font-mono text-xs" />
          <div className="flex items-center gap-3 sm:col-span-3">
            <Button type="button" variant="outline" size="sm" onClick={() => void handleVerify()} className="h-8 rounded-xl text-xs">
              Перевірити підпис
            </Button>
            {verifyResult !== null && (
              <Badge className={verifyResult ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-600'}>
                {verifyResult ? 'Підпис валідний ✓' : 'Підпис не співпадає'}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="rounded-2xl sm:max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base font-semibold">Інспектор вебхука</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-3 text-xs">
                <div>
                  <div className="mb-1 font-medium text-muted-foreground">X-Paymock-Signature</div>
                  <code className="block break-all rounded-lg bg-muted p-2 font-mono text-[11px]">{selected.signature}</code>
                </div>
                <div>
                  <div className="mb-1 font-medium text-muted-foreground">Request Body</div>
                  <pre className="max-h-44 overflow-auto rounded-lg bg-muted p-2.5 font-mono text-[11px]">{selected.requestBody}</pre>
                </div>
                {(selected.responseBody || selected.error) && (
                  <div>
                    <div className="mb-1 font-medium text-muted-foreground">Response / Error</div>
                    <pre className="max-h-36 overflow-auto rounded-lg bg-muted p-2.5 font-mono text-[11px]">
                      {selected.error || selected.responseBody}
                    </pre>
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
