import { redirect } from "react-router";
import type { Route } from "./+types/admin.logout";
import { signOut } from "~/cms/auth.server";

export async function action({ request }: Route.ActionArgs) {
  return signOut(request);
}

export function loader() {
  return redirect("/admin");
}
