import type { Route } from "./+types/admin.audit";
import { requireUser } from "~/cms/auth.server";
import { getRepository } from "~/cms/repository";

export async function loader({ request }: Route.LoaderArgs) {
  await requireUser(request);
  return { entries: await (await getRepository()).listAudit(200) };
}

export function meta() {
  return [{ title: "Audit log - St. Mark CMS" }];
}

export default function Audit({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <h1>Audit log</h1>
      <p className="lede">Who changed what, most recent first.</p>
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>Who</th>
            <th>Action</th>
            <th>What</th>
          </tr>
        </thead>
        <tbody>
          {loaderData.entries.map((a) => (
            <tr key={a.id}>
              <td>{new Date(a.at).toLocaleString()}</td>
              <td>{a.user}</td>
              <td>
                <code>{a.action}</code>
              </td>
              <td>
                {a.target}
                {a.detail && <span className="sub"> · {a.detail}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
