import { UserButton } from '@clerk/react';
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import {
  Check,
  ChevronsUpDown,
  CreditCard,
  Menu,
  Moon,
  Plus,
  Receipt,
  Settings,
  Sun,
  Webhook,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { paymockRequest, type Project } from '@/lib/paymock-api';
import { InvoicesView } from './invoices-view';
import { SettingsView } from './settings-view';
import { WebhooksView } from './webhooks-view';
import { AddProjectDialog, CreateInvoiceDialog } from './wizards';

type TabId = 'invoices' | 'webhooks' | 'settings';

const NAV: Array<{ id: TabId; label: string; icon: typeof Receipt }> = [
  { id: 'invoices', label: 'Платежі', icon: Receipt },
  { id: 'webhooks', label: 'Вебхуки', icon: Webhook },
  { id: 'settings', label: 'Налаштування', icon: Settings },
];

function MobileTrigger() {
  const { setOpenMobile } = useSidebar();
  return (
    <Button type="button" variant="ghost" size="icon" onClick={() => setOpenMobile(true)} className="size-8 md:hidden">
      <Menu className="size-4" />
    </Button>
  );
}

function PaymockSidebar({
  tab,
  onSelectTab,
  projects,
  activeProject,
  onSelectProject,
  onOpenAddProject,
  userName,
  dark,
  onToggleTheme,
  onNavigate,
}: {
  tab: TabId;
  onSelectTab: (id: TabId) => void;
  projects: Project[];
  activeProject: Project | null;
  onSelectProject: (id: string) => void;
  onOpenAddProject: () => void;
  userName?: string;
  dark: boolean;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === 'collapsed' && !isMobile;

  return (
    <Sidebar side="left" variant="floating" collapsible="icon" className="p-3 **:data-[slot=sidebar-inner]:rounded-2xl">
      <SidebarHeader className="flex flex-col gap-2.5 p-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5 group-data-[collapsible=icon]:justify-center">
          <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CreditCard className="size-3.5" />
            </div>
            <span className="text-sm font-semibold">PayMock</span>
            <Badge variant="secondary" className="rounded px-1.5 py-0 font-mono text-[9px]">SANDBOX</Badge>
          </div>
          {isMobile ? (
            <Button type="button" variant="ghost" size="icon" onClick={() => setOpenMobile(false)} className="size-7">
              <X className="size-4" />
            </Button>
          ) : (
            <SidebarTrigger className="size-7" />
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/80 px-2.5 py-2 text-left transition-colors hover:bg-accent/60 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            >
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                  {activeProject ? activeProject.name.slice(0, 1).toUpperCase() : 'P'}
                </div>
                {!collapsed && (
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{activeProject?.name || 'Обрати проєкт'}</div>
                    <div className="truncate font-mono text-[10px] text-muted-foreground">{activeProject?.tokenPrefix || 'Немає проєктів'}</div>
                  </div>
                )}
              </div>
              {!collapsed && <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" className="w-60 rounded-xl p-1.5">
            <DropdownMenuLabel className="px-2 py-1 text-[11px] text-muted-foreground">Ваші мерчанти</DropdownMenuLabel>
            {projects.map((p) => (
              <DropdownMenuItem key={p.id} onSelect={() => onSelectProject(p.id)} className="flex items-center justify-between rounded-lg text-xs">
                <span className="truncate font-medium">{p.name}</span>
                {activeProject?.id === p.id && <Check className="size-3.5 text-primary" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onOpenAddProject} className="gap-2 rounded-lg text-xs font-medium text-primary">
              <Plus className="size-3.5" /> Додати проєкт
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarHeader>

      <SidebarContent className="px-2 group-data-[collapsible=icon]:px-0">
        <SidebarGroup className="px-0">
          {!collapsed && <SidebarGroupLabel className="px-2.5 text-[11px]">Еквайринг</SidebarGroupLabel>}
          <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    tooltip={item.label}
                    isActive={tab === item.id}
                    onClick={() => {
                      onSelectTab(item.id);
                      if (isMobile) setOpenMobile(false);
                    }}
                    className="h-9.5 gap-2.5 rounded-xl px-2.5 text-[13px] font-medium group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                  >
                    <Icon className="size-4 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-2 p-2.5 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
        <SidebarMenuButton tooltip="Тема" onClick={onToggleTheme} className="h-9 gap-2.5 rounded-xl px-2.5 text-xs group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          {dark ? <Sun className="size-4 shrink-0" /> : <Moon className="size-4 shrink-0" />}
          {!collapsed && <span>{dark ? 'Світла тема' : 'Темна тема'}</span>}
        </SidebarMenuButton>
        <div className="flex items-center gap-2.5 rounded-xl bg-muted/50 px-2.5 py-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <UserButton />
          {!collapsed && <span className="truncate text-xs font-medium">{userName || 'Акаунт'}</span>}
        </div>
        {!collapsed && (
          <nav aria-label="Юридичні посилання" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-0.5 text-[10px] text-muted-foreground">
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

export function DashboardShell({
  pathname,
  dark,
  toggleTheme,
  userName,
  onNavigate,
}: {
  pathname: string;
  dark: boolean;
  toggleTheme: () => void;
  userName?: string;
  onNavigate: (path: string) => void;
}) {
  const seg = pathname.replace(/^\/app\/?/, '').split('/')[0];
  const tab: TabId = seg === 'webhooks' || seg === 'settings' ? seg : 'invoices';

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem('paymock-active-project') || '');
  const [loading, setLoading] = useState(true);
  const [addProjectOpen, setAddProjectOpen] = useState(false);
  const [createInvOpen, setCreateInvOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await paymockRequest<{ items: Project[] }>('/projects');
      setProjects(res.items);
      setSelectedId((prev) => (res.items.some((p) => p.id === prev) ? prev : (res.items[0]?.id || '')));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const activeProject = projects.find((p) => p.id === selectedId) || projects[0] || null;

  return (
    <TooltipProvider>
      <SidebarProvider
        className="h-dvh overflow-hidden bg-muted/50"
        style={{ '--sidebar-width': '16.5rem', '--sidebar-width-icon': '4.25rem' } as CSSProperties}
      >
        <PaymockSidebar
          tab={tab}
          onSelectTab={(t) => onNavigate(t === 'invoices' ? '/app' : `/app/${t}`)}
          projects={projects}
          activeProject={activeProject}
          onSelectProject={(id) => {
            setSelectedId(id);
            localStorage.setItem('paymock-active-project', id);
          }}
          onOpenAddProject={() => setAddProjectOpen(true)}
          userName={userName}
          dark={dark}
          onToggleTheme={toggleTheme}
          onNavigate={onNavigate}
        />

        <SidebarInset className="m-3 h-[calc(100dvh-1.5rem)] w-auto min-w-0 overflow-hidden rounded-2xl bg-background md:ml-0">
          <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
            <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-border/50 bg-background/85 px-4 py-3 backdrop-blur-xl sm:px-6">
              <div className="flex items-center gap-2.5">
                <MobileTrigger />
                <h1 className="text-base font-semibold tracking-tight">
                  {NAV.find((n) => n.id === tab)?.label}
                </h1>
                {activeProject && (
                  <Badge variant="secondary" className="hidden rounded-lg text-xs sm:inline-flex">
                    {activeProject.name}
                  </Badge>
                )}
              </div>

              {activeProject && (
                <Button type="button" size="sm" onClick={() => setCreateInvOpen(true)} className="h-9 gap-1.5 rounded-xl px-4 text-xs font-medium">
                  <Plus className="size-3.5" /> Тестовий платіж
                </Button>
              )}
            </header>

            <main className="flex-1 p-4 sm:p-6">
              {loading ? (
                <p className="py-12 text-center text-sm text-muted-foreground">Завантаження PayMock…</p>
              ) : !activeProject ? (
                <div className="mx-auto flex min-h-[calc(100dvh-10rem)] max-w-sm flex-col items-center justify-center gap-4 text-center">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <CreditCard className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold">Створіть перший мерчант</h2>
                    <p className="text-xs text-muted-foreground">
                      Отримайте персональний X-Token та секрет вебхуків для тестування платежів.
                    </p>
                  </div>
                  <Button type="button" onClick={() => setAddProjectOpen(true)} className="h-10 gap-1.5 rounded-xl px-5 text-xs font-medium">
                    <Plus className="size-4" /> Створити проєкт
                  </Button>
                </div>
              ) : (
                <>
                  {tab === 'invoices' && (
                    <InvoicesView
                      project={activeProject}
                      onOpenCreate={() => setCreateInvOpen(true)}
                      refreshKey={refreshKey}
                    />
                  )}
                  {tab === 'webhooks' && <WebhooksView project={activeProject} />}
                  {tab === 'settings' && (
                    <SettingsView project={activeProject} onUpdated={loadProjects} onDeleted={loadProjects} />
                  )}
                </>
              )}
            </main>
          </div>
        </SidebarInset>

        <AddProjectDialog
          open={addProjectOpen}
          onOpenChange={setAddProjectOpen}
          onCreated={async (p) => {
            await loadProjects();
            setSelectedId(p.id);
            localStorage.setItem('paymock-active-project', p.id);
          }}
        />
        {activeProject && (
          <CreateInvoiceDialog
            open={createInvOpen}
            onOpenChange={setCreateInvOpen}
            project={activeProject}
            onCreated={async () => setRefreshKey((k) => k + 1)}
          />
        )}
      </SidebarProvider>
    </TooltipProvider>
  );
}
