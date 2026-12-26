import { AlertTriangle, ArrowLeft, CreditCard, Mail, Moon, ShieldCheck, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LEGAL_DOCUMENTS, LEGAL_DOC_LIST, type LegalDocType } from './legal-data';

interface LegalPageProps {
  type: LegalDocType;
  dark: boolean;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

export function LegalPage({ type, dark, onToggleTheme, onNavigate }: LegalPageProps) {
  const doc = LEGAL_DOCUMENTS[type];

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2 text-left"
            >
              <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <CreditCard className="size-4" />
              </div>
              <span className="text-sm font-semibold tracking-tight">PayMock</span>
            </button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onNavigate('/')}
              className="hidden h-8 gap-1.5 rounded-xl text-xs sm:inline-flex"
            >
              <ArrowLeft className="size-3.5" /> На головну
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onToggleTheme}
              aria-label="Перемкнути тему"
              className="size-9 rounded-xl"
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onNavigate('/app')}
              className="h-9 rounded-xl px-3.5 text-xs font-medium"
            >
              Кабінет
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        <nav aria-label="Юридичні документи PayMock" className="flex flex-wrap items-center gap-1.5">
          {LEGAL_DOC_LIST.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => onNavigate(item.path)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                item.type === type
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <Card className="rounded-2xl border-border/70 shadow-none">
          <CardContent className="flex flex-col gap-8 p-5 sm:p-8">
            <header className="flex flex-col gap-3 border-b border-border/60 pb-6">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border/70 bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="size-3.5 text-primary" />
                <span>Оновлено: {doc.updatedAt}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">{doc.title}</h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {doc.summary}
              </p>
              {doc.warning && (
                <div className="mt-1 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200 sm:text-sm">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  <span>{doc.warning}</span>
                </div>
              )}
            </header>

            <div className="flex flex-col gap-8">
              {doc.sections.map((section) => (
                <section key={section.id} id={section.id} className="flex flex-col gap-3">
                  <h2 className="text-lg font-semibold tracking-[-0.015em]">{section.title}</h2>
                  {section.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                      {p}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                      {section.bullets.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5 text-xs text-muted-foreground sm:text-sm">
              <span>© {new Date().getFullYear()} Ігор Пелих · paymock.ihorpelykh.com</span>
              <a
                href="mailto:hello@ihorpelykh.com"
                className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline"
              >
                <Mail className="size-3.5" />
                <span>hello@ihorpelykh.com</span>
              </a>
            </footer>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
