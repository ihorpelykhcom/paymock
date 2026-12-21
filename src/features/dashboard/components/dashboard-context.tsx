'use client';

import * as React from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { projectsApi } from '@/shared/api/endpoints/projects';
import { ApiError } from '@/shared/api/client';
import {
  createDemoProject,
  deleteDemoProject,
  simulateDemoInvoicePayment,
  updateDemoProject,
} from '@/features/demo/demo-actions';
import { computeInvoiceStats, getPaymockDemoStore } from '@/features/demo/demo-data';
import { useRevisionPoll } from '@/features/dashboard/hooks/use-revision-poll';
import type { Project, InvoiceRecord, WebhookLogRecord, InvoiceStats } from '@/shared/types/models';

export interface IssuedCredentials {
  projectId: string;
  projectName: string;
  token: string;
  webhookSecret: string;
}

interface DashboardContextType {
  isDemo: boolean;
  simulateDemoPayment: (invoiceId: string, outcome: 'success' | 'failure', failureReason?: string) => void;
  projects: Project[];
  selectedProjectId: string;
  selectedProject: Project | null;
  setSelectedProjectId: (id: string) => void;
  invoices: InvoiceRecord[];
  webhookLogs: WebhookLogRecord[];
  stats: InvoiceStats;
  loading: boolean;
  fetchData: () => Promise<void>;
  isCreateOpen: boolean;
  setIsCreateOpen: (open: boolean) => void;
  handleCreateProject: (name: string) => Promise<Project | null>;
  handleUpdateProjectName: (id: string, name: string) => Promise<boolean>;
  handleUpdateProjectSettings: (id: string, settings: Partial<Project>) => Promise<boolean>;
  handleDeleteProject: (id: string, name: string) => Promise<boolean>;
  handleResetToken: (projectId: string) => Promise<string | null>;
  issuedCredentials: IssuedCredentials | null;
  clearIssuedCredentials: () => void;
  copiedKey: string | null;
  copyToClipboard: (text: string, key: string) => void;
  hasProjects: boolean;
  isUserAuthenticated: boolean;
  user: any;
  isLoaded: boolean;
}

const DashboardContext = React.createContext<DashboardContextType | null>(null);

interface GlobalCache {
  userId: string;
  projects: Project[];
  invoices: InvoiceRecord[];
  webhookLogs: WebhookLogRecord[];
  stats: InvoiceStats;
  selectedProjectId: string;
}

let memoryCache: GlobalCache | null = null;
const EMPTY_STATS: InvoiceStats = { totalCount: 0, totalAmount: 0, successCount: 0, failureCount: 0, createdCount: 0 };

