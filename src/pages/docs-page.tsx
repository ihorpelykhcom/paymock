import { marked } from 'marked';
import { useMemo, type CSSProperties } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Info,
  KeyRound,
  Lock,
  Menu,
  Moon,
  Rocket,
  Sun,
  Terminal,
  Webhook,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DOCS_ARTICLES, type DocArticle } from '@/features/docs/articles';
import { DocContentViewer } from '@/features/docs/doc-content-viewer';

const ICONS: Record<string, typeof BookOpen> = {
  overview: Rocket,
  auth: KeyRound,
  mcp: Bot,
  'ep-finalize': Lock,
  webhooks: Webhook,
  errors: AlertTriangle,
};

function MobileDocsMenu() {
  const { setOpenMobile } = useSidebar();
  return (
    <Button type="button" variant="ghost" size="icon" onClick={() => setOpenMobile(true)} className="size-8 md:hidden">
      <Menu className="size-4" />
    </Button>
  );
}

function DocsSidebar({
  categories,
  activeSlug,
  onSelectSlug,
  onNavigate,
  dark,
  onToggleTheme,
}: {
  categories: Record<string, DocArticle[]>;
  activeSlug: string;
  onSelectSlug: (slug: string) => void;
  onNavigate: (path: string) => void;
  dark: boolean;
  onToggleTheme: () => void;
}) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === 'collapsed' && !isMobile;

  return (
    <Sidebar side="left" variant="floating" collapsible="icon" className="p-3 **:data-[slot=sidebar-inner]:rounded-2xl">
      <SidebarHeader className="p-2.5">
        <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
          <button
            type="button"
            onClick={() => onSelectSlug('overview')}
            className="flex min-w-0 items-center gap-2 text-left group-data-[collapsible=icon]:hidden"
          >
            <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CreditCard className="size-3.5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold leading-tight">PayMock Docs</div>
              <div className="truncate text-[11px] leading-tight text-muted-foreground">Повний довідник API</div>
            </div>
          </button>
          {isMobile ? (
            <Button type="button" variant="ghost" size="icon" onClick={() => setOpenMobile(false)} className="size-7">
              <X className="size-4" />
            </Button>
          ) : (
            <SidebarTrigger className="size-7" />
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 group-data-[collapsible=icon]:px-0">
        {Object.entries(categories).map(([category, items]) => (
          <SidebarGroup key={category} className="px-0 py-1.5">
            {!collapsed && (
              <SidebarGroupLabel className="px-2.5 text-[11px] font-medium text-muted-foreground/80">
                {category}
              </SidebarGroupLabel>
            )}
            <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
              {items.map((it) => {
                const Icon = ICONS[it.slug] || Terminal;
                const active = it.slug === activeSlug;
                return (
                  <SidebarMenuItem key={it.slug}>
                    <SidebarMenuButton
                      tooltip={it.title}
                      isActive={active}
                      onClick={() => {
                        onSelectSlug(it.slug);
                        if (isMobile) setOpenMobile(false);
                      }}
                      className="h-9.5 gap-2.5 rounded-xl px-2.5 text-[13px] font-medium group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                    >
                      <Icon className="size-4 shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="min-w-0 flex-1 truncate">{it.title}</span>
                          {it.badge && (
                            <Badge
                              variant={active ? 'secondary' : 'outline'}
                              className="h-5 shrink-0 rounded-md px-1.5 font-mono text-[10px] font-semibold"
                            >
                              {it.badge}
                            </Badge>
                          )}
                        </>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="gap-1 p-2.5 group-data-[collapsible=icon]:px-0">
        <Separator className="mb-1 opacity-60" />
        <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="llms.txt (для ШІ)" className="h-9 gap-2.5 rounded-xl px-2.5 text-xs group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <a href="/llms.txt" target="_blank" rel="noopener noreferrer">
                <Bot className="size-4 shrink-0" />
                {!collapsed && <><span className="flex-1 truncate">llms.txt (для ШІ)</span><ExternalLink className="size-3 opacity-60" /></>}
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Тема" onClick={onToggleTheme} className="h-9 gap-2.5 rounded-xl px-2.5 text-xs group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              {dark ? <Sun className="size-4 shrink-0" /> : <Moon className="size-4 shrink-0" />}
              {!collapsed && <span>{dark ? 'Світла тема' : 'Темна тема'}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="На головну" onClick={() => onNavigate('/')} className="h-9 gap-2.5 rounded-xl px-2.5 text-xs group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <ArrowLeft className="size-4 shrink-0" />
              {!collapsed && <span>На головну</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {!collapsed && (
          <nav aria-label="Юридичні посилання" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-1 text-[10px] text-muted-foreground">
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-foreground">Конфіденційність</button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-foreground">Умови</button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => onNavigate('/cookies')} className="hover:text-foreground">Cookies</button>
          </nav>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}

export function DocsPage({
  pathname,
  dark,
  onToggleTheme,
  onNavigate,
}: {
  pathname: string;
  dark: boolean;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}) {
  const slug = pathname.replace(/^\/docs\/?/, '').split('/')[0] || 'overview';
  const index = Math.max(0, DOCS_ARTICLES.findIndex((a) => a.slug === slug));
  const active = DOCS_ARTICLES[index] || DOCS_ARTICLES[0];
  const prev = index > 0 ? DOCS_ARTICLES[index - 1] : null;
  const next = index < DOCS_ARTICLES.length - 1 ? DOCS_ARTICLES[index + 1] : null;

  const categories = useMemo(
    () =>
      DOCS_ARTICLES.reduce<Record<string, DocArticle[]>>((acc, art) => {
        (acc[art.category] ||= []).push(art);
        return acc;
      }, {}),
    [],
  );

  const renderedHtml = useMemo(() => {
    const md = active.content
      .replaceAll('{{BASE_URL}}', 'https://services.api.ihorcore.com')
      .replaceAll('{{ORIGIN}}', window.location.origin);
    return marked.parse(md, { async: false }) as string;
  }, [active]);

  const selectSlug = (s: string) => onNavigate(`/docs/${s}`);

  return (
    <TooltipProvider>
      <SidebarProvider
        className="h-dvh overflow-hidden bg-muted/50"
        style={{ '--sidebar-width': '17rem', '--sidebar-width-icon': '4.25rem' } as CSSProperties}
      >
        <DocsSidebar
          categories={categories}
          activeSlug={active.slug}
          onSelectSlug={selectSlug}
          onNavigate={onNavigate}
          dark={dark}
          onToggleTheme={onToggleTheme}
        />
        <SidebarInset className="m-3 h-[calc(100dvh-1.5rem)] w-auto min-w-0 overflow-hidden rounded-2xl bg-background md:ml-0">
          <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto scroll-smooth">
            <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border/50 bg-background/85 px-4 py-3 backdrop-blur-xl sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <MobileDocsMenu />
                <Breadcrumb>
                  <BreadcrumbList className="text-xs">
                    <BreadcrumbItem className="hidden sm:inline-flex">
                      <BreadcrumbLink href="/docs/overview" onClick={(e) => { e.preventDefault(); selectSlug('overview'); }}>
                        Документація
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator className="hidden sm:inline-flex" />
                    <BreadcrumbItem className="hidden md:inline-flex">
                      <span className="text-muted-foreground">{active.category}</span>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator className="hidden md:inline-flex" />
                    <BreadcrumbItem>
                      <BreadcrumbPage className="font-semibold">{active.title}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
              </div>
              <Button type="button" size="sm" onClick={() => onNavigate('/app')} className="h-9 gap-1.5 rounded-xl px-3.5 text-xs font-medium">
                Кабінет <ArrowRight className="size-3.5" />
              </Button>
            </header>

            <main key={active.slug} className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-8 sm:px-8">
              <Card className="rounded-2xl border-border/70 bg-muted/30 shadow-none">
                <CardContent className="flex flex-col gap-3 p-4 text-xs sm:flex-row sm:items-center">
                  <Info className="size-4 shrink-0 text-muted-foreground" />
                  <p className="flex-1 leading-relaxed text-muted-foreground">
                    Уся документація та <code className="rounded bg-muted px-1 py-0.5 text-foreground">/llms.txt</code> відкриті без авторизації.
                    Для тестових платежів створіть проєкт і отримайте <code className="rounded bg-muted px-1 py-0.5 text-foreground">pmk_live_…</code> у кабінеті.
                  </p>
                  <Button type="button" variant="outline" size="sm" onClick={() => onNavigate('/app')} className="h-8 shrink-0 gap-1.5 rounded-xl text-xs">
                    <KeyRound className="size-3.5" /> Отримати токен
                  </Button>
                </CardContent>
              </Card>

              <DocContentViewer htmlContent={renderedHtml} />

              {(prev || next) && (
                <>
                  <Separator />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {prev ? (
                      <Card onClick={() => selectSlug(prev.slug)} className="cursor-pointer rounded-2xl border-border/70 shadow-none transition-colors hover:border-foreground/30">
                        <CardContent className="flex flex-col gap-1 p-4">
                          <span className="flex items-center gap-1 text-xs text-muted-foreground"><ChevronLeft className="size-3.5" /> Попередня</span>
                          <span className="truncate text-sm font-semibold">{prev.title}</span>
                        </CardContent>
                      </Card>
                    ) : <div />}
                    {next && (
                      <Card onClick={() => selectSlug(next.slug)} className="cursor-pointer rounded-2xl border-border/70 shadow-none transition-colors hover:border-foreground/30 sm:col-start-2">
                        <CardContent className="flex flex-col items-end gap-1 p-4 text-right">
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">Наступна <ChevronRight className="size-3.5" /></span>
                          <span className="truncate text-sm font-semibold">{next.title}</span>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </>
              )}
            </main>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
