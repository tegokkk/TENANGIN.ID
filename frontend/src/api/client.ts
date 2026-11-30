export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

let cachedCsrfToken: string | null = null;

export function setClientCsrfToken(token: string | null): void {
  cachedCsrfToken = token;
}

export async function ensureCsrfToken(): Promise<string> {
  if (cachedCsrfToken) return cachedCsrfToken;
  const res = await fetch(`${API_BASE}/auth/csrf`, { credentials: 'include' });
  const json = await res.json();
  if (!res.ok || !json?.data?.csrfToken) {
    throw new ApiClientError(res.status, 'CSRF_FETCH_FAILED', 'Gagal mengambil token keamanan');
  }
  cachedCsrfToken = json.data.csrfToken;
  return json.data.csrfToken;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (isMutating) {
    headers['X-CSRF-Token'] = await ensureCsrfToken();
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok || !payload?.success) {
    const err = payload?.error;
    if (res.status === 401) {
      cachedCsrfToken = null;
    }
    // Retry once if CSRF expired
    if (res.status === 403 && (err?.code === 'CSRF_INVALID' || err?.code === 'CSRF_MISSING')) {
      cachedCsrfToken = null;
      const freshToken = await ensureCsrfToken();
      headers['X-CSRF-Token'] = freshToken;
      const retryRes = await fetch(`${API_BASE}${path}`, {
        method,
        credentials: 'include',
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const retryPayload = await retryRes.json().catch(() => null);
      if (retryRes.ok && retryPayload?.success) {
        return retryPayload.data as T;
      }
    }

    throw new ApiClientError(
      res.status,
      err?.code || 'REQUEST_FAILED',
      err?.message || 'Terjadi kesalahan saat memproses permintaan.',
      err?.details
    );
  }

  return payload.data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
