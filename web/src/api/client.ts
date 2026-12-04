export type Page<T> = { items: T[]; total: number; page: number; page_size: number };

export type Summary = {
  total_tx: number;
  /** Transfer-based match rate. Shown as a secondary detail. */
  matched_pct: string;
  /** Headline match rate: 100 minus the share of imported records tied up in open exceptions. */
  records_matched_pct: string;
  total_records: number;
  records_in_open_exceptions: number;
  open_exceptions: number;
  value_at_risk_inr: string;
  by_type: Record<string, number>;
  by_severity: Record<string, number>;
  holdings: { asset: string; qty: string; value_inr: string; open_exceptions: number }[];
  demo_mode: boolean;
};

export type ExceptionItem = {
  id: string;
  type: string;
  severity: string;
  asset: string | null;
  source: string | null;
  ts_utc: string | null;
  estimated_value_inr: string | null;
  explanation: string;
  suggested_fix: string;
  status: string;
  resolution_note: string | null;
  reason_code: string | null;
  resolved_at?: string | null;
  fingerprint: string;
};

export type ResolutionOption = {
  code: string;
  label: string;
  status: "resolved" | "ignored";
  /** Plain-language description of what choosing this does and does not change. */
  effect: string;
  changes_ledger: boolean;
};

export type HistoryEvent = {
  id: string;
  from_status: string | null;
  to_status: string;
  note: string | null;
  reason_code?: string | null;
  actor: string;
  created_at: string;
};

export type EvidenceRow = {
  id: string;
  source: string;
  ts_utc: string;
  kind: string;
  asset: string;
  side: string | null;
  qty: string;
  price_inr: string | null;
  tx_hash: string | null;
  raw: Record<string, unknown>;
  role: string;
};

export type ExceptionDetail = ExceptionItem & {
  evidence: EvidenceRow[];
  history: HistoryEvent[];
  details: Record<string, unknown>;
  resolution_options: ResolutionOption[];
};

export type LedgerRow = {
  id: string;
  source: string;
  source_row: number;
  ts_utc: string;
  kind: string;
  asset: string;
  side: string | null;
  qty: string;
  price_inr: string | null;
  fee_qty: string;
  fee_asset: string | null;
  tx_hash: string | null;
  excluded: boolean;
  running_balance: string | null;
  matched_tx_id: string | null;
  match_note: string | null;
  raw: Record<string, unknown>;
};

export type TaxResponse = {
  assets: {
    asset: string;
    realized_gain_inr: string;
    taxable_gain_inr: string;
    estimated_tax_inr: string;
    tds_inr: string;
    sales: {
      tx_id: string;
      ts_utc: string;
      qty: string;
      proceeds: string;
      cost: string;
      gain: string;
      lots: { acquired_ts: string; qty: string; unit_cost: string; cost: string }[];
    }[];
  }[];
  totals: {
    realized_gain_inr: string;
    taxable_gain_inr: string;
    estimated_tax_inr: string;
    tds_inr: string;
  };
  by_financial_year: {
    financial_year: string;
    sales_count: number;
    proceeds_inr: string;
    realized_gain_inr: string;
    taxable_gain_inr: string;
    estimated_tax_inr: string;
    tds_inr: string;
  }[];
  tax_rate_pct: string;
  tds_rate_pct: string;
  fees_as_cost: boolean;
  disclaimer: string;
  by_asset_financial_year: TaxAssetYear[];
  open_exceptions_affecting_estimate: number;
  open_exceptions_by_asset: Record<string, number>;
  rules: TaxRule[];
  selected_year: TaxYearSelection | null;
};

export type TaxAssetYear = {
  asset: string;
  financial_year: string;
  sales_count: number;
  proceeds_inr: string;
  realized_gain_inr: string;
  taxable_gain_inr: string;
  estimated_tax_inr: string;
  tds_inr: string;
};

export type TaxRule = {
  key: string;
  label: string;
  value: string;
  applied: boolean;
  configurable_via: string | null;
  note: string;
};

export type TaxYearSelection = {
  financial_year: string;
  sales_count: number;
  proceeds_inr: string;
  realized_gain_inr: string;
  taxable_gain_inr: string;
  estimated_tax_inr: string;
  tds_inr: string;
  assets: TaxAssetYear[];
};

export type AssetHolding = {
  asset: string;
  name: string;
  balance: string;
  open_exceptions: number;
  estimated_tax_inr: string;
  net_gain_inr: string;
};

export type HoldingsResponse = {
  financial_year: string | null;
  financial_years: string[];
  items: AssetHolding[];
};

export type LotOut = { tx_id: string; acquired_ts: string; qty: string; unit_cost: string; remaining: string };

export type AssetSale = {
  tx_id: string;
  ts_utc: string;
  financial_year: string;
  qty: string;
  proceeds: string;
  cost: string;
  gain: string;
  lots: { acquired_ts: string; qty: string; unit_cost: string; cost: string }[];
};

