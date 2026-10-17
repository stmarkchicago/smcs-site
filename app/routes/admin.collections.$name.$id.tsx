import { redirect } from "react-router";
import type { Route } from "./+types/admin.collections.$name.$id";

export function loader({ params }: Route.LoaderArgs) {
  return redirect(`/admin/objects/${params.name}/${params.id}`);
}
