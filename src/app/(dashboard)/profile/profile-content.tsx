'use client';

import * as React from 'react';
import { Suspense } from 'react';
import Link from 'next/link';
import { useDashboard } from '@/features/dashboard/components/dashboard-context';
import { DashboardShell } from '@/features/dashboard/components/dashboard-shell';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/components/ui/card';
import { PageHeader } from '@/features/dashboard/components/page-header';
import { CopyButton } from '@/shared/components/ui/copy-button';
import { SecretField } from '@/shared/components/ui/secret-field';
import { Button } from '@/shared/components/ui/button';
import {
  KeyRound,
  Key,
  User,
  Trash2,
} from 'lucide-react';
import { DashboardRuntime } from '@/features/dashboard/components/dashboard-runtime';

interface ActiveTokenSummary {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

function ProfileContent() {
  const { user, isDemo } = useDashboard();

  const [accountToken, setAccountToken] = React.useState<string | null>(null);
  const [activeTokens, setActiveTokens] = React.useState<ActiveTokenSummary[]>([]);
  const [isLoadingTokens, setIsLoadingTokens] = React.useState(false);
  const [isIssuing, setIsIssuing] = React.useState(false);
  const [revokingName, setRevokingName] = React.useState<string | null>(null);
  const [tokenError, setTokenError] = React.useState<string | null>(null);

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8788';

  const loadTokens = React.useCallback(async () => {
    if (isDemo) return;
    setIsLoadingTokens(true);
    try {
      const res = await fetch('/api/account/tokens');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.tokens)) {
        setActiveTokens(data.tokens);
      }
    } catch {
      // keep silent on initial list failure
    } finally {
      setIsLoadingTokens(false);
    }
  }, [isDemo]);

  React.useEffect(() => {
    void loadTokens();
  }, [loadTokens]);

  const issueToken = React.useCallback(async () => {
    setIsIssuing(true);
    setTokenError(null);
    try {
      const res = await fetch('/api/account/tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'default' }),
      });
      if (!res.ok) {
        throw new Error('Не вдалося випустити токен');
      }
      const data = await res.json();
      setAccountToken(data.token);
      await loadTokens();
    } catch (err) {
      setTokenError(err instanceof Error ? err.message : 'Помилка запиту');
    } finally {
      setIsIssuing(false);
    }
  }, [loadTokens]);

  const revokeToken = React.useCallback(
    async (name: string) => {
      setRevokingName(name);
      setTokenError(null);
      try {
        const res = await fetch(`/api/account/tokens?name=${encodeURIComponent(name)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          throw new Error('Не вдалося відкликати токен');
        }
        if (name === 'default') {
          setAccountToken(null);
        }
        await loadTokens();
      } catch (err) {
        setTokenError(err instanceof Error ? err.message : 'Помилка відкликання токена');
      } finally {
        setRevokingName(null);
      }
    },
    [loadTokens]
  );

  const cursorMcpConfig = JSON.stringify(
    {
      mcpServers: {
        paymock: {
          url: `${currentOrigin}/api/mcp`,
          headers: {
            'X-Token': accountToken || 'pmk_usr_ваш_токен_з_профілю',
          },
        },
      },
    },
    null,
    2
  );

  return (
    <div className="px-4 lg:px-6 py-4 md:py-6 space-y-6">
      <PageHeader
        title="Профіль користувача та API Ключі"
        description="Керуйте даними облікового запису та глобальним персональним токеном для підключення AI-асистентів."
      />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm">Особисті дані</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-[11px] font-medium text-muted-foreground block mb-1.5">
                Ім&apos;я користувача
              </label>
              <div className="h-10 px-3 rounded-md border border-input bg-secondary/40 font-medium text-foreground flex items-center">
                <span className="truncate">{user?.fullName || 'Мерчант'}</span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-muted-foreground block mb-1.5">
                Основний Email
              </label>
              <div className="h-10 px-3 rounded-md border border-input bg-secondary/40 font-mono text-[11px] text-foreground flex items-center">
                <span className="truncate">{user?.primaryEmailAddress?.emailAddress || 'Не вказано'}</span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-muted-foreground block mb-1.5">
                User ID (Clerk)
              </label>
              <div className="h-10 px-3 rounded-md border border-input bg-secondary/40 font-mono text-[11px] text-foreground flex items-center justify-between">
                <span className="truncate mr-2 select-all">{user?.id || '—'}</span>
                {user?.id && (
                  <CopyButton
                    value={user.id}
                    size="icon"
                    className="h-6 w-6 shrink-0"
                  />
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm">Глобальний токен акаунта (Personal Access Token / MCP)</CardTitle>
          </div>
          <CardDescription className="text-xs leading-relaxed">
            Глобальний секретний ключ вашого акаунта. Дозволяє AI-асистентам у{' '}
            <strong className="text-foreground">Cursor IDE</strong>, <strong className="text-foreground">Claude Desktop</strong>,{' '}
            <strong className="text-foreground">Windsurf</strong> чи <strong className="text-foreground">Zed</strong> керувати всіма вашими проєктами, реєструвати нові магазини, симулювати платежі та перевіряти вебхуки.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {accountToken && (
            <>
              <SecretField
                label="Персональний токен розробника (показано один раз)"
                value={accountToken}
                visibleChars={14}
                icon={<Key className="h-3 w-3 text-muted-foreground" />}
                copyLabel="Копіювати токен"
                actions={
                  <CopyButton
                    value={cursorMcpConfig}
                    label="Скопіювати MCP конфіг"
                    copiedLabel="Скопійовано .cursor/mcp.json"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                  />
                }
              />
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                Збережіть цей токен зараз — сервер зберігає лише хеш, повторно переглянути його неможливо.
              </p>
            </>
          )}

          {activeTokens.length > 0 && (
            <div className="rounded-md border border-border/60 bg-muted/15 divide-y divide-border/60">
              {activeTokens.map((tok) => (
                <div key={tok.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-mono font-medium text-foreground truncate">{tok.name}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">
                      Створено: {new Date(tok.createdAt).toLocaleString('uk-UA')}
                      {tok.lastUsedAt ? ` · Останнє використання: ${new Date(tok.lastUsedAt).toLocaleString('uk-UA')}` : ''}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={revokingName === tok.name}
                    onClick={() => revokeToken(tok.name)}
                    className="h-7 gap-1 text-xs border-destructive/40 text-destructive hover:bg-destructive/10 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    {revokingName === tok.name ? 'Відкликаємо…' : 'Відкликати'}
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-md border border-border/60 bg-muted/20 p-4 text-xs space-y-3">
            <p className="text-muted-foreground leading-relaxed">
              {isLoadingTokens
                ? 'Завантажуємо список активних токенів…'
                : activeTokens.length > 0
                  ? 'Випуск нового токена з назвою "default" замінить існуючий токен із тією самою назвою.'
                  : 'Активного токена ще не створено. Випустіть токен, щоб підключити AI-асистента до '}
              {!isLoadingTokens && activeTokens.length === 0 && (
                <>
                  <code className="font-mono text-foreground font-semibold">/api/mcp</code>.
                </>
              )}
            </p>
            {tokenError && <p className="text-destructive">{tokenError}</p>}
            {!isDemo && (
              <Button
                onClick={issueToken}
                disabled={isIssuing}
                size="sm"
                className="h-8 gap-1.5 text-xs cursor-pointer"
              >
                <Key className="h-3 w-3" />
                {isIssuing ? 'Випускаємо…' : 'Випустити новий токен'}
              </Button>
            )}
          </div>

          <div className="rounded-md border border-border/60 bg-muted/20 p-3 text-[11px] text-muted-foreground flex items-center justify-between flex-wrap gap-2">
            <span>
              Вставте цей токен у заголовок <code className="font-mono text-foreground font-semibold">X-Token</code> при підключенні до <code className="font-mono text-foreground font-semibold">/api/mcp</code>.
            </span>
            <Link
              href="/docs/mcp"
              className="text-primary hover:underline font-medium text-[11px] flex items-center gap-1"
            >
              Документація по налаштуванню MCP →
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function PageContent() {
  return (
    <DashboardRuntime>

      <Suspense fallback={<div className="p-8 text-center text-xs text-muted-foreground">Завантаження профілю...</div>}>
          <DashboardShell pageTitle="Профіль та API токени">
            <ProfileContent />
          </DashboardShell>
      </Suspense>

    </DashboardRuntime>
  );
}
