import { redirect } from "react-router";

/** The settings are the `site` singleton, edited through the generic object form. */
export function loader() {
  return redirect("/admin/objects/site/site");
}
