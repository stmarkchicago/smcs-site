import { Form, NavLink, Outlet, useMatches } from "react-router";
import type { Route } from "./+types/admin";
import { requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";
import { getTypes } from "~/cms/objects";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  if (url.pathname === "/admin/login" || url.pathname === "/admin/auth/callback") return { user: null, types: [] };
  const user = await requireUser(request);
  const types = (await getTypes(await getRepository())).map((t) => ({ name: t.name, label: t.label, kind: t.kind }));
  return { user, types };
}

export default function Admin({ loaderData }: Route.ComponentProps) {
  const { user, types } = loaderData;
  const wide = useMatches().some((m) => (m.handle as { wide?: boolean } | undefined)?.wide);
  if (!user) return <Outlet />;
  const item = (to: string, label: string) => (
    <NavLink to={to} className="item" end={to === "/admin"}>
      {label}
    </NavLink>
  );
  return (
    <div className="admin-shell">
      <nav className="admin-nav" aria-label="CMS">
        <a className="brand" href="/admin">
          St. Mark CMS
        </a>
        {item("/admin", "Dashboard")}
        {item("/admin/pages", "Pages")}
        <h2>Collections</h2>
        {types.filter((t) => t.kind === "collection").map((t) => item(`/admin/objects/${t.name}`, t.label))}
        <h2>Site</h2>
        {types.filter((t) => t.kind === "singleton").map((t) => item(`/admin/objects/${t.name}`, t.label))}
        {item("/admin/media", "Images")}
        {user.role === "admin" && item("/admin/types", "Content types")}
        {item("/admin/confirms", "Open CONFIRM marks")}
        {item("/admin/audit", "Audit log")}
        <div className="user">
          {user.name}
          <br />
          <span className="badge">{user.role}</span>
          <Form method="post" action="/admin/logout">
            <button className="small" style={{ marginTop: ".5rem" }}>
              Sign out
            </button>
          </Form>
        </div>
      </nav>
      <main className={wide ? "admin-main wide" : "admin-main"}>
        <Outlet />
      </main>
    </div>
  );
}
