import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type Invoice, paymockRequest, type Project } from '@/lib/paymock-api';

function StepBar({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="mb-1 flex items-center gap-2">
      {steps.map((label, idx) => (
        <div key={label} className="flex flex-1 items-center gap-2">
          <span
            className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
              idx < current
                ? 'bg-emerald-500 text-white'
                : idx === current
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
            }`}
          >
            {idx < current ? <Check className="size-3" /> : idx + 1}
          </span>
          <span className={`text-xs ${idx === current ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
            {label}
          </span>
          {idx < steps.length - 1 && <div className="h-px flex-1 bg-border/70" />}
        </div>
      ))}
    </div>
  );
}

export function AddProjectDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (p: Project) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [edrpou, setEdrpou] = useState('40123456');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<{ project: Project; token: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setName('');
      setEdrpou('40123456');
      setWebhookUrl('');
      setError('');
      setCreated(null);
      setCopied(false);
    }
    onOpenChange(next);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await paymockRequest<{ project: Project; token: string }>('/projects', {
        method: 'POST',
        body: { name: name.trim(), edrpou: edrpou.trim(), defaultWebhookUrl: webhookUrl.trim() },
      });
      setCreated(res);
      await onCreated(res.project);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося створити проєкт');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <StepBar steps={['Мерчант', 'Токен']} current={created ? 1 : 0} />

        {!created ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">Новий мерчант-проєкт</DialogTitle>
              <DialogDescription className="text-xs">
                Ізольована пісочниця зі своїм X-Token та секретом вебхуків.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="mt-1 flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pm-name" className="text-xs">Назва магазину</Label>
                <Input id="pm-name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Coffee Shop" className="h-10 rounded-xl" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pm-edrpou" className="text-xs">ЄДРПОУ (для квитанції)</Label>
                <Input id="pm-edrpou" value={edrpou} onChange={(e) => setEdrpou(e.target.value)} placeholder="40123456" className="h-10 rounded-xl" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pm-wh" className="text-xs">Webhook URL (необов&apos;язково)</Label>
                <Input id="pm-wh" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://example.com/api/paymock/webhook" className="h-10 rounded-xl" />
              </div>
              {error && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} className="h-9 rounded-xl text-xs">Скасувати</Button>
                <Button type="submit" disabled={saving} className="h-9 gap-1.5 rounded-xl px-4 text-xs">
                  {saving ? 'Створюю…' : 'Далі'} <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">Збережіть X-Token</DialogTitle>
              <DialogDescription className="text-xs">
                Токен показується лише один раз — сервер зберігає тільки SHA-256 хеш.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-1 flex flex-col gap-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                <code className="block break-all text-xs font-medium">{created.token}</code>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    await navigator.clipboard.writeText(created.token).catch(() => {});
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  }}
                  className="h-10 gap-1.5 rounded-xl px-4 text-xs"
                >
                  {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                  {copied ? 'Скопійовано' : 'Копіювати'}
                </Button>
                <Button type="button" onClick={() => handleOpenChange(false)} className="h-10 flex-1 rounded-xl text-xs font-medium">
                  Готово
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function CreateInvoiceDialog({
  open,
  onOpenChange,
  project,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  onCreated: () => Promise<void>;
}) {
  const [amountMajor, setAmountMajor] = useState('420');
  const [ccy, setCcy] = useState(980);
  const [paymentType, setPaymentType] = useState<'debit' | 'hold'>('debit');
  const [destination, setDestination] = useState('Оплата замовлення #1042');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<Invoice | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setError('');
      setCreated(null);
    }
    onOpenChange(next);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const minor = Math.round(Number(amountMajor) * 100);
    if (!Number.isFinite(minor) || minor <= 0) {
      setError('Вкажіть коректну суму');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const inv = await paymockRequest<Invoice>('/invoices', {
        method: 'POST',
        body: {
          projectId: project.id,
          amount: minor,
          ccy,
          paymentType,
          destination: destination.trim(),
          reference: `ord_${Date.now().toString(36)}`,
        },
      });
      setCreated(inv);
      await onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося створити інвойс');
    } finally {
      setSaving(false);
    }
  };

  const localPayUrl = created ? `/pay/${created.id}` : '';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <StepBar steps={['Параметри', 'Checkout']} current={created ? 1 : 0} />

        {!created ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">Новий тестовий інвойс</DialogTitle>
              <DialogDescription className="text-xs">
                Створіть платіж для <b>{project.name}</b> і протестуйте оплату в 1 клік.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="mt-1 flex flex-col gap-3.5">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 flex flex-col gap-1.5">
                  <Label htmlFor="inv-amt" className="text-xs">Сума</Label>
                  <Input id="inv-amt" type="number" step="0.01" min="1" required value={amountMajor} onChange={(e) => setAmountMajor(e.target.value)} className="h-10 rounded-xl" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs">Валюта</Label>
                  <div className="flex h-10 items-center rounded-xl border border-input p-1 text-xs">
                    {[{ c: 980, l: '₴' }, { c: 840, l: '$' }, { c: 978, l: '€' }].map((x) => (
                      <button
                        key={x.c}
                        type="button"
                        onClick={() => setCcy(x.c)}
                        className={`flex-1 rounded-lg py-1 font-medium ${ccy === x.c ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
                      >
                        {x.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                {(['debit', 'hold'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPaymentType(t)}
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs font-medium ${
                      paymentType === t ? 'border-primary bg-primary/10 text-primary' : 'border-border/70 text-muted-foreground'
                    }`}
                  >
                    {t === 'debit' ? 'Debit (одразу)' : 'Hold (2-етапний)'}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="inv-dest" className="text-xs">Призначення</Label>
                <Input id="inv-dest" value={destination} onChange={(e) => setDestination(e.target.value)} className="h-10 rounded-xl" />
              </div>

              {error && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} className="h-9 rounded-xl text-xs">Скасувати</Button>
                <Button type="submit" disabled={saving} className="h-9 gap-1.5 rounded-xl px-4 text-xs">
                  {saving ? 'Створюю…' : 'Створити'} <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">Інвойс створено</DialogTitle>
              <DialogDescription className="text-xs">
                ID: <code>{created.id}</code>
              </DialogDescription>
            </DialogHeader>
            <div className="mt-1 flex flex-col gap-3">
              <Button asChild className="h-10 w-full gap-1.5 rounded-xl text-xs font-medium">
                <a href={localPayUrl} target="_blank" rel="noopener noreferrer">
                  Відкрити платіжну сторінку <ExternalLink className="size-3.5" />
                </a>
              </Button>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} className="h-9 w-full rounded-xl text-xs">
                Закрити
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