function getDemoSlice(selectedPid: string) {
  const store = getPaymockDemoStore();
  const activePid = store.projects.some((p) => p.id === selectedPid) ? selectedPid : store.projects[0]?.id || '';
  const invoices = store.invoices.filter((i) => i.project_id === activePid);
  const webhookLogs = store.webhookLogs.filter((w) => w.project_id === activePid);
  return { projects: [...store.projects], invoices, webhookLogs, stats: computeInvoiceStats(invoices) };
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedProjectIdParam = searchParams.get('projectId') || '';
  const isDemo = pathname === '/demo' || pathname.startsWith('/demo/');
  const { user, isLoaded, isSignedIn } = useUser();

  const currentUserId = isDemo ? 'demo_user' : user?.id || '';
  const hasValidCache = !isDemo && memoryCache && memoryCache.userId === currentUserId && memoryCache.projects.length > 0;
  const initialDemo = isDemo ? getDemoSlice(selectedProjectIdParam) : null;

  const [projects, setProjects] = React.useState<Project[]>(() => initialDemo?.projects ?? (hasValidCache ? memoryCache!.projects : []));
  const [invoices, setInvoices] = React.useState<InvoiceRecord[]>(() => initialDemo?.invoices ?? (hasValidCache ? memoryCache!.invoices : []));
  const [webhookLogs, setWebhookLogs] = React.useState<WebhookLogRecord[]>(() => initialDemo?.webhookLogs ?? (hasValidCache ? memoryCache!.webhookLogs : []));
  const [stats, setStats] = React.useState<InvoiceStats>(() => initialDemo?.stats ?? (hasValidCache ? memoryCache!.stats : EMPTY_STATS));
  const [loading, setLoading] = React.useState(!hasValidCache && !isDemo);
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [issuedCredentials, setIssuedCredentials] = React.useState<IssuedCredentials | null>(null);

  const authHeaders = React.useMemo<Record<string, string>>(
    () =>
      process.env.NODE_ENV === 'development' && user?.id
        ? { 'x-user-id': user.id }
        : ({} as Record<string, string>),
    [user?.id]
  );

  const syncDemoState = React.useCallback(
    (overridePid?: string) => {
      const slice = getDemoSlice(overridePid ?? selectedProjectIdParam);
      setProjects(slice.projects);
      setInvoices(slice.invoices);
      setWebhookLogs(slice.webhookLogs);
      setStats(slice.stats);
      setLoading(false);
    },
    [selectedProjectIdParam]
  );

  const simulateDemoPayment = React.useCallback(
    (invoiceId: string, outcome: 'success' | 'failure', failureReason?: string) => {
      const pid = simulateDemoInvoicePayment(invoiceId, outcome, failureReason);
      if (pid) syncDemoState(pid);
    },
    [syncDemoState]
  );

  const fetchData = React.useCallback(async () => {
    if (isDemo) {
      syncDemoState();
      return;
    }
    if (isLoaded && !isSignedIn) {
      memoryCache = null;
      setProjects([]);
      setInvoices([]);
      setWebhookLogs([]);
      setStats(EMPTY_STATS);
      setLoading(false);
      return;
    }
    if (!isLoaded) return;

    try {
      if (!memoryCache || memoryCache.userId !== currentUserId) setLoading(true);
      const data = await projectsApi.getDashboard(selectedProjectIdParam || undefined, { headers: authHeaders });
      const nextProjects = data.projects || [];
      const nextInvoices = data.invoices || [];
      const nextWebhooks = data.webhooks || [];
      const nextStats = data.stats || EMPTY_STATS;
      setProjects(nextProjects);
      setInvoices(nextInvoices);
      setWebhookLogs(nextWebhooks);
      setStats(nextStats);
      if (currentUserId) {
        memoryCache = { userId: currentUserId, projects: nextProjects, invoices: nextInvoices, webhookLogs: nextWebhooks, stats: nextStats, selectedProjectId: selectedProjectIdParam };
      }
    } catch (err) {
      if (!(err instanceof ApiError && err.isExpectedRejection)) console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [isDemo, syncDemoState, selectedProjectIdParam, isLoaded, isSignedIn, authHeaders, currentUserId]);

  React.useEffect(() => {
    void fetchData();
  }, [fetchData]);

  useRevisionPoll({
    enabled: !isDemo && isLoaded && Boolean(isSignedIn),
    selectedProjectIdParam,
    authHeaders,
    onChanged: fetchData,
  });

  const selectedProject = projects.find((p) => p.id === selectedProjectIdParam) || projects[0] || null;
  const selectedProjectId = selectedProject ? selectedProject.id : '';

  const setSelectedProjectId = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id) params.set('projectId', id);
    else params.delete('projectId');
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleCreateProject = async (name: string): Promise<Project | null> => {
    if (!name.trim()) return null;
    if (isDemo) {
      const res = createDemoProject(name);
      setIsCreateOpen(false);
      syncDemoState(res.project.id);
      setSelectedProjectId(res.project.id);
      setIssuedCredentials({ projectId: res.project.id, projectName: res.project.name, token: res.token, webhookSecret: res.webhookSecret });
      return res.project;
    }
    try {
      const newProj = await projectsApi.createProject({ name: name.trim() }, { headers: authHeaders });
      setIsCreateOpen(false);
      memoryCache = null;
      await fetchData();
      if (newProj?.project?.id) {
        setSelectedProjectId(newProj.project.id);
        setIssuedCredentials({ projectId: newProj.project.id, projectName: newProj.project.name, token: newProj.token, webhookSecret: newProj.webhookSecret });
      }
      return newProj?.project ?? null;
    } catch {
      return null;
    }
  };

  const handleUpdateProjectName = async (id: string, name: string): Promise<boolean> => {
    if (!name.trim()) return false;
    if (isDemo) {
      updateDemoProject(id, { name: name.trim() });
      syncDemoState(id);
      return true;
    }
    try {
      await projectsApi.updateProject({ id, name: name.trim() }, { headers: authHeaders });
      memoryCache = null;
      await fetchData();
      return true;
    } catch {
      return false;
    }
  };

  const handleUpdateProjectSettings = async (id: string, settings: Partial<Project>): Promise<boolean> => {
    if (isDemo) {
      updateDemoProject(id, settings);
      syncDemoState(id);
      return true;
    }
    try {
      await projectsApi.updateProject({ id, name: settings.name, logo_url: settings.logo_url, default_webhook_url: settings.default_webhook_url, default_success_url: settings.default_success_url, default_fail_url: settings.default_fail_url }, { headers: authHeaders });
      memoryCache = null;
      await fetchData();
      return true;
    } catch {
      return false;
    }
  };

  const handleDeleteProject = async (id: string, _name: string): Promise<boolean> => {
    if (isDemo) {
      deleteDemoProject(id);
      syncDemoState();
      router.push('/demo');
      return true;
    }
    try {
      await projectsApi.deleteProject(id, { headers: authHeaders });
      memoryCache = null;
      await fetchData();
      router.push('/');
      return true;
    } catch {
      return false;
    }
  };

  const handleResetToken = async (projectId: string): Promise<string | null> => {
    if (isDemo) {
      const proj = getPaymockDemoStore().projects.find((p) => p.id === projectId);
      const token = `pm_demo_${Math.random().toString(36).slice(2, 18)}`;
      setIssuedCredentials({ projectId, projectName: proj?.name || 'Demo Project', token, webhookSecret: '' });
      return token;
    }
    try {
      const data = await projectsApi.resetToken(projectId, { headers: authHeaders });
      memoryCache = null;
      await fetchData();
      setIssuedCredentials({ projectId: data.project?.id || projectId, projectName: data.project?.name || '', token: data.token, webhookSecret: '' });
      return data.token || null;
    } catch {
      return null;
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const effectiveUser = isDemo
    ? { id: 'demo_user', fullName: 'Demo Merchant', primaryEmailAddress: { emailAddress: 'demo@paymock.ihorpelykh.com' }, imageUrl: undefined }
    : user;

  return (
    <DashboardContext.Provider
      value={{
        isDemo, simulateDemoPayment, projects, selectedProjectId, selectedProject, setSelectedProjectId,
        invoices, webhookLogs, stats, loading, fetchData, isCreateOpen, setIsCreateOpen,
        handleCreateProject, handleUpdateProjectName, handleUpdateProjectSettings, handleDeleteProject, handleResetToken,
        issuedCredentials, clearIssuedCredentials: () => setIssuedCredentials(null), copiedKey, copyToClipboard,
        hasProjects: projects.length > 0, isUserAuthenticated: isDemo ? true : isLoaded && !!isSignedIn,
        user: effectiveUser, isLoaded: isDemo ? true : isLoaded,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = React.useContext(DashboardContext);
  if (!context) throw new Error('useDashboard must be used within a DashboardProvider');
  return context;
}
