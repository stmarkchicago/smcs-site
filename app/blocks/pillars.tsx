import type { BlockProps } from "./index";
import { Img, TextLink, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** Our Approach (directive Part 8 element 5): the illustration beside the heading, text and two links. */
export function Pillars({ block, n, ctx }: BlockProps<"pillars">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  return (
    <section className={cx("b-pillars section", bgClass(f.background))} id={f.id || undefined} aria-labelledby={hid}>
      <div className="wrap pillars-grid">
        <figure className="illustration" data-reveal="">
          <Img src={f.illustration} alt={f.alt} ctx={ctx} lazy />
          {ctx.showCaptions && f.caption && <figcaption className="prov-static">{inline(f.caption, ctx, "cap")}</figcaption>}
        </figure>
        <div className="pillars-text" data-reveal="" style={stagger(1)}>
          {f.eyebrow && <p className="eyebrow">{inline(f.eyebrow, ctx, "eb")}</p>}
          <h2 className="h2" id={hid}>
            {inline(f.heading, ctx, "h")}
          </h2>
          {md(f.body, ctx)}
          <p className="links">
            <TextLink href={f.link1_url}>{inline(f.link1_label, ctx, "l1")}</TextLink>
            <TextLink href={f.link2_url}>{inline(f.link2_label, ctx, "l2")}</TextLink>
          </p>
        </div>
      </div>
    </section>
  );
}
