import type {
  ApiErrorBody,
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  AuthSessionResult,
} from '../types/api';

const KNORA_FRONTEND_HOSTS = new Set(['knora.in', 'www.knora.in']);
const LOCAL_URL_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i;

function isKnoraProductionHost(): boolean {
  if (typeof window === 'undefined') return false;
  return KNORA_FRONTEND_HOSTS.has(window.location.hostname.toLowerCase());
}

function normalizeBaseUrl(raw?: string): string {
  const trimmed = (raw || '/api/v1').trim();
  const value = (
    isKnoraProductionHost() && LOCAL_URL_RE.test(trimmed) ? '/api/v1' : trimmed
  ).replace(/\/+$/, '');
  if (!value) return '/api/v1';
  if (value === '/api' || /^https?:\/\/[^/]+$/i.test(value)) {
    return `${value}/api/v1`;
  }
  return value;
}

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);

export function getBackendOrigin(): string {
  const explicit = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');
  if (isKnoraProductionHost()) {
    if (explicit && !LOCAL_URL_RE.test(explicit)) {
      return explicit;
    }
    return 'https://api.knora.in';
  }
  if (explicit) return explicit;
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      // Fallback below
    }
  }
  return 'http://localhost:8000';
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  readonly requestId: string | null;
  readonly showVerificationPopup: boolean;
  readonly popupTitle?: string;
  readonly popupActions?: string[];

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: unknown;
    requestId?: string | null;
    showVerificationPopup?: boolean;
    popupTitle?: string;
    popupActions?: string[];
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details ?? null;
    this.requestId = params.requestId ?? null;
    this.showVerificationPopup = Boolean(params.showVerificationPopup);
    this.popupTitle = params.popupTitle;
    this.popupActions = params.popupActions;
  }
}

export interface RequestOptions {
  params?: Record<string, string | number | boolean | null | undefined>;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  skipAuthRefresh?: boolean;
  skipVerificationIntercept?: boolean;
  retryOnAuthRefresh?: boolean;
}

let inMemoryAccessToken: string | null = null;
let inMemoryAccessExpiresAtMs: number | null = null;
let inMemoryCsrfToken: string | null = null;
let refreshInFlight: Promise<AuthSessionResult | null> | null = null;
let lastRefreshRejectedSession = false;

type VerificationRequiredHandler = (error: ApiError) => void;
type UnauthorizedHandler = () => void;
type SessionUpdatedHandler = (session: AuthSessionResult) => void;

let verificationRequiredHandler: VerificationRequiredHandler | null = null;
let unauthorizedHandler: UnauthorizedHandler | null = null;
let sessionUpdatedHandler: SessionUpdatedHandler | null = null;

export function registerApiAuthHandlers(handlers: {
  onVerificationRequired?: VerificationRequiredHandler | null;
  onUnauthorized?: UnauthorizedHandler | null;
  onSessionUpdated?: SessionUpdatedHandler | null;
}): void {
  if (handlers.onVerificationRequired !== undefined) {
    verificationRequiredHandler = handlers.onVerificationRequired;
  }
  if (handlers.onUnauthorized !== undefined) {
    unauthorizedHandler = handlers.onUnauthorized;
  }
  if (handlers.onSessionUpdated !== undefined) {
    sessionUpdatedHandler = handlers.onSessionUpdated;
  }
}

export function setApiTokens(params: {
  accessToken?: string | null;
  expiresInSeconds?: number | null;
  csrfToken?: string | null;
}): void {
  if (params.accessToken !== undefined) {
    inMemoryAccessToken = params.accessToken;
    inMemoryAccessExpiresAtMs =
      params.accessToken && params.expiresInSeconds
        ? Date.now() + params.expiresInSeconds * 1000
        : null;
  }
  if (params.csrfToken !== undefined) {
    inMemoryCsrfToken = params.csrfToken;
  }
}

export function clearApiTokens(): void {
  inMemoryAccessToken = null;
  inMemoryAccessExpiresAtMs = null;
  inMemoryCsrfToken = null;
}

