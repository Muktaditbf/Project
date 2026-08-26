export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'student' | 'teacher';
}

export interface AuthResponse {
  token: string;
  user: User;
}

const TOKEN_KEY = 'cgsa.token';

export const tokenStore = {
  get: (): string | null => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string): void => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable — session lives in memory for this tab only */
    }
  },
  clear: (): void => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* nothing to clear */
    }
  },
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    if (body?.error) throw new ApiError(response.status, body.error);
    // A non-JSON 5xx almost always means the dev proxy could not reach the API at all,
    // rather than the API returning an error. Say so instead of "Request failed (500)".
    if (response.status >= 500) {
      throw new ApiError(
        response.status,
        'Cannot reach the API server — check that it is running on port 4000.',
      );
    }
    throw new ApiError(response.status, `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}
