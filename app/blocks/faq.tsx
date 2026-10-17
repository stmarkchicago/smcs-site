import type { BlockProps } from "./index";
import { SectionHead, bgClass, cx, inline, md } from "~/lib/render";

const Chevron = () => (
  <svg className="chev" viewBox="0 0 10 10" aria-hidden="true">
    <path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

/** Grouped questions as native disclosure rows; they open without the script. */
export function Faq({ block, ctx }: BlockProps<"faq">) {
  const f = block.fields;
  const groups: { name: string; items: typeof block.items }[] = [];
  for (const it of block.items) {
    const name = it.group ?? "";
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, items: [] }));
    g.items.push(it);
  }
  return (
    <section className={cx("b-faq section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} ctx={ctx} />
        {groups.map((g, gi) => (
          <div className="faq-group" key={gi}>
            {g.name && <h3>{inline(g.name, ctx, `g${gi}`)}</h3>}
            {g.items.map((it, i) => (
              <details className="faq-item" key={i}>
                <summary>
                  {inline(it.question, ctx, `q${gi}-${i}`)}
                  <Chevron />
                </summary>
                <div className="faq-answer">{md(it.answer, ctx)}</div>
              </details>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