export function clearStaleCsrfCookie(): void {
  inMemoryCsrfToken = null;
  if (typeof document !== 'undefined') {
    document.cookie = 'sh_csrf_token=; Max-Age=0; path=/; SameSite=Lax';
  }
}

export function getInMemoryAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return inMemoryCsrfToken;
  const cookies = document.cookie ? document.cookie.split(';') : [];
  for (const part of cookies) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === 'sh_csrf_token') {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return inMemoryCsrfToken;
}

export function buildApiUrl(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const dedupedPath = cleanPath.startsWith('/api/v1/')
    ? cleanPath.slice('/api/v1'.length)
    : cleanPath;
  const full = `${API_BASE_URL}${dedupedPath}`;

  if (!params) return full;
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    search.set(k, String(v));
  }
  const qs = search.toString();
  return qs ? `${full}?${qs}` : full;
}

const AUTH_SKIP_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/check-email',
  '/auth/refresh',
  '/auth/logout',
  '/auth/logout-all',
  '/auth/verify-email',
  '/auth/forgot-password',
  '/auth/forgot-password/verify-otp',
  '/auth/reset-password',
  '/auth/2fa/verify-login',
  '/auth/2fa/resend-otp',
  '/auth/google/exchange-code',
  '/auth/session',
]);

async function executeRefresh(): Promise<AuthSessionResult | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  const csrf = readCsrfCookie();
  if (!csrf) {
    lastRefreshRejectedSession = true;
    clearApiTokens();
    return null;
  }

  lastRefreshRejectedSession = false;
  refreshInFlight = (async () => {
    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrf,
      };

      const res = await fetch(buildApiUrl('/auth/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          lastRefreshRejectedSession = true;
          clearApiTokens();
          clearStaleCsrfCookie();
        }
        return null;
      }

      const payload = (await res.json()) as ApiSuccessEnvelope<AuthSessionResult>;
      const sessionData = payload.data;
      if (!sessionData || !sessionData.is_authenticated) {
        lastRefreshRejectedSession = true;
        clearApiTokens();
        return null;
      }

      lastRefreshRejectedSession = false;
      setApiTokens({
        accessToken: sessionData.access_token,
        expiresInSeconds: sessionData.expires_in,
        csrfToken: sessionData.csrf_token,
      });
      sessionUpdatedHandler?.(sessionData);
      return sessionData;
    } catch {
      // Network offline or backend restarting: do NOT revoke local session state
      lastRefreshRejectedSession = false;
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  let raw: unknown = null;
  try {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      raw = await res.json();
    } else {
      const text = await res.text();
      raw = text || null;
    }
  } catch {
    raw = null;
  }

  if (raw && typeof raw === 'object' && 'error' in raw) {
    const env = raw as ApiErrorEnvelope;
    const err: ApiErrorBody = env.error ?? {};
    return new ApiError({
      status: res.status,
      code: err.code || 'API_ERROR',
      message: err.message || `Request failed with status ${res.status}.`,
      details: err.details ?? null,
      requestId: env.request_id ?? res.headers.get('X-Request-ID'),
      showVerificationPopup: err.show_verification_popup,
      popupTitle: err.popup_title,
      popupActions: err.popup_actions,
    });
  }

  if (raw && typeof raw === 'object' && 'detail' in raw) {
    const detail = (raw as { detail: unknown }).detail;
    let message = `Request failed with status ${res.status}.`;
    if (typeof detail === 'string') {
      message = detail;
    } else if (Array.isArray(detail) && detail.length > 0) {
      message = detail
        .map((d) =>
          d && typeof d === 'object' && 'msg' in d
            ? String((d as { msg: unknown }).msg)
            : String(d),
        )
        .join(' ');
    }
    return new ApiError({
      status: res.status,
      code: res.status === 422 ? 'VALIDATION_ERROR' : 'API_ERROR',
      message,
      details: detail,
      requestId: res.headers.get('X-Request-ID'),
    });
  }

  const isGatewayOffline =
    (res.status === 502 || res.status === 503 || res.status === 504) &&
    (typeof raw !== 'string' || !raw.trim());

  return new ApiError({
    status: res.status,
    code: isGatewayOffline ? 'BACKEND_UNAVAILABLE' : 'HTTP_ERROR',
    message: isGatewayOffline
      ? `Unable to reach the SocialSphere backend server (${getBackendOrigin()}, HTTP ${res.status}).`
      : typeof raw === 'string' && raw.trim()
        ? raw.trim()
        : `Request failed with HTTP ${res.status}.`,
    requestId: res.headers.get('X-Request-ID'),
  });
}

