import { Form, redirect } from "react-router";
import type { Route } from "./+types/admin.login";
import { authMode, getUser, safeNext, signIn, startEntraSignIn } from "~/cms/auth.server";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));
  if (await getUser(request)) throw redirect(next);
  const mode = authMode();
  if (mode === "entra" && url.searchParams.get("start") === "1") throw await startEntraSignIn(request, next);
  return { mode, next };
}

export async function action({ request }: Route.ActionArgs) {
  if (authMode() !== "dev") throw new Response("Not available", { status: 404 });
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim() || "Developer";
  const role = form.get("role") === "admin" ? "admin" : "editor";
  const email = `${name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@dev.local`;
  return signIn(request, { id: email, name, email, role }, safeNext(String(form.get("next") ?? "")));
}

export function meta() {
  return [{ title: "Sign in - St. Mark CMS" }];
}

export default function Login({ loaderData }: Route.ComponentProps) {
  const { mode, next } = loaderData;
  return (
    <div className="login">
      <h1>St. Mark Christian School CMS</h1>
      {mode === "entra" ? (
        <>
          <p className="lede">Editors sign in with their school Microsoft account.</p>
          <a className="btn primary" href={`/admin/login?start=1&next=${encodeURIComponent(next)}`}>
            Sign in with Microsoft
          </a>
        </>
      ) : (
        <Form method="post">
          <p className="lede">Development sign-in (no password). Entra ID is used when ENTRA_TENANT_ID is set.</p>
          <input type="hidden" name="next" value={next} />
          <div className="field">
            <label htmlFor="name">Your name</label>
            <input type="text" id="name" name="name" defaultValue="Developer" />
          </div>
          <div className="field">
            <label htmlFor="role">Role</label>
            <select id="role" name="role" defaultValue="admin">
              <option value="admin">admin</option>
              <option value="editor">editor</option>
            </select>
          </div>
          <button className="primary">Sign in</button>
        </Form>
      )}
    </div>
  );
}
