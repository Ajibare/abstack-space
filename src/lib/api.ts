const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:3001';
const API_ROOT = `${API_ORIGIN.replace(/\/+$/, '')}/api/v1`;

export const ACCESS_TOKEN_KEY = 'platformAccessToken';
export const SESSION_EXPIRED_EVENT = 'platform:session-expired';

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code?: string;
  readonly field?: string;
  readonly details?: unknown;

  constructor(
    message: string,
    options: {
      statusCode?: number;
      code?: string;
      field?: string;
      details?: unknown;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = options.statusCode ?? 500;
    this.code = options.code;
    this.field = options.field;
    this.details = options.details;
  }
}

export interface Envelope<T> {
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    hasMore?: boolean;
    nextCursor?: string | null;
  };
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
}

let refreshInFlight: Promise<string | null> | null = null;

async function renew(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_ROOT}/admin/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) return null;
      const body = (await response.json().catch(() => null)) as Envelope<{
        accessToken?: string;
      }> | null;
      const token = body?.data?.accessToken;
      if (!token) return null;
      setAccessToken(token);
      return token;
    } catch {
      return null;
    }
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { anonymous?: boolean } = {},
): Promise<Envelope<T>> {
  const { anonymous = false, ...init } = options;
  const send = () => {
    const token = anonymous ? null : getAccessToken();
    return fetch(`${API_ROOT}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
    });
  };

  let response: Response;
  try {
    response = await send();
  } catch {
    throw new ApiError('Could not reach the API. Check your connection and try again.', {
      code: 'NETWORK_ERROR',
    });
  }

  if (response.status === 401 && !anonymous) {
    const token = await renew();
    if (token) {
      response = await send();
    } else {
      clearAccessToken();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
  }

  const body = (await response.json().catch(() => null)) as
    | (Partial<Envelope<T>> & {
        message?: string;
        code?: string;
        field?: string;
        details?: unknown;
      })
    | null;

  if (!response.ok) {
    throw new ApiError(body?.message ?? `Request failed (${response.status}).`, {
      statusCode: response.status,
      code: body?.code,
      field: body?.field,
      details: body?.details,
    });
  }

  return {
    ...(body ?? {}),
    data: body?.data as T,
    meta: body?.meta,
  };
}

export async function apiData<T>(
  path: string,
  options: RequestInit & { anonymous?: boolean } = {},
): Promise<T> {
  return (await apiRequest<T>(path, options)).data;
}

export async function apiEnvelope<T>(
  path: string,
  options: RequestInit & { anonymous?: boolean } = {},
): Promise<Envelope<T> & Record<string, unknown>> {
  return (await apiRequest<T>(path, options)) as Envelope<T> & Record<string, unknown>;
}

export async function bootstrapSession(): Promise<string | null> {
  if (getAccessToken()) return getAccessToken();
  return renew();
}