export type AssetDetail = {
  asset: string;
  name: string;
  balance: string;
  open_exceptions: number;
  financial_years: string[];
  lots: LotOut[];
  sales: AssetSale[];
  tax_by_year: {
    financial_year: string;
    sales_count: number;
    proceeds_inr: string;
    realized_gain_inr: string;
    taxable_gain_inr: string;
    estimated_tax_inr: string;
    tds_inr: string;
  }[];
};

export type MatchSnapshot = {
  id: string;
  created_at: string;
  trigger: string;
  total_records: number;
  records_in_open_exceptions: number;
  records_matched_pct: string;
  transfers_matched_pct: string;
  open_exceptions: number;
};

export type MatchRate = {
  records_matched_pct: string;
  transfers_matched_pct: string;
  total_records: number;
  records_in_open_exceptions: number;
  open_exceptions: number;
  /** Oldest first. */
  history: MatchSnapshot[];
};

export type ImportPreviewFile = {
  filename: string;
  connector: string | null;
  confidence: string | null;
  status: "ready" | "already_imported" | "needs_mapping";
  rows_ready: number;
  missing_fees: number;
  duplicates: number;
  errors: number;
  warnings: number;
  headers: string[];
  sample_issues: { row_number: number; reason: string; severity: string }[];
};

export type ImportPreview = { files: ImportPreviewFile[]; can_import: boolean };

export type ConnectorCard = {
  key: string;
  label: string;
  kind: "builtin" | "custom" | "webhook" | string;
  last_import_at: string | null;
  last_filename: string | null;
  files_imported: number;
  records: number;
};

export type WebhookStatus = {
  enabled: boolean;
  url_set: boolean;
  last_delivery_status: string | null;
  last_delivery_at: string | null;
};

export type ConnectionsResponse = { connectors: ConnectorCard[]; webhook: WebhookStatus };

export type ImportIssue = {
  id: string;
  source: string;
  filename: string | null;
  row_number: number;
  severity: string;
  reason: string;
  raw_text: string;
};

export type AuditEvent = {
  id: string;
  exception_id: string;
  exception_type: string | null;
  from_status: string | null;
  to_status: string;
  note: string | null;
  actor: string;
  created_at: string;
};

export class ApiError extends Error {
  code: string;
  requestId: string;
  details: Record<string, unknown>;
  constructor(code: string, message: string, requestId: string, details: Record<string, unknown> = {}) {
    super(message);
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

/** Fired when a data request is refused because the visitor is not signed in (or the session ended). */
export const UNAUTHORIZED_EVENT = "orbit:unauthorized";

async function request<T>(path: string, init?: RequestInit & { signal?: AbortSignal }): Promise<T> {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    signal: init?.signal,
  });
  if (response.status === 401 && !path.startsWith("/api/v1/auth/")) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
  if (!response.ok) {
    let payload: { error?: { code?: string; message?: string; request_id?: string } } = {};
    try {
      payload = (await response.json()) as typeof payload;
    } catch {
      payload = {};
    }
    throw new ApiError(
      payload.error?.code ?? "HTTP_ERROR",
      payload.error?.message ?? response.statusText,
      payload.error?.request_id ?? response.headers.get("X-Request-ID") ?? "",
      (payload.error as { details?: Record<string, unknown> } | undefined)?.details ?? {},
    );
  }
  if (response.headers.get("content-type")?.includes("application/json")) {
    return (await response.json()) as T;
  }
  return (await response.text()) as T;
}

/** Multipart upload through the same error handling as every other request. */
function postFiles<T>(path: string, files: File[]): Promise<T> {
  const body = new FormData();
  files.forEach((file) => body.append("files", file));
  return request<T>(path, { method: "POST", body });
}

export type AuthConfig = { auth_required: boolean; allow_registration: boolean };
export type SessionUser = {
  email: string;
  auth_required: boolean;
  display_name?: string | null;
  avatar_url?: string | null;
  /** False until the first-time tour is finished or skipped. Missing means "not applicable". */
  onboarded?: boolean;
};

