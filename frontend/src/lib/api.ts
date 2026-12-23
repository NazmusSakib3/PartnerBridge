const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Role = "admin" | "staff" | "partner";

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  organization: {
    id: number;
    name: string;
    slug: string;
    org_type: string;
  } | null;
  is_active: boolean;
};

export type Tokens = {
  access: string;
  refresh: string;
};

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pb_access");
}

export function setTokens(tokens: Tokens) {
  localStorage.setItem("pb_access", tokens.access);
  localStorage.setItem("pb_refresh", tokens.refresh);
}

let cachedUserRaw: string | null = null;
let cachedUser: AuthUser | null = null;

export function clearTokens() {
  cachedUserRaw = null;
  cachedUser = null;
  localStorage.removeItem("pb_access");
  localStorage.removeItem("pb_refresh");
  localStorage.removeItem("pb_user");
}

export function saveUser(user: AuthUser) {
  const raw = JSON.stringify(user);
  cachedUserRaw = raw;
  cachedUser = user;
  localStorage.setItem("pb_user", raw);
}

export function loadUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("pb_user");
  if (!raw) {
    cachedUserRaw = null;
    cachedUser = null;
    return null;
  }
  if (raw === cachedUserRaw) {
    return cachedUser;
  }
  try {
    cachedUser = JSON.parse(raw) as AuthUser;
    cachedUserRaw = raw;
    return cachedUser;
  } catch {
    cachedUserRaw = null;
    cachedUser = null;
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || JSON.stringify(body);
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function login(username: string, password: string) {
  const tokens = await apiFetch<Tokens>("/api/auth/token/", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  setTokens(tokens);
  const me = await apiFetch<AuthUser>("/api/accounts/me/");
  saveUser(me);
  return me;
}

export async function openInvoicePdf(invoiceId: number, number: string) {
  const headers = new Headers();
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API_URL}/api/billing/${invoiceId}/pdf/`, { headers });
  if (!res.ok) {
    throw new Error(`Failed to load PDF (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.download = `${number}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
