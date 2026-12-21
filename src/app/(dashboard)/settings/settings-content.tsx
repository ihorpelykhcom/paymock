'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { useDashboard } from '@/features/dashboard/components/dashboard-context';
import { DashboardShell } from '@/features/dashboard/components/dashboard-shell';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Badge } from '@/shared/components/ui/badge';
import { ConfirmActionDialog } from '@/shared/components/ui/confirm-dialog';
import { PageHeader } from '@/features/dashboard/components/page-header';
import { CopyButton } from '@/shared/components/ui/copy-button';
import { SecretField } from '@/shared/components/ui/secret-field';
import { Key, RefreshCw, AlertTriangle, ShieldCheck, Trash2, Pencil, X, Globe, Send } from 'lucide-react';
import { DashboardRuntime } from '@/features/dashboard/components/dashboard-runtime';

function SettingsContent() {
  const {
    selectedProject,
    selectedProjectId,
    handleUpdateProjectName,
    handleUpdateProjectSettings,
    handleResetToken,
    handleDeleteProject,
    issuedCredentials,
  } = useDashboard();

  const [isResetDialogOpen, setIsResetDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isResetting, setIsResetting] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [isEditingName, setIsEditingName] = React.useState(false);
  const [nameInput, setNameInput] = React.useState('');
  const [isSavingName, setIsSavingName] = React.useState(false);

  const [logoUrlInput, setLogoUrlInput] = React.useState('');
  const [webhookUrlInput, setWebhookUrlInput] = React.useState('');
  const [successUrlInput, setSuccessUrlInput] = React.useState('');
  const [failUrlInput, setFailUrlInput] = React.useState('');
  const [isSavingSettings, setIsSavingSettings] = React.useState(false);
  const [isTestingWebhook, setIsTestingWebhook] = React.useState(false);
  const [webhookTestResult, setWebhookTestResult] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (selectedProject) {
      setNameInput(selectedProject.name);
      setLogoUrlInput(selectedProject.logo_url || '');
      setWebhookUrlInput(selectedProject.default_webhook_url || '');
      setSuccessUrlInput(selectedProject.default_success_url || '');
      setFailUrlInput(selectedProject.default_fail_url || '');
      setIsEditingName(false);
      setErrorMessage(null);
      setWebhookTestResult(null);
    }
  }, [
    selectedProject?.id,
    selectedProject?.name,
    selectedProject?.logo_url,
    selectedProject?.default_webhook_url,
    selectedProject?.default_success_url,
    selectedProject?.default_fail_url,
  ]);

  if (!selectedProject) {
    return (
      <div className="text-center p-8 text-sm text-muted-foreground">
        Проєкт не вибрано або його не знайдено.
      </div>
    );
  }

  const onSaveName = async () => {
    if (!nameInput.trim() || nameInput.trim() === selectedProject.name) {
      setIsEditingName(false);
      return;
    }
    setIsSavingName(true);
    setErrorMessage(null);
    try {
      const ok = await handleUpdateProjectName(selectedProject.id, nameInput.trim());
      if (ok) {
        setIsEditingName(false);
        setResetSuccessMessage('Назву проєкту успішно змінено!');
        setTimeout(() => setResetSuccessMessage(null), 4000);
      } else {
        setErrorMessage('Не вдалося зберегти назву проєкту. Спробуйте ще раз.');
      }
    } catch {
      setErrorMessage('Сталася помилка при збереженні назви проєкту.');
    } finally {
      setIsSavingName(false);
    }
  };

  const onSaveDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setErrorMessage(null);
    try {
      const ok = await handleUpdateProjectSettings(selectedProject.id, {
        logo_url: logoUrlInput.trim() || null,
        default_webhook_url: webhookUrlInput.trim() || null,
        default_success_url: successUrlInput.trim() || null,
        default_fail_url: failUrlInput.trim() || null,
      });
      if (ok) {
        setResetSuccessMessage('Платіжні параметри проєкту збережено!');
        setTimeout(() => setResetSuccessMessage(null), 4000);
      } else {
        setErrorMessage('Не вдалося оновити параметри проєкту. Перевірте коректність URL.');
      }
    } catch {
      setErrorMessage('Сталася помилка при збереженні параметрів проєкту.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const onTestWebhook = async () => {
    const targetUrl = webhookUrlInput.trim() || selectedProject.default_webhook_url?.trim();
    if (!targetUrl) {
      setWebhookTestResult({
        ok: false,
        message: 'Вкажіть Default Webhook URL перед тестуванням.',
      });
      return;
    }
    setIsTestingWebhook(true);
    setWebhookTestResult(null);
    try {
      const res = await fetch('/api/admin/webhooks/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: selectedProject.id,
          url: targetUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setWebhookTestResult({
          ok: true,
          message: `OK (${data.statusCode ?? 200}) · ${data.durationMs ?? 0}ms · test.ping надіслано`,
        });
      } else {
        const statusPart = data?.statusCode ? `HTTP ${data.statusCode}` : `HTTP ${res.status}`;
        const errPart = data?.error ? ` — ${data.error}` : '';
        setWebhookTestResult({
          ok: false,
          message: `Помилка доставки (${statusPart})${errPart}`,
        });
      }
    } catch {
      setWebhookTestResult({
        ok: false,
        message: 'Не вдалося виконати запит на /api/admin/webhooks/test.',
      });
    } finally {
      setIsTestingWebhook(false);
    }
  };

  const onConfirmReset = async () => {
    setIsResetting(true);
    setErrorMessage(null);
    try {
      const newToken = await handleResetToken(selectedProjectId);
      if (newToken) {
        setIsResetDialogOpen(false);
        setResetSuccessMessage('Новий токен успішно згенеровано! Старий токен анульовано.');
        setTimeout(() => setResetSuccessMessage(null), 5000);
      } else {
        setErrorMessage('Не вдалося скинути токен проєкту.');
      }
    } catch {
      setErrorMessage('Сталася помилка при скиданні токена.');
    } finally {
      setIsResetting(false);
    }
  };

  const onConfirmDelete = async () => {
    setIsDeleting(true);
    setErrorMessage(null);
    try {
      const ok = await handleDeleteProject(selectedProject.id, selectedProject.name);
      if (!ok) {
        setErrorMessage('Не вдалося видалити проєкт. Спробуйте ще раз.');
      }
      setIsDeleteDialogOpen(false);
    } catch {
      setErrorMessage('Сталася помилка при видаленні проєкту.');
      setIsDeleteDialogOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="px-4 lg:px-6 py-4 md:py-6 space-y-6">
      <PageHeader
        title="Налаштування проєкту"
        description={`Керування назвою, токенами та платіжними параметрами для ${selectedProject.name}`}
      />

      {resetSuccessMessage && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center gap-2.5 text-xs text-emerald-400">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{resetSuccessMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 flex items-center gap-2.5 text-xs text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Загальна інформація</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Назва проєкту
                </label>
                {!isEditingName && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(selectedProject.name);
                      setIsEditingName(true);
                    }}
                    className="text-[11px] text-primary hover:underline flex items-center gap-1 cursor-pointer font-medium"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Змінити</span>
                  </button>
                )}
              </div>

              {isEditingName ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSaveName();
                      if (e.key === 'Escape') setIsEditingName(false);
                    }}
                    disabled={isSavingName}
                    className="h-9 text-xs bg-background font-medium focus-visible:ring-primary"
                    autoFocus
                  />
                  <Button
                    size="sm"
                    onClick={onSaveName}
                    disabled={isSavingName || !nameInput.trim()}
                    className="h-9 px-3 text-xs shrink-0 cursor-pointer"
                  >
                    {isSavingName ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      'Зберегти'
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setIsEditingName(false)}
                    disabled={isSavingName}
                    className="h-9 w-9 shrink-0 cursor-pointer"
                    title="Скасувати"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <div className="h-9 px-3 rounded-md border border-input bg-secondary/40 font-medium text-xs text-foreground flex items-center justify-between">
                  <span className="truncate">{selectedProject.name}</span>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Project ID (UUID)
                </label>
              </div>
              <div className="h-9 px-3 rounded-md border border-input bg-secondary/40 font-mono text-[11px] text-foreground flex items-center justify-between">
                <span className="truncate mr-2 select-all">{selectedProject.id}</span>
                <CopyButton
                  value={selectedProject.id}
                  size="icon"
                  className="h-6 w-6 shrink-0"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
            <div>
              <span className="font-medium text-foreground mr-1">Створено:</span>
              <span className="font-mono">{new Date(selectedProject.created_at).toLocaleString('uk-UA')}</span>
            </div>
            <div>
              <span className="font-medium text-foreground mr-1">Останнє оновлення:</span>
              <span className="font-mono">{new Date(selectedProject.updated_at).toLocaleString('uk-UA')}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Key className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm">Авторизаційний токен (X-Token)</CardTitle>
            </div>
            <Badge variant="outline" className="text-[10px]">
              Secret Key
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Секретний токен для передачі в заголовку <code className="font-mono text-foreground font-semibold">X-Token</code> при кожному API запиті.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-input bg-secondary/50 p-3.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block mb-1">
              Base API URL
            </span>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
              <div className="font-mono text-xs text-foreground select-all truncate font-medium">
                {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8788'}
              </div>
              <CopyButton
                value={typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8788'}
                label="Копіювати URL"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs shrink-0 self-start sm:self-auto cursor-pointer"
              />
            </div>
          </div>

          {issuedCredentials && issuedCredentials.projectId === selectedProject.id && issuedCredentials.token ? (
            <div className="space-y-2">
              <SecretField
                label="Токен мерчанта (показано один раз)"
                value={issuedCredentials.token}
                visibleChars={10}
                copyLabel="Копіювати токен"
              />
              {issuedCredentials.webhookSecret ? (
                <SecretField
                  label="Webhook secret (показано один раз)"
                  value={issuedCredentials.webhookSecret}
                  visibleChars={12}
                  copyLabel="Копіювати secret"
                />
              ) : null}
              <p className="text-[11px] text-amber-400/90">
                Збережіть значення зараз — сервер зберігає лише хеш, повторно переглянути токен неможливо.
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-input bg-secondary/50 p-3.5 text-xs text-muted-foreground">
              Токен зберігається у вигляді SHA-256 хешу — показати його повторно неможливо. Щоб отримати
              новий, скористайтеся кнопкою «Скинути токен»: попередній перестане працювати одразу.
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="text-xs text-muted-foreground flex-1">
              Якщо токен було скомпрометовано або ви хочете оновити інтеграцію, згенеруйте новий ключ.
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsResetDialogOpen(true)}
              className="h-8 gap-1.5 text-xs border-amber-500/40 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Скинути токен
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" />
            <CardTitle className="text-sm">Платіжні URL та логотип</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Значення за замовчуванням для чекауту та сповіщень, якщо вони не передані в запиті створення рахунку.
          </CardDescription>
        </CardHeader>
        <form onSubmit={onSaveDefaults}>
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="settings-logo-url" className="text-[11px] font-medium text-muted-foreground">
                  Logo URL
                </label>
                <Input
                  id="settings-logo-url"
                  type="url"
                  placeholder="https://example.com/logo.png"
                  value={logoUrlInput}
                  onChange={(e) => setLogoUrlInput(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="settings-webhook-url" className="text-[11px] font-medium text-muted-foreground">
                  Default Webhook URL
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    id="settings-webhook-url"
                    type="url"
                    placeholder="https://example.com/api/paymock-webhook"
                    value={webhookUrlInput}
                    onChange={(e) => {
                      setWebhookUrlInput(e.target.value);
                      setWebhookTestResult(null);
                    }}
                    className="h-9 text-xs font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onTestWebhook}
                    disabled={isTestingWebhook || (!webhookUrlInput.trim() && !selectedProject.default_webhook_url)}
                    className="h-9 px-3 gap-1.5 text-xs shrink-0 cursor-pointer"
                  >
                    {isTestingWebhook ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Test Webhook
                  </Button>
                </div>
                {webhookTestResult && (
                  <p
                    className={`text-[11px] font-mono ${
                      webhookTestResult.ok ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {webhookTestResult.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label htmlFor="settings-success-url" className="text-[11px] font-medium text-muted-foreground">
                  Default Success URL
                </label>
                <Input
                  id="settings-success-url"
                  type="url"
                  placeholder="https://example.com/payment/success"
                  value={successUrlInput}
                  onChange={(e) => setSuccessUrlInput(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="settings-fail-url" className="text-[11px] font-medium text-muted-foreground">
                  Default Fail URL
                </label>
                <Input
                  id="settings-fail-url"
                  type="url"
                  placeholder="https://example.com/payment/fail"
                  value={failUrlInput}
                  onChange={(e) => setFailUrlInput(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="pt-2 flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isSavingSettings}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              {isSavingSettings && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              Зберегти параметри
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card className="border-destructive/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Небезпечна зона
          </CardTitle>
          <CardDescription className="text-xs">
            Видалення проєкту призведе до незворотного видалення всіх рахунків та історії вебхуків.
          </CardDescription>
        </CardHeader>
        <CardFooter className="pt-2 flex justify-end">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setIsDeleteDialogOpen(true)}
            className="h-8 gap-1.5 text-xs cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Видалити проєкт
          </Button>
        </CardFooter>
      </Card>

      <ConfirmActionDialog
        open={isResetDialogOpen}
        onOpenChange={setIsResetDialogOpen}
        title="Підтвердження скидання токена"
        variant="warning"
        confirmButtonText="Скинути токен"
        confirmTextRequired={selectedProject.name}
        isLoading={isResetting}
        onConfirm={onConfirmReset}
        description={
          <>
            <p>
              Ви збираєтеся згенерувати новий секретний токен для проєкту <strong>{selectedProject.name}</strong>.
            </p>
            <p className="text-destructive font-medium">
              Попередній токен буде анульовано негайно! Усі підключені сервери або інтеграції мерчанта перестануть працювати з помилкою 403 Forbidden, доки токен не буде оновлено.
            </p>
          </>
        }
      />

      <ConfirmActionDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Видалення проєкту"
        variant="destructive"
        confirmButtonText="Видалити назавжди"
        confirmTextRequired={selectedProject.name}
        isLoading={isDeleting}
        onConfirm={onConfirmDelete}
        description={
          <>
            <p>
              Ця дія незворотна. Проєкт <strong>{selectedProject.name}</strong>, а також усі пов&apos;язані рахунки (invoices) та журнали вебхуків буде видалено без можливості відновлення.
            </p>
          </>
        }
      />
    </div>
  );
}

export function PageContent() {
  return (
    <DashboardRuntime>

      <Suspense fallback={<div className="p-8 text-xs text-muted-foreground">Завантаження налаштувань...</div>}>
          <DashboardShell pageTitle="Налаштування">
            <SettingsContent />
          </DashboardShell>
      </Suspense>

    </DashboardRuntime>
  );
}