export const api = {
  authConfig: (signal?: AbortSignal) => request<AuthConfig>("/api/v1/auth/config", { signal }),
  me: (signal?: AbortSignal) => request<SessionUser>("/api/v1/auth/me", { signal }),
  login: (email: string, password: string) =>
    request<SessionUser>("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string) =>
    request<SessionUser>("/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }),
  forgotPassword: (email: string) =>
    request<{ message: string }>("/api/v1/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, password: string) =>
    request<string>("/api/v1/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    }),
  logout: () => request<string>("/api/v1/auth/logout", { method: "POST" }),
  updateProfile: (displayName: string) =>
    request<SessionUser>("/api/v1/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ display_name: displayName }),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<SessionUser>("/api/v1/account/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }),
  uploadAvatar: (image: Blob) =>
    request<SessionUser>("/api/v1/account/avatar", {
      method: "PUT",
      headers: { "Content-Type": image.type || "application/octet-stream" },
      body: image,
    }),
  finishOnboarding: () => request<SessionUser>("/api/v1/account/onboarding", { method: "POST" }),
  removeAvatar: () => request<SessionUser>("/api/v1/account/avatar", { method: "DELETE" }),
  deleteAccount: (password: string) =>
    request<string>("/api/v1/auth/me", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }),
  summary: (signal?: AbortSignal) => request<Summary>("/api/v1/summary", { signal }),
  exceptions: (query: string, signal?: AbortSignal) =>
    request<Page<ExceptionItem>>(`/api/v1/exceptions?${query}`, { signal }),
  counts: (signal?: AbortSignal) => request<Record<string, number>>("/api/v1/exceptions/counts", { signal }),
  exception: (id: string, signal?: AbortSignal) => request<ExceptionDetail>(`/api/v1/exceptions/${id}`, { signal }),
  patchException: (id: string, status: string, resolution_note: string, reason_code?: string | null) =>
    request<ExceptionItem>(`/api/v1/exceptions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reason_code ? { status, resolution_note, reason_code } : { status, resolution_note }),
    }),
  bulk: (ids: string[], status: string, resolution_note: string) =>
    request<ExceptionItem[]>("/api/v1/exceptions/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids, status, resolution_note }),
    }),
  ledger: (query: string, signal?: AbortSignal) => request<Page<LedgerRow>>(`/api/v1/ledger?${query}`, { signal }),
  tax: (fy?: string | null, signal?: AbortSignal) =>
    request<TaxResponse>(`/api/v1/tax${fy ? `?fy=${encodeURIComponent(fy)}` : ""}`, { signal }),
  holdings: (fy?: string | null, signal?: AbortSignal) =>
    request<HoldingsResponse>(`/api/v1/holdings${fy ? `?fy=${encodeURIComponent(fy)}` : ""}`, { signal }),
  asset: (symbol: string, signal?: AbortSignal) =>
    request<AssetDetail>(`/api/v1/assets/${encodeURIComponent(symbol)}`, { signal }),
  matchRate: (limit = 30, signal?: AbortSignal) => request<MatchRate>(`/api/v1/match-rate?limit=${limit}`, { signal }),
  connections: (signal?: AbortSignal) => request<ConnectionsResponse>("/api/v1/connections", { signal }),
  health: (signal?: AbortSignal) => request<{ status: string }>("/health", { signal }),
  ready: (signal?: AbortSignal) => request<{ status: string; revision: string }>("/ready", { signal }),
  metrics: (signal?: AbortSignal) => request<string>("/metrics", { signal }),
  issues: (signal?: AbortSignal) => request<Page<ImportIssue>>("/api/v1/import-issues?page_size=200", { signal }),
  audit: (signal?: AbortSignal) => request<Page<AuditEvent>>("/api/v1/audit-log?page_size=100", { signal }),
  loadDemo: () => request<{ job_id: string; open_exceptions: number }>("/api/v1/demo/load", { method: "POST" }),
  demoStatus: (signal?: AbortSignal) => request<{ loaded: boolean }>("/api/v1/demo/status", { signal }),
  reset: () => request<{ status: string }>("/api/v1/reset", { method: "POST" }),
  previewImport: (files: File[]) => postFiles<ImportPreview>("/api/v1/imports/preview", files),
  upload: (files: File[]) => postFiles<{ job_id: string }>("/api/v1/imports", files),
  job: (id: string) =>
    request<{
      status: string;
      progress: number;
      error: string | null;
      files: { filename: string; connector: string | null; rows_imported: number; rows_skipped: number }[];
    }>(
      `/api/v1/imports/${id}`,
    ),
  suggest: (headers: string[], sample_rows: Record<string, string>[]) =>
    request<{ suggestions: { field: string; header: string; confidence: number; source: string }[]; llm_used: boolean }>(
      "/api/v1/mapping/suggest",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ headers, sample_rows }) },
    ),
  preview: (headers: string[], rows: Record<string, string>[], mapping: Record<string, string>) =>
    request<{ rows: { asset: string; qty: string; kind: string; side: string | null }[]; issues: { reason: string }[] }>(
      "/api/v1/mapping/preview",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ headers, rows, mapping }) },
    ),
  saveProfile: (name: string, headers: string[], mapping: Record<string, string>) =>
    request<{ id: string }>("/api/v1/mapping/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, headers, mapping }),
    }),
  webhook: () => request<{ url: string; secret: string; enabled: boolean }>("/api/v1/settings/webhook"),
  saveWebhook: (body: { url: string; secret: string; enabled: boolean }) =>
    request<{ url: string; enabled: boolean }>("/api/v1/settings/webhook", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  testWebhook: () => request<{ status: string; last_error: string | null }>("/api/v1/settings/webhook/test", { method: "POST" }),
};

export async function copyDiagnostics(error: unknown): Promise<void> {
  const text = error instanceof ApiError ? `${error.code} ${error.message} request_id=${error.requestId}` : String(error);
  await navigator.clipboard.writeText(text);
}
