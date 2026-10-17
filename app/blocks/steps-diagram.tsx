import type { BlockProps } from "./index";
import { SectionHead, TextLink, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** Connected numbered steps (the application process, what to expect after an inquiry). */
export function StepsDiagram({ block, ctx }: BlockProps<"steps-diagram">) {
  const f = block.fields;
  return (
    <section className={cx("b-steps-diagram section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} intro={f.intro} ctx={ctx} />
        <ol className={`steps cols-${block.items.length}`}>
          {block.items.map((it, i) => (
            <li className="step" data-reveal="" style={stagger(i)} key={i}>
              <h3>{inline(it.title, ctx, `t${i}`)}</h3>
              {md(it.body, ctx)}
              {it.link_label && it.url && <TextLink href={it.url}>{inline(it.link_label, ctx, `l${i}`)}</TextLink>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
