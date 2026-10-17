import type { BlockProps } from "./index";
import { bgClass, cx, inline, md } from "~/lib/render";

/** A short card with a crimson left rule that hides when empty. No page uses it at present. */
export function Notice({ block, ctx }: BlockProps<"notice">) {
  const f = block.fields;
  if (!f.heading && !f.body) return null;
  return (
    <section className={cx("b-notice section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <aside className="notice-card">
          {f.heading && <h2 className="h2">{inline(f.heading, ctx, "h")}</h2>}
          {md(f.body, ctx)}
        </aside>
      </div>
    </section>
  );
}
