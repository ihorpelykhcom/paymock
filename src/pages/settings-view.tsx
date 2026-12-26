import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Bot, Check, Copy, KeyRound, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type PAT, paymockRequest, type Project } from '@/lib/paymock-api';

export function SettingsView({
  project,
  onUpdated,
  onDeleted,
}: {
  project: Project;
  onUpdated: () => Promise<void>;
  onDeleted: () => Promise<void>;
}) {
  const [name, setName] = useState(project.name);
  const [edrpou, setEdrpou] = useState(project.edrpou);
  const [webhookUrl, setWebhookUrl] = useState(project.defaultWebhookUrl);
  const [successUrl, setSuccessUrl] = useState(project.defaultSuccessUrl);
  const [failUrl, setFailUrl] = useState(project.defaultFailUrl);
  const [saving, setSaving] = useState(false);
  const [newToken, setNewToken] = useState('');
  const [pats, setPats] = useState<PAT[]>([]);
  const [patName, setPatName] = useState('');
  const [newPat, setNewPat] = useState('');
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(project.name);
    setEdrpou(project.edrpou);
    setWebhookUrl(project.defaultWebhookUrl);
    setSuccessUrl(project.defaultSuccessUrl);
    setFailUrl(project.defaultFailUrl);
  }, [project]);

  const loadPats = useCallback(async () => {
    const res = await paymockRequest<{ items: PAT[] }>('/tokens');
    setPats(res.items);
  }, []);

  useEffect(() => {
    void loadPats();
  }, [loadPats]);

  const mcpConfig = JSON.stringify(
    {
      mcpServers: {
        paymock: {
          url: `${window.location.origin}/mcp`,
          headers: { Authorization: 'Bearer pmk_usr_YOUR_PAT_TOKEN' },
        },
      },
    },
    null,
    2,
  );

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await paymockRequest(`/projects/${encodeURIComponent(project.id)}`, {
        method: 'PATCH',
        body: {
          name: name.trim(),
          edrpou: edrpou.trim(),
          defaultWebhookUrl: webhookUrl.trim(),
          defaultSuccessUrl: successUrl.trim(),
          defaultFailUrl: failUrl.trim(),
        },
      });
      await onUpdated();
      setNotice('Налаштування збережено');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка збереження');
    } finally {
      setSaving(false);
    }
  };

  const handleRotate = async () => {
    if (!window.confirm('Перевипустити X-Token? Старий токен перестане працювати.')) return;
    const res = await paymockRequest<{ token: string }>(
      `/projects/${encodeURIComponent(project.id)}/rotate-token`,
      { method: 'POST' },
    );
    setNewToken(res.token);
    await onUpdated();
  };

  const handleCreatePat = async (e: FormEvent) => {
    e.preventDefault();
    if (!patName.trim()) return;
    const res = await paymockRequest<{ token: string }>('/tokens', {
      method: 'POST',
      body: { name: patName.trim() },
    });
    setPatName('');
    setNewPat(res.token);
    await loadPats();
  };

  return (
    <div className="flex w-full flex-col gap-5">
      {notice && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">{notice}</p>}
      {error && <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">{error}</p>}

      <Card className="rounded-2xl border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Основні параметри мерчанта</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="grid gap-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="st-name" className="text-xs">Назва</Label>
              <Input id="st-name" required value={name} onChange={(e) => setName(e.target.value)} className="h-9 rounded-xl text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="st-edrpou" className="text-xs">ЄДРПОУ</Label>
              <Input id="st-edrpou" value={edrpou} onChange={(e) => setEdrpou(e.target.value)} className="h-9 rounded-xl text-xs" />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="st-wh" className="text-xs">Default Webhook URL</Label>
              <Input id="st-wh" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://..." className="h-9 rounded-xl text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="st-ok" className="text-xs">Success Redirect URL</Label>
              <Input id="st-ok" value={successUrl} onChange={(e) => setSuccessUrl(e.target.value)} placeholder="https://.../success" className="h-9 rounded-xl text-xs" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="st-fail" className="text-xs">Fail Redirect URL</Label>
              <Input id="st-fail" value={failUrl} onChange={(e) => setFailUrl(e.target.value)} placeholder="https://.../fail" className="h-9 rounded-xl text-xs" />
            </div>
            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" disabled={saving} className="h-9 gap-1.5 rounded-xl px-4 text-xs">
                <Save className="size-3.5" /> {saving ? 'Зберігаю…' : 'Зберегти'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/70 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="size-4" /> Ключі проєкту
          </CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={() => void handleRotate()} className="h-8 gap-1.5 rounded-xl text-xs">
            <RefreshCw className="size-3.5" /> Перевипустити X-Token
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-xs">
          <div className="rounded-xl bg-muted/40 px-3.5 py-2.5">
            X-Token: <code className="font-mono font-medium">{project.tokenPrefix}</code>
          </div>
          {newToken && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              Новий X-Token (збережіть зараз): <code className="mt-1 block break-all font-mono font-semibold">{newToken}</code>
            </div>
          )}
          <div className="rounded-xl bg-muted/40 px-3.5 py-2.5">
            Webhook Secret (HMAC): <code className="break-all font-mono font-medium">{project.webhookSecret}</code>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/70 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Bot className="size-4 text-primary" /> Персональні PAT-токени та MCP
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <form onSubmit={handleCreatePat} className="flex gap-2">
            <Input value={patName} onChange={(e) => setPatName(e.target.value)} placeholder="Назва PAT (наприклад, Cursor MCP)" className="h-9 max-w-xs rounded-xl text-xs" />
            <Button type="submit" size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
              <Plus className="size-3.5" /> Створити PAT
            </Button>
          </form>
          {newPat && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
              <code className="break-all font-mono font-semibold">{newPat}</code>
            </div>
          )}
          {pats.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl bg-muted/40 px-3.5 py-2 text-xs">
              <span><b>{p.name}</b> <code className="ml-2 text-muted-foreground">{p.keyPrefix}</code></span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => void paymockRequest(`/tokens/${encodeURIComponent(p.id)}`, { method: 'DELETE' }).then(loadPats)}
                className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
          <div className="mt-1 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Конфіг MCP</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                await navigator.clipboard.writeText(mcpConfig).catch(() => {});
                setCopiedMcp(true);
                window.setTimeout(() => setCopiedMcp(false), 1800);
              }}
              className="h-7 gap-1 rounded-lg text-xs"
            >
              {copiedMcp ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
              {copiedMcp ? 'Скопійовано' : 'Копіювати JSON'}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-muted/50 p-3 font-mono text-[11px] text-muted-foreground">{mcpConfig}</pre>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-destructive/30 shadow-none">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <div className="text-xs font-semibold text-destructive">Видалити проєкт</div>
            <p className="text-xs text-muted-foreground">Видалить <b>{project.name}</b>, усі інвойси та логи вебхуків.</p>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={async () => {
              if (!window.confirm(`Видалити проєкт «${project.name}»?`)) return;
              await paymockRequest(`/projects/${encodeURIComponent(project.id)}`, { method: 'DELETE' });
              await onDeleted();
            }}
            className="h-9 gap-1.5 rounded-xl text-xs"
          >
            <Trash2 className="size-3.5" /> Видалити
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
