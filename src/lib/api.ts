export interface ClientPrincipal {
  identityProvider: string;
  userId: string;
  userDetails: string; // usually the email/UPN
  userRoles: string[];
}

/** Reads the current logged-in user from Static Web Apps' built-in auth endpoint. */
export async function getCurrentUser(): Promise<ClientPrincipal | null> {
  try {
    const res = await fetch('/.auth/me');
    const data = await res.json();
    return data?.clientPrincipal ?? null;
  } catch {
    return null;
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json();
}

export async function apiSend<T>(
  path: string,
  method: 'POST' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} failed: ${res.status}`);
  return res.json();
}
