import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Lock,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMoney, paymockRequest, type PublicCheckout } from '@/lib/paymock-api';

export function CheckoutPage({ invoiceId }: { invoiceId: string }) {
  const [data, setData] = useState<PublicCheckout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await paymockRequest<PublicCheckout>(
        `/public/checkout/${encodeURIComponent(invoiceId)}`,
        { auth: false },
      );
      setData(res);
      setSecondsLeft(Math.max(0, res.expiresAt - Math.floor(Date.now() / 1000)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Платіж не знайдено');
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [secondsLeft]);

  const handlePay = async (method: 'card' | 'apple_pay' | 'google_pay') => {
    setProcessing(true);
    setError('');
    try {
      const updated = await paymockRequest<PublicCheckout>(
        `/public/checkout/${encodeURIComponent(invoiceId)}/action`,
        {
          method: 'POST',
          auth: false,
          body: {
            action: 'pay',
            method,
            maskedPan: '4242 42** **** 4242',
            paymentSystem: 'visa',
          },
        },
      );
      setData(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка виконання оплати');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-muted/30 p-4 text-sm text-muted-foreground">
        Завантаження оплати…
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-muted/30 p-4">
        <Card className="max-w-sm rounded-2xl p-6 text-center shadow-none">
          <AlertCircle className="mx-auto size-8 text-destructive" />
          <p className="mt-3 text-sm font-semibold">{error || 'Інвойс не знайдено'}</p>
        </Card>
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const isFinal = data.status !== 'created' && data.status !== 'processing';

  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/40 p-4 sm:p-8">
      <Card className="grid w-full max-w-4xl overflow-hidden rounded-3xl border-border/80 shadow-lg lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 border-b border-border/60 bg-muted/40 p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <CreditCard className="size-4" />
              </div>
              <div>
                <div className="text-sm font-semibold">{data.merchantName}</div>
                <div className="text-[11px] text-muted-foreground">ЄДРПОУ {data.edrpou}</div>
              </div>
            </div>

            <div>
              <div className="text-xs text-muted-foreground">До сплати</div>
              <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
                {formatMoney(data.amount, data.ccy)}
              </div>
              {data.paymentType === 'hold' && (
                <Badge variant="outline" className="mt-2 gap-1 rounded-lg text-[11px]">
                  <Lock className="size-3" /> Замороження суми (Hold)
                </Badge>
              )}
            </div>

            {data.destination && <p className="text-xs leading-relaxed text-muted-foreground">{data.destination}</p>}

            {data.basket.length > 0 && (
              <div className="space-y-2 border-t border-border/60 pt-4 text-xs">
                {data.basket.map((b, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="truncate text-muted-foreground">
                      {b.name} × {b.qty}
                    </span>
                    <span className="font-medium tabular-nums">{formatMoney(b.sum, data.ccy)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border/60 pt-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" /> Захищена оплата
            </span>
            {!isFinal && (
              <span className="flex items-center gap-1 font-mono tabular-nums">
                <Clock className="size-3" /> {mm}:{ss}
              </span>
            )}
          </div>
        </div>

        <CardContent className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:col-span-7">
          {isFinal ? (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              {data.status === 'success' || data.status === 'hold' ? (
                <CheckCircle2 className="size-14 text-emerald-500" />
              ) : (
                <XCircle className="size-14 text-rose-500" />
              )}
              <div className="space-y-1">
                <h2 className="text-xl font-semibold">
                  {data.status === 'success'
                    ? 'Оплата успішна! Дякуємо'
                    : data.status === 'hold'
                      ? 'Кошти успішно зарезервовано'
                      : data.status === 'reversed'
                        ? 'Платіж повернено'
                        : 'Оплату не виконано'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {data.failureReason ||
                    `Сума ${formatMoney(data.amount, data.ccy)} · ${data.merchantName}`}
                </p>
              </div>
              {(data.status === 'success' || data.status === 'hold') && data.successUrl && (
                <Button asChild className="h-10 gap-1.5 rounded-xl px-6 text-xs font-medium">
                  <a href={data.successUrl}>
                    Повернутися на сайт <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
              {(data.status === 'failure' || data.status === 'expired') && data.failUrl && (
                <Button asChild variant="outline" className="h-10 gap-1.5 rounded-xl px-6 text-xs">
                  <a href={data.failUrl}>
                    Повернутися назад <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={processing}
                  onClick={() => void handlePay('apple_pay')}
                  className="h-10 gap-2 rounded-xl text-xs font-medium"
                >
                  <Smartphone className="size-4" /> Apple Pay
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={processing}
                  onClick={() => void handlePay('google_pay')}
                  className="h-10 gap-2 rounded-xl text-xs font-medium"
                >
                  <Smartphone className="size-4" /> Google Pay
                </Button>
              </div>

              <div className="space-y-3 rounded-2xl border border-border/80 bg-muted/25 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">Банківська картка</span>
                  <span className="font-mono text-[11px] uppercase text-muted-foreground">VISA</span>
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="co-pan" className="text-[11px] text-muted-foreground">Номер картки</Label>
                  <Input id="co-pan" readOnly value="4242 42** **** 4242" className="h-10 rounded-xl bg-background font-mono text-sm tracking-wider" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="co-exp" className="text-[11px] text-muted-foreground">Термін дії</Label>
                    <Input id="co-exp" readOnly value="12 / 29" className="h-10 rounded-xl bg-background font-mono text-sm" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="co-cvv" className="text-[11px] text-muted-foreground">CVV</Label>
                    <Input id="co-cvv" readOnly value="424" className="h-10 rounded-xl bg-background font-mono text-sm" />
                  </div>
                </div>
              </div>

              {error && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}

              <Button
                type="button"
                disabled={processing}
                onClick={() => void handlePay('card')}
                className="h-11 w-full rounded-xl text-sm font-medium"
              >
                {processing ? 'Обробка платежу…' : `Сплатити ${formatMoney(data.amount, data.ccy)}`}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
