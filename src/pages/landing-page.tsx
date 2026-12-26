import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Lock,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Webhook,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const FEATURES = [
  {
    icon: CreditCard,
    title: 'Checkout + 3DSecure симулятор',
    desc: 'Реалістична платіжна сторінка /pay/:id із 3DS OTP модалкою, Apple/Google Pay (mock) та пресетами карток.',
  },
  {
    icon: Lock,
    title: 'Hold & Capture + часткові рефанди',
    desc: 'Двостадійні платежі (hold → finalize) та точні часткові повернення з історією cancelList.',
  },
  {
    icon: Webhook,
    title: 'Підписані вебхуки (HMAC-SHA256)',
    desc: 'X-Paymock-Signature, SSRF-захист, інспектор payload/response, Retry в 1 клік та HMAC-верифікатор.',
  },
  {
    icon: RefreshCw,
    title: 'Idempotency-Key як у Stripe',
    desc: 'Безпечні повторні запити на створення інвойсу без ризику дублювання платежів.',
  },
  {
    icon: ShieldCheck,
    title: 'Повна ізоляція даних',
    desc: 'У кожного користувача свої проєкти, інвойси та логи. Усі токени зберігаються лише як SHA-256 хеші.',
  },
  {
    icon: Sparkles,
    title: 'Вбудований MCP Server',
    desc: 'Підключайте Cursor, Claude чи Antigravity до PayMock через /mcp та PAT-токени pmk_usr_...',
  },
];

export function LandingPage({
  dark,
  onToggleTheme,
  onNavigate,
}: {
  dark: boolean;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button type="button" onClick={() => onNavigate('/')} className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <CreditCard className="size-4" />
            </div>
            <span className="text-base font-semibold tracking-tight">PayMock</span>
            <Badge variant="secondary" className="hidden rounded-md font-mono text-[10px] sm:inline-flex">
              SANDBOX
            </Badge>
          </button>

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => onNavigate('/docs')} className="h-9 gap-1.5 rounded-xl text-xs">
              <BookOpen className="size-4" /> Документація
            </Button>
            <Button type="button" variant="outline" size="icon" aria-label="Перемкнути тему" onClick={onToggleTheme} className="size-9 rounded-xl">
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <Button type="button" size="sm" onClick={() => onNavigate('/app')} className="h-9 gap-1.5 rounded-xl px-4 text-xs font-medium">
              Кабінет <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-12 sm:px-6 sm:py-16">
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <Badge variant="secondary" className="w-fit gap-1.5 rounded-full px-3.5 py-1 text-xs">
              <ShieldCheck className="size-3.5 text-primary" />
              Платіжна пісочниця для розробників · Без реального банку
            </Badge>
            <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">
              Тестуйте еквайринг, 3DS, Hold і вебхуки за 2 хвилини
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              PayMock імітує сучасний платіжний шлюз (Monobank / Stripe flow): інвойси з ідемпотентністю,
              3DSecure OTP, двостадійні Hold-платежі, часткові повернення та HMAC-підписані вебхуки.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button type="button" onClick={() => onNavigate('/app')} className="h-11 gap-2 rounded-xl px-6 text-sm font-medium">
                Відкрити пісочницю <ArrowRight className="size-4" />
              </Button>
              <Button type="button" variant="outline" onClick={() => onNavigate('/docs')} className="h-11 gap-2 rounded-xl px-6 text-sm font-medium">
                <BookOpen className="size-4" /> API Документація
              </Button>
            </div>
          </div>

          <Card className="overflow-hidden rounded-2xl border-border/80 bg-card shadow-sm lg:col-span-5">
            <div className="border-b border-border/60 bg-primary/5 px-5 py-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">Hosted Checkout · Live Preview</span>
                <Badge className="rounded-full bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/15 dark:text-emerald-400">
                  3DS Ready
                </Badge>
              </div>
            </div>
            <CardContent className="flex flex-col gap-4 p-5">
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Coffee Shop · ЄДРПОУ 40123456</div>
                  <div className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums">1 490,00 ₴</div>
                </div>
                <Badge variant="outline" className="rounded-lg font-mono text-[11px]">hold</Badge>
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/40 p-3.5 font-mono text-xs">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>VISA · TEST CARD</span>
                  <span>12/29</span>
                </div>
                <div className="mt-2 text-sm font-medium tracking-widest text-foreground">
                  4242 42•• •••• 4242
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="size-3.5" /> X-Paymock-Signature: sha256=…
                </span>
                <KeyRound className="size-3.5 opacity-70" />
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="rounded-2xl border-border/70 shadow-none">
              <CardContent className="flex flex-col gap-2.5 p-5">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <h2 className="text-base font-semibold">{title}</h2>
                <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} PayMock · services.api.ihorcore.com/v1/paymock</span>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => onNavigate('/docs')} className="hover:text-foreground">Документація</button>
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-foreground">Конфіденційність</button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-foreground">Умови</button>
            <button type="button" onClick={() => onNavigate('/cookies')} className="hover:text-foreground">Cookies</button>
            <a href="/llms.txt" className="hover:text-foreground">llms.txt</a>
            <button type="button" onClick={() => onNavigate('/app')} className="hover:text-foreground">Кабінет</button>
          </div>
        </footer>
      </main>
    </div>
  );
}
