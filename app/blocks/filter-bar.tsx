import type { BlockProps } from "./index";
import { bgClass, cx, inline } from "~/lib/render";

/** Filter labels, one active, hidden labels left out; it takes the ground of the block after it. */
export function FilterBar({ block, ctx, next, blocks }: BlockProps<"filter-bar">) {
  const f = block.fields;
  const nextBg = (next?.fields as { background?: string } | undefined)?.background;
  // The Gala label shows whenever the Gala block is in its announced state (directive §10.19).
  const announced = blocks.some((b) => b.type === "seasonal" && b.fields.state === "announced");
  const items = block.items.filter((it) => !it.hidden || announced);
  return (
    <nav className={cx("b-filter-bar", bgClass(nextBg))} aria-label={f.name || "Filter"}>
      <div className="wrap">
        <ul className="filters">
          {items.map((it, i) => (
            <li key={i}>
              <button type="button" className="filter" aria-pressed={it.active ? "true" : "false"}>
                {inline(it.label, ctx, `l${i}`)}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
