export interface Identity {
  userId: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  tokenPrefix: string;
  webhookSecret?: string;
  edrpou: string;
  defaultWebhookUrl: string;
  defaultSuccessUrl: string;
  defaultFailUrl: string;
  createdAt: number;
  updatedAt: number;
}

export interface PAT {
  id: string;
  userId: string;
  name: string;
  keyPrefix: string;
  lastUsedAt?: number | null;
  createdAt: number;
}

export interface BasketItem {
  name: string;
  qty: number;
  sum: number;
  unit?: string;
}

export interface CancelEntry {
  status: string;
  amount: number;
  ccy: number;
  createdAt: number;
  extRef?: string;
  approvalCode?: string;
}

export interface Invoice {
  id: string;
  projectId: string;
  amount: number;
  ccy: number;
  finalAmount: number;
  status: 'created' | 'processing' | 'hold' | 'success' | 'failure' | 'reversed' | 'expired';
  paymentType: 'debit' | 'hold';
  reference: string;
  destination: string;
  comment: string;
  basket: BasketItem[];
  successUrl: string;
  failUrl: string;
  webhookUrl: string;
  validity: number;
  failureReason?: string;
  errCode?: string;
  paymentInfo: {
    maskedPan?: string;
    paymentSystem?: string;
    paymentMethod?: string;
    approvalCode?: string;
    threeDs?: boolean;
  };
  cancelList: CancelEntry[];
  pageUrl: string;
  createdAt: number;
  modifiedAt: number;
}

export interface ProjectStats {
  totalVolume: number;
  successCount: number;
  holdCount: number;
  reversedCount: number;
  failedCount: number;
  totalCount: number;
}

export interface PublicCheckout {
  id: string;
  merchantName: string;
  edrpou: string;
  amount: number;
  ccy: number;
  finalAmount: number;
  status: Invoice['status'];
  paymentType: 'debit' | 'hold';
  reference: string;
  destination: string;
  basket: BasketItem[];
  successUrl: string;
  failUrl: string;
  failureReason?: string;
  expiresAt: number;
  createdAt: number;
}

export interface WebhookLog {
  id: string;
  projectId: string;
  invoiceId: string;
  event: string;
  url: string;
  statusCode: number;
  requestBody: string;
  responseBody: string;
  signature: string;
  durationMs: number;
  error?: string;
  createdAt: number;
}

export function formatMoney(minor: number, ccy = 980): string {
  const major = (minor / 100).toLocaleString('uk-UA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (ccy === 840) return `$${major}`;
  if (ccy === 978) return `€${major}`;
  return `${major} ₴`;
}

const API_BASE = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/v1/paymock'
).replace(/\/+$/, '');

let tokenProvider: (() => Promise<string | null>) | null = null;

export function setPaymockTokenProvider(fn: (() => Promise<string | null>) | null) {
  tokenProvider = fn;
}

export async function paymockRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string>; auth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };
  if (options.auth !== false && tokenProvider) {
    const token = await tokenProvider();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let body: string | undefined;
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }
  const res = await fetch(`${API_BASE}${path.startsWith('/') ? path : `/${path}`}`, {
    method: options.method || 'GET',
    headers,
    body,
  });
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const parsed = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(parsed?.message || `HTTP ${res.status}`);
  }
  return parsed as T;
}
