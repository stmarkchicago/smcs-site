import type { BlockProps } from "./index";
import { Img, bgClass, cx, inline, linkHref, md, onlyHiddenMarks } from "~/lib/render";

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
  const bioLabel = f.bio_label || "View Biography ›";
  // A person without a biography links to the placeholder address when the block has one (in the mockups, the open CONFIRM mark).
  // Text that is only a hidden CONFIRM mark draws nothing: no empty introduction, no biography that opens on nothing.
  const shown = (text: string | undefined) => (text && !onlyHiddenMarks(text, ctx) ? text : undefined);
  const intro = shown(f.intro);
  const bioHref = (it: (typeof block.items)[number]) => linkHref(it.bio_url ?? f.bio_placeholder_url, ctx);
  return (
    <section className={cx("b-staff-grid section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        {(f.heading || intro) && (
          <div className="section-head section-intro">
            {f.heading && <h2 className="h2">{inline(f.heading, ctx, "h")}</h2>}
            {intro && <div className="intro">{md(intro, ctx)}</div>}
          </div>
        )}
        {groups.map((g, gi) => (
          <div className="staff-group" key={gi}>
            {g.name && <h3>{inline(g.name, ctx, `g${gi}`)}</h3>}
            <ul className="staff">
              {g.items.map((it, i) => {
                const href = bioHref(it);
                const bio = shown(it.bio);
                return (
                  <li className="staff-card" key={i}>
                    {it.photo && <Img src={it.photo} alt={it.alt ?? `Portrait of ${it.name}.`} ctx={ctx} lazy />}
                    <div className="who">
                      <p className="name">{inline(it.name, ctx, `n${gi}-${i}`)}</p>
                      <p className="role">{inline(it.role, ctx, `r${gi}-${i}`)}</p>
                      {bio ? (
                        // A biography opens in place: a native disclosure, no script (block inventory, staff-grid).
                        <details className="staff-bio">
                          <summary>{bioLabel}</summary>
                          <div className="bio-text">{md(bio, ctx)}</div>
                        </details>
                      ) : (
                        href && (
                          <a className="staff-bio-link" href={href}>
                            {bioLabel}
                          </a>
                        )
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
