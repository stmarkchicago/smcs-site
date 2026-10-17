import type { BlockProps } from "./index";
import { SectionHead, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** Partnering with Parents (directive Part 8 element 8): introduction, two buttons,
 *  three static testimonial cards, never a carousel. */
export function Partnering({ block, n, ctx }: BlockProps<"partnering">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  return (
    <section className={cx("b-partnering section", bgClass(f.background))} id={f.id || undefined} aria-labelledby={hid}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} headingId={hid} ctx={ctx} reveal />
        <div className="partner-intro" data-reveal="">
          {md(f.intro, ctx)}
        </div>
        <div className="btn-row center" data-reveal="">
          <a className="btn btn-dhb" href={f.button1_url}>
            {f.button1_label}
          </a>
          <a className="btn btn-outline-dhb" href={f.button2_url}>
            {f.button2_label}
          </a>
        </div>
        <ul className="quotes">
          {block.items.map((it, i) => (
            <li data-reveal="" style={stagger(i)} key={i}>
              <figure className="quote">
                <blockquote>{md(it.quote, ctx)}</blockquote>
                <figcaption>{inline(it.attribution, ctx, `a${i}`)}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
