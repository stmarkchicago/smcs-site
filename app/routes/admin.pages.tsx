import { redirect } from "react-router";

/** The page list is the dashboard. */
export function loader() {
  return redirect("/admin");
}
