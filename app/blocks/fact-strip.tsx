import type { BlockProps } from "./index";
import { SectionHead, bgClass, cx, inline } from "~/lib/render";

/** A label-and-value strip (At a Glance, the contact block). */
export function FactStrip({ block, ctx }: BlockProps<"fact-strip">) {
  const f = block.fields;
  return (
    <section className={cx("b-fact-strip section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} intro={f.intro} ctx={ctx} />
        <ul className={`facts cols-${block.items.length}`}>
          {block.items.map((it, i) => (
            <li className="fact" key={i}>
              <span className="label">{inline(it.label, ctx, `l${i}`)}</span>
              <span className="value">{inline(it.value, ctx, `v${i}`)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
