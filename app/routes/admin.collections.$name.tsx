import { redirect } from "react-router";
import type { Route } from "./+types/admin.collections.$name";

/** Collections are object types now; the old addresses keep working. */
export function loader({ params }: Route.LoaderArgs) {
  return redirect(`/admin/objects/${params.name}`);
}
