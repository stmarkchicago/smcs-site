import type { BlockProps } from "./index";
import { SectionHead, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** A heading and three equal cards (Our Sacred Commission). */
export function Cards3({ block, n, ctx }: BlockProps<"cards-3">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  return (
    <section className={cx("b-cards-3 section", bgClass(f.background))} id={f.id || undefined} aria-labelledby={hid}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} headingId={hid} intro={f.intro} ctx={ctx} reveal />
        <ul className={cx("cards", f.align === "left" ? "left" : "center")}>
          {block.items.map((it, i) => (
            <li data-reveal="" style={stagger(i)} key={i}>
              <article className={`card accent-${f.accent ?? "gold"}`}>
                <h3 className="card-title">{inline(it.title, ctx, `t${i}`)}</h3>
                <div className="card-body">{md(it.body, ctx)}</div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
