import type { BlockProps } from "./index";
import { bgClass, cx, inline, md } from "~/lib/render";

/** One large quotation with its attribution; background dhb makes it a statement band,
 *  frame: yes draws the 5px crimson rules on a light ground (the Creed). */
export function QuoteBand({ block, ctx }: BlockProps<"quote-band">) {
  const f = block.fields;
  return (
    <section
      className={cx(
        "b-quote-band section",
        bgClass(f.background),
        `size-${f.size ?? "statement"}`,
        `align-${f.align ?? "center"}`,
        f.frame && "framed",
      )}
      id={f.id || undefined}
    >
      <div className="wrap">
        <figure>
          <blockquote>{md(f.quote, ctx)}</blockquote>
          {f.attribution && <figcaption>{inline(f.attribution, ctx, "att")}</figcaption>}
        </figure>
      </div>
    </section>
  );
}
