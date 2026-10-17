import type { BlockProps } from "./index";
import { Img, SectionHead, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** Two to eight short blocks, title and text, with an optional 64px icon above each title. */
export function FeatureGrid({ block, ctx }: BlockProps<"feature-grid">) {
  const f = block.fields;
  const cols = f.cols ?? (block.items.length >= 7 ? 4 : 3);
  return (
    <section className={cx("b-feature-grid section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} intro={f.intro} ctx={ctx} />
        <ul className={`features cols-${cols}`}>
          {block.items.map((it, i) => (
            <li className={cx("feature", it.icon && "has-icon")} data-reveal="" style={stagger(i)} key={i}>
              {it.icon && <Img className="feature-icon" src={it.icon} alt="" decorative ctx={ctx} lazy width={64} height={64} />}
              <h3>{inline(it.title, ctx, `t${i}`)}</h3>
              {md(it.body, ctx)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
