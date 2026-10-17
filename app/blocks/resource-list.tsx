import type { BlockProps } from "./index";
import { SectionHead, bgClass, cx, inline } from "~/lib/render";

/** Grouped rows of documents and links (the school forms). */
export function ResourceList({ block, ctx }: BlockProps<"resource-list">) {
  const f = block.fields;
  const groups: { name: string; items: typeof block.items }[] = [];
  for (const it of block.items) {
    const name = it.group ?? "";
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, items: [] }));
    g.items.push(it);
  }
  return (
    <section className={cx("b-resource-list section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} intro={f.intro} ctx={ctx} />
        {groups.map((g, gi) => (
          <div className="resource-group" key={gi}>
            {g.name && <h3>{inline(g.name, ctx, `g${gi}`)}</h3>}
            <ul className="resources">
              {g.items.map((it, i) => (
                <li className="resource" key={i}>
                  <div className="resource-text">
                    <p className="resource-name">{inline(it.name, ctx, `n${gi}-${i}`)}</p>
                    {it.note && <p className="resource-note">{inline(it.note, ctx, `nt${gi}-${i}`)}</p>}
                  </div>
                  {it.url && (
                    <a className="resource-link" href={it.url}>
                      {it.link_label || "Open"}
                      <span className="arr" aria-hidden="true">
                        →
                      </span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
