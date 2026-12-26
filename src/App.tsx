import { ClerkProvider, SignInButton, SignUpButton, useAuth, useUser } from '@clerk/react';
import { ukUA } from '@clerk/localizations';
import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Moon, ShieldCheck, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getClerkAppearance } from '@/lib/clerk-appearance';
import { setPaymockTokenProvider } from '@/lib/paymock-api';
import { CheckoutPage } from '@/pages/checkout-page';
import { DashboardShell } from '@/pages/dashboard-shell';
import { DocsPage } from '@/pages/docs-page';
import { LandingPage } from '@/pages/landing-page';
import { LegalPage } from '@/features/legal/legal-page';

const CLERK_PUBLISHABLE_KEY =
  (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined) || '';

function useThemeState() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('paymock-theme');
    const isDark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    return isDark;
  });

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    document.documentElement.style.colorScheme = next ? 'dark' : 'light';
    localStorage.setItem('paymock-theme', next ? 'dark' : 'light');
  };

  return { dark, toggleTheme };
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const { dark, toggleTheme } = useThemeState();

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
      window.scrollTo({ top: 0 });
    }
  }, []);

  const payMatch = pathname.match(/^\/pay\/([a-zA-Z0-9_-]+)$/);
  if (payMatch) return <CheckoutPage invoiceId={payMatch[1]} />;

  if (pathname === '/privacy' || pathname === '/terms' || pathname === '/cookies') {
    const legalType = pathname.slice(1) as 'privacy' | 'terms' | 'cookies';
    return (
      <LegalPage
        type={legalType}
        dark={dark}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
      />
    );
  }

  if (pathname === '/docs' || pathname.startsWith('/docs/')) {
    return <DocsPage pathname={pathname} dark={dark} onToggleTheme={toggleTheme} onNavigate={navigate} />;
  }

  if (pathname === '/app' || pathname.startsWith('/app/')) {
    if (!CLERK_PUBLISHABLE_KEY) {
      return (
        <div className="flex min-h-dvh items-center justify-center p-4 text-sm text-muted-foreground">
          Вкажіть VITE_CLERK_PUBLISHABLE_KEY у .env
        </div>
      );
    }
    return (
      <ClerkProvider
        publishableKey={CLERK_PUBLISHABLE_KEY}
        localization={ukUA}
        appearance={getClerkAppearance(dark ? 'dark' : 'light')}
      >
        <ClerkGate pathname={pathname} dark={dark} toggleTheme={toggleTheme} onNavigate={navigate} />
      </ClerkProvider>
    );
  }

  return <LandingPage dark={dark} onToggleTheme={toggleTheme} onNavigate={navigate} />;
}

function ClerkGate({
  pathname,
  dark,
  toggleTheme,
  onNavigate,
}: {
  pathname: string;
  dark: boolean;
  toggleTheme: () => void;
  onNavigate: (path: string) => void;
}) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();

  useEffect(() => {
    setPaymockTokenProvider(() => getToken());
    return () => setPaymockTokenProvider(null);
  }, [getToken]);

  if (!isLoaded || !isSignedIn) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center bg-muted/40 p-4">
        <Button type="button" variant="outline" size="icon" onClick={toggleTheme} className="fixed right-4 top-4 size-9 rounded-xl bg-background">
          {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
        <Card className="w-full max-w-md rounded-2xl border-border/80 shadow-sm">
          <CardContent className="flex flex-col items-center gap-5 p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <CreditCard className="size-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold">Увійдіть у PayMock</h1>
              <p className="text-xs text-muted-foreground">
                Персональна платіжна пісочниця з ізольованими проєктами, інвойсами та вебхуками.
              </p>
            </div>
            {!isLoaded ? (
              <p className="text-xs text-muted-foreground">Перевірка сесії…</p>
            ) : (
              <div className="flex w-full flex-col gap-2">
                <SignInButton mode="modal">
                  <Button type="button" className="h-10 w-full rounded-xl text-xs font-medium">Увійти</Button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <Button type="button" variant="outline" className="h-10 w-full rounded-xl text-xs">Створити акаунт</Button>
                </SignUpButton>
              </div>
            )}
            <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" /> Захищено Clerk + SHA-256 токенами
            </span>
            <nav aria-label="Юридичні посилання" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-foreground">Конфіденційність</button>
              <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-foreground">Умови</button>
              <button type="button" onClick={() => onNavigate('/cookies')} className="hover:text-foreground">Cookies</button>
            </nav>
          </CardContent>
        </Card>
      </div>
    );
  }

  const userName =
    user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || undefined;

  return (
    <DashboardShell
      pathname={pathname}
      dark={dark}
      toggleTheme={toggleTheme}
      userName={userName}
      onNavigate={onNavigate}
    />
  );
}
