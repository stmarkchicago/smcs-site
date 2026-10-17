import type { Route } from "./+types/admin.auth.callback";
import { finishEntraSignIn } from "~/cms/auth.server";

/** Where Entra ID sends the editor back after sign-in. */
export async function loader({ request }: Route.LoaderArgs) {
  return finishEntraSignIn(request);
}

export default function Callback() {
  return <p>Signing in…</p>;
}
