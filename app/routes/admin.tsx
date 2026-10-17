import { Form, NavLink, Outlet } from "react-router";
import type { Route } from "./+types/admin";
import { requireUser } from "~/cms/auth.server";
import { COLLECTIONS } from "~/cms/collections";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  if (url.pathname === "/admin/login" || url.pathname === "/admin/auth/callback") return { user: null };
  return { user: await requireUser(request) };
}

export default function Admin({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;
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
        {Object.values(COLLECTIONS).map((c) => item(`/admin/collections/${c.name}`, c.label))}
        <h2>Site</h2>
        {item("/admin/media", "Images")}
        {item("/admin/settings", "Settings")}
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
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
