import { supabase } from '@/lib/supabase';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers: {
        ...(data.session && { Authorization: `Bearer ${data.session.access_token}` }),
        ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, 'offline', 'Could not reach the server. Check that it is running and try again.');
  }

  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'server_error',
      body?.error?.message ?? 'The server is not answering properly. Check that it is running and try again.'
    );
  }
  return body as T;
}
