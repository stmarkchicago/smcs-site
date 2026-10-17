import type { BlockProps } from "./index";
import { bgClass, cx, inline, md, stagger } from "~/lib/render";

/** The two-column opening block: eyebrow and statement on the left, the body with its drop cap
 *  on the right, up to two buttons (directive Part 8 element 3). */
export function Mission({ block, n, ctx }: BlockProps<"mission">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  const buttons = [1, 2]
    .map((i) => ({
      label: f[`button${i}_label` as "button1_label"],
      url: f[`button${i}_url` as "button1_url"],
      style: f[`button${i}_style` as "button1_style"] ?? "outline-dhb",
    }))
    .filter((b) => b.label && b.url);
  return (
    <section className={cx("b-mission section", bgClass(f.background))} id={f.id || undefined} aria-labelledby={hid}>
      <div className="wrap mission-grid">
        <div className="mission-lead" data-reveal="">
          <h2 className="eyebrow" id={hid}>
            {inline(f.eyebrow, ctx, "eb")}
          </h2>
          <p className="statement">{inline(f.statement, ctx, "st")}</p>
        </div>
        <div className="mission-body" data-reveal="" style={stagger(1)}>
          {md(f.body, ctx, { dropcap: f.dropcap ?? true })}
          {buttons.length > 0 && (
            <p className="btn-row">
              {buttons.map((b) => (
                <a className={`btn btn-${b.style}`} href={b.url} key={b.url}>
                  {b.label}
                </a>
              ))}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