async function coreRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
  options: RequestOptions = {},
  hasRetriedAuth = false,
): Promise<ApiSuccessEnvelope<T>> {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const isAuthSkip = AUTH_SKIP_REFRESH_PATHS.has(cleanPath);
  const isSafeMethod = method === 'GET';

  // Proactively refresh near-expiry access token before sending non-idempotent mutations
  if (
    !options.skipAuthRefresh &&
    !isAuthSkip &&
    !isSafeMethod &&
    inMemoryAccessToken &&
    inMemoryAccessExpiresAtMs !== null &&
    inMemoryAccessExpiresAtMs - Date.now() < 25_000
  ) {
    await executeRefresh();
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers ?? {}),
  };

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (inMemoryAccessToken && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${inMemoryAccessToken}`;
  }

  if (!isSafeMethod) {
    const csrf = readCsrfCookie();
    if (csrf && !headers['X-CSRF-Token']) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  let response: Response;
  try {
    response = await fetch(buildApiUrl(cleanPath, options.params), {
      method,
      credentials: 'include',
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the SocialSphere backend server. Please verify the API service is running.',
      details: err instanceof Error ? err.message : String(err),
    });
  }

  if (!response.ok) {
    const apiError = await parseErrorResponse(response);

    const canAutoRetryAfterRefresh =
      !hasRetriedAuth &&
      !options.skipAuthRefresh &&
      !isAuthSkip &&
      response.status === 401 &&
      (apiError.code === 'TOKEN_EXPIRED' ||
        apiError.code === 'UNAUTHORIZED' ||
        (Boolean(readCsrfCookie()) && apiError.code === 'TOKEN_INVALID'));

    if (canAutoRetryAfterRefresh) {
      const refreshed = await executeRefresh();
      if (refreshed) {
        return coreRequest<T>(method, path, body, options, true);
      }
      if (lastRefreshRejectedSession) {
        unauthorizedHandler?.();
      }
      throw apiError;
    }

    if (
      response.status === 401 &&
      !isAuthSkip &&
      cleanPath !== '/auth/session'
    ) {
      // Only clear session if refresh token is also missing/rejected
      if (
        (!readCsrfCookie() || lastRefreshRejectedSession) &&
        (apiError.code === 'TOKEN_INVALID' ||
          apiError.code === 'TOKEN_EXPIRED' ||
          apiError.code === 'TOKEN_REUSE_DETECTED' ||
          apiError.code === 'UNAUTHORIZED')
      ) {
        unauthorizedHandler?.();
      }
    }

    if (
      response.status === 403 &&
      (apiError.code === 'EMAIL_NOT_VERIFIED' ||
        apiError.code === 'EMAIL_VERIFICATION_REQUIRED') &&
      !options.skipVerificationIntercept
    ) {
      verificationRequiredHandler?.(apiError);
    }

    throw apiError;
  }

  const json = (await response.json()) as ApiSuccessEnvelope<T>;
  return json;
}

export const apiClient = {
  async refreshSession(): Promise<AuthSessionResult | null> {
    return executeRefresh();
  },

  async requestEnvelope<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiSuccessEnvelope<T>> {
    return coreRequest<T>(method, path, body, options);
  },

  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    const env = await coreRequest<T>('GET', path, undefined, options);
    return env.data;
  },

  async post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    const env = await coreRequest<T>('POST', path, body, options);
    return env.data;
  },

  async patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    const env = await coreRequest<T>('PATCH', path, body, options);
    return env.data;
  },

  async put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    const env = await coreRequest<T>('PUT', path, body, options);
    return env.data;
  },

  async delete<T = null>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    const env = await coreRequest<T>('DELETE', path, body, options);
    return env.data;
  },

  async postForm<T>(path: string, formData: FormData, options?: RequestOptions): Promise<T> {
    const env = await coreRequest<T>('POST', path, formData, options);
    return env.data;
  },

  async postStream(
    path: string,
    body: unknown,
    handlers: {
      signal?: AbortSignal;
      onEvent: (eventName: string, data: unknown) => void;
    },
    hasRetriedAuth = false,
  ): Promise<void> {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    if (
      inMemoryAccessToken &&
      inMemoryAccessExpiresAtMs !== null &&
      inMemoryAccessExpiresAtMs - Date.now() < 25_000
    ) {
      await executeRefresh();
    }

    const headers: Record<string, string> = {
      Accept: 'text/event-stream',
      'Content-Type': 'application/json',
    };
    if (inMemoryAccessToken) {
      headers['Authorization'] = `Bearer ${inMemoryAccessToken}`;
    }
    const csrf = readCsrfCookie();
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }

    let response: Response;
    try {
      response = await fetch(buildApiUrl(cleanPath), {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(body),
        signal: handlers.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      throw new ApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message:
          'Unable to reach the SocialSphere backend server. Please verify the API service is running.',
        details: err instanceof Error ? err.message : String(err),
      });
    }

    if (!response.ok) {
      const apiError = await parseErrorResponse(response);
      const canAutoRetryAfterRefresh =
        !hasRetriedAuth &&
        response.status === 401 &&
        (apiError.code === 'TOKEN_EXPIRED' ||
          apiError.code === 'UNAUTHORIZED' ||
          (Boolean(readCsrfCookie()) && apiError.code === 'TOKEN_INVALID'));
      if (canAutoRetryAfterRefresh) {
        const refreshed = await executeRefresh();
        if (refreshed) {
          return apiClient.postStream(path, body, handlers, true);
        }
        if (lastRefreshRejectedSession) {
          unauthorizedHandler?.();
        }
      }
      if (
        response.status === 403 &&
        (apiError.code === 'EMAIL_NOT_VERIFIED' ||
          apiError.code === 'EMAIL_VERIFICATION_REQUIRED')
      ) {
        verificationRequiredHandler?.(apiError);
      }
      throw apiError;
    }

    if (!response.body) {
      throw new ApiError({
        status: 500,
        code: 'STREAM_UNSUPPORTED',
        message: 'Streaming response body is unavailable.',
      });
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const emitFrame = (rawFrame: string) => {
      const lines = rawFrame.split(/\r?\n/);
      let eventName = 'message';
      const dataLines: string[] = [];
      for (const line of lines) {
        if (!line || line.startsWith(':')) continue;
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trimStart());
        }
      }
      if (dataLines.length === 0) return;
      const joined = dataLines.join('\n');
      try {
        handlers.onEvent(eventName, JSON.parse(joined));
      } catch {
        handlers.onEvent(eventName, joined);
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: !done });
        let boundaryMatch: RegExpExecArray | null;
        while ((boundaryMatch = /\r?\n\r?\n/.exec(buffer)) !== null) {
          const frame = buffer.slice(0, boundaryMatch.index);
          buffer = buffer.slice(boundaryMatch.index + boundaryMatch[0].length);
          if (frame.trim()) {
            emitFrame(frame);
          }
        }
      }
      if (done) {
        const tail = decoder.decode();
        if (tail) buffer += tail;
        if (buffer.trim()) {
          emitFrame(buffer);
        }
        break;
      }
    }
  },
};

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (err instanceof ApiError) {
    if (err.code === 'VALIDATION_ERROR' && Array.isArray(err.details) && err.details.length > 0) {
      const first = err.details[0];
      if (first && typeof first === 'object' && 'msg' in first) {
        return String((first as { msg: unknown }).msg);
      }
    }
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
