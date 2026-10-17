/**
 * Editor sign-in (punch list §3: "Editors sign in with Azure AD").
 *
 * Providers, chosen by AUTH_MODE:
 *   entra (default when ENTRA_TENANT_ID is set): Microsoft Entra ID, OpenID Connect with PKCE.
 *     ENTRA_TENANT_ID, ENTRA_CLIENT_ID, ENTRA_CLIENT_SECRET, ENTRA_REDIRECT_URI (optional).
 *     Roles: app roles "Admin" / "Editor" in the token, or the groups ENTRA_ADMIN_GROUP /
 *     ENTRA_EDITOR_GROUP, or every signed-in user is an editor when ENTRA_ALLOW_ALL_USERS=true.
 *     CMS_ADMINS (comma-separated emails) always receive the admin role.
 *   dev: a name-and-role form, never in production.
 */
import { createCookieSessionStorage, redirect } from "react-router";
import type { CmsUser } from "./types";

const isProduction = process.env.NODE_ENV === "production";
const secret = process.env.SESSION_SECRET ?? (isProduction ? undefined : "development-secret");
if (!secret) throw new Error("SESSION_SECRET must be set in production");

export const sessionStorage = createCookieSessionStorage({
  cookie: {
    name: "__smcs_session",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isProduction,
    secrets: [secret],
    maxAge: 60 * 60 * 10,
  },
});

export type AuthMode = "entra" | "dev";

export function authMode(): AuthMode {
  const mode = (process.env.AUTH_MODE as AuthMode | undefined) ?? (process.env.ENTRA_TENANT_ID ? "entra" : "dev");
  if (mode === "dev" && isProduction && process.env.ALLOW_DEV_AUTH !== "true") {
    throw new Error("AUTH_MODE=dev is not allowed in production (set ALLOW_DEV_AUTH=true to override, for a private test only)");
  }
  return mode;
}

export async function getUser(request: Request): Promise<CmsUser | null> {
  const session = await sessionStorage.getSession(request.headers.get("Cookie"));
  return (session.get("user") as CmsUser | undefined) ?? null;
}

export async function requireUser(request: Request): Promise<CmsUser> {
  const user = await getUser(request);
  if (!user) {
    const url = new URL(request.url);
    throw redirect(`/admin/login?next=${encodeURIComponent(url.pathname + url.search)}`);
  }
  return user;
}

export async function requireAdmin(request: Request): Promise<CmsUser> {
  const user = await requireUser(request);
  if (user.role !== "admin") throw new Response("Administrators only", { status: 403 });
  return user;
}

export async function signIn(request: Request, user: CmsUser, next = "/admin") {
  const session = await sessionStorage.getSession(request.headers.get("Cookie"));
  session.set("user", user);
  session.unset("oidc");
  return redirect(safeNext(next), { headers: { "Set-Cookie": await sessionStorage.commitSession(session) } });
}

export async function signOut(request: Request) {
  const session = await sessionStorage.getSession(request.headers.get("Cookie"));
  return redirect("/admin/login", { headers: { "Set-Cookie": await sessionStorage.destroySession(session) } });
}

export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/admin";
}

export function roleFor(email: string, claims: { roles?: string[]; groups?: string[] }): CmsUser["role"] | null {
  const admins = (process.env.CMS_ADMINS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (admins.includes(email.toLowerCase())) return "admin";
  const roles = claims.roles ?? [];
  if (roles.includes("Admin")) return "admin";
  if (roles.includes("Editor")) return "editor";
  const groups = claims.groups ?? [];
  if (process.env.ENTRA_ADMIN_GROUP && groups.includes(process.env.ENTRA_ADMIN_GROUP)) return "admin";
  if (process.env.ENTRA_EDITOR_GROUP && groups.includes(process.env.ENTRA_EDITOR_GROUP)) return "editor";
  if (process.env.ENTRA_ALLOW_ALL_USERS === "true") return "editor";
  return null;
}

/* ---------- Entra ID (OpenID Connect) ---------- */

async function oidc() {
  const client = await import("openid-client");
  const tenant = process.env.ENTRA_TENANT_ID!;
  const config = await client.discovery(
    new URL(`https://login.microsoftonline.com/${tenant}/v2.0`),
    process.env.ENTRA_CLIENT_ID!,
    process.env.ENTRA_CLIENT_SECRET,
  );
  return { client, config };
}

function redirectUri(request: Request): string {
  return process.env.ENTRA_REDIRECT_URI ?? new URL("/admin/auth/callback", request.url).href;
}

export async function startEntraSignIn(request: Request, next: string) {
  const { client, config } = await oidc();
  const codeVerifier = client.randomPKCECodeVerifier();
  const state = client.randomState();
  const url = client.buildAuthorizationUrl(config, {
    redirect_uri: redirectUri(request),
    scope: "openid profile email",
    code_challenge: await client.calculatePKCECodeChallenge(codeVerifier),
    code_challenge_method: "S256",
    state,
  });
  const session = await sessionStorage.getSession(request.headers.get("Cookie"));
  session.set("oidc", { codeVerifier, state, next: safeNext(next) });
  return redirect(url.href, { headers: { "Set-Cookie": await sessionStorage.commitSession(session) } });
}

export async function finishEntraSignIn(request: Request) {
  const session = await sessionStorage.getSession(request.headers.get("Cookie"));
  const pending = session.get("oidc") as { codeVerifier: string; state: string; next: string } | undefined;
  if (!pending) throw new Response("Sign-in did not start here", { status: 400 });
  const { client, config } = await oidc();
  const current = new URL(request.url);
  if (process.env.ENTRA_REDIRECT_URI) {
    const configured = new URL(process.env.ENTRA_REDIRECT_URI);
    current.protocol = configured.protocol;
    current.host = configured.host;
  }
  const tokens = await client.authorizationCodeGrant(config, current, { pkceCodeVerifier: pending.codeVerifier, expectedState: pending.state });
  const claims = (tokens.claims() ?? {}) as Record<string, unknown>;
  const email = String(claims.preferred_username ?? claims.email ?? "");
  const name = String(claims.name ?? email);
  const role = roleFor(email, { roles: claims.roles as string[] | undefined, groups: claims.groups as string[] | undefined });
  if (!role) throw new Response(`${email} is signed in to Entra ID but is not an editor of this site.`, { status: 403 });
  const user: CmsUser = { id: String(claims.oid ?? claims.sub), name, email, role };
  return signIn(request, user, pending.next);
}
