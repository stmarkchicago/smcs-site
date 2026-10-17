import type { BlockProps } from "./index";
import { Img, bgClass, cx, inline, isConfirm, md } from "~/lib/render";

/** Staff cards grouped by role: photograph, name, title and "View Biography ›". */
export function StaffGrid({ block, ctx }: BlockProps<"staff-grid">) {
  const f = block.fields;
  const groups: { name: string; items: typeof block.items }[] = [];
  for (const it of block.items) {
    const name = it.group ?? "";
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, items: [] }));
    g.items.push(it);
  }
  // Until the biographies exist, every "View Biography" link points at the open CONFIRM mark.
  const bioHref = (it: (typeof block.items)[number]) => {
    const url = it.bio_url ?? f.bio_placeholder_url;
    if (!url) return undefined;
    return isConfirm(url) ? `#confirm-${ctx.confirm(url.trim())}` : url;
  };
  return (
    <section className={cx("b-staff-grid section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        {(f.heading || f.intro) && (
          <div className="section-head section-intro">
            {f.heading && <h2 className="h2">{inline(f.heading, ctx, "h")}</h2>}
            {f.intro && <div className="intro">{md(f.intro, ctx)}</div>}
          </div>
        )}
        {groups.map((g, gi) => (
          <div className="staff-group" key={gi}>
            {g.name && <h3>{inline(g.name, ctx, `g${gi}`)}</h3>}
            <ul className="staff">
              {g.items.map((it, i) => {
                const href = bioHref(it);
                return (
                  <li className="staff-card" key={i}>
                    {it.photo && <Img src={it.photo} alt={it.alt ?? `Portrait of ${it.name}.`} ctx={ctx} lazy />}
                    <div className="who">
                      <p className="name">{inline(it.name, ctx, `n${gi}-${i}`)}</p>
                      <p className="role">{inline(it.role, ctx, `r${gi}-${i}`)}</p>
                      {href && (
                        <a className="staff-bio-link" href={href}>
                          View Biography ›
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
