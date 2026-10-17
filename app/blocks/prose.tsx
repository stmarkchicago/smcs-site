import type { BlockProps } from "./index";
import { bgClass, cx, inline, md } from "~/lib/render";

/** Heading and paragraphs in a centred reading column; background dhb makes it the page's
 *  statement band (directive §6.14). */
export function Prose({ block, ctx }: BlockProps<"prose">) {
  const f = block.fields;
  return (
    <section className={cx("b-prose section", bgClass(f.background), f.center && "center")} id={f.id || undefined}>
      <div className="wrap">
        {(f.eyebrow || f.heading) && (
          <div className="prose-head">
            {f.eyebrow && <p className="eyebrow">{inline(f.eyebrow, ctx, "eb")}</p>}
            {f.heading && <h2 className="h2">{inline(f.heading, ctx, "h")}</h2>}
          </div>
        )}
        <div className="prose-body">{md(f.body, ctx, { dropcap: f.dropcap })}</div>
      </div>
    </section>
  );
}
