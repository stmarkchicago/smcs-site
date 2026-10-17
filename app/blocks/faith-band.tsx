import type { BlockProps } from "./index";
import { Img, inline, md, stagger } from "~/lib/render";

/** Faith & Formation (directive Part 8 element 7): the cross, the Garden and Ark text,
 *  the Holistic Formation Diagram and three link cards on Deep Heritage Blue. */
export function FaithBand({ block, n, ctx }: BlockProps<"faith-band">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  return (
    <section className="b-faith-band section on-dark" id={f.id || undefined} aria-labelledby={hid}>
      <div className="wrap">
        <div className="faith-head" data-reveal="">
          <span className="cross-disc">
            <Img className="cross" src={f.cross} alt="" decorative ctx={ctx} width={42} height={42} />
          </span>
          <h2 className="h2" id={hid}>
            {inline(f.heading, ctx, "h")}
          </h2>
          <hr className="centre-rule" aria-hidden="true" />
          <div className="faith-text">{md(f.text, ctx)}</div>
        </div>
        <div className="faith-grid">
          <figure className="diagram" data-reveal="">
            <Img src={f.diagram} alt={f.diagram_alt} ctx={ctx} lazy />
            {f.diagram_label && <figcaption className="diagram-label">{f.diagram_label}</figcaption>}
          </figure>
          <ul className="link-cards" data-reveal="" style={stagger(1)}>
            {block.items.map((it, i) => (
              <li key={i}>
                <a className="link-card" href={it.url}>
                  <span className="link-card-title">
                    {inline(it.title, ctx, `t${i}`)}
                    <span className="arr" aria-hidden="true">
                      →
                    </span>
                  </span>
                  <span className="link-card-line">{inline(it.line, ctx, `l${i}`)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
