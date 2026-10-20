import type { BlockProps } from "./index";
import { SectionHead, bgClass, cx, inline, md } from "~/lib/render";

/** A pipe table as the content files write it: header row, separator, body rows. */
export function parseTable(text: string): { head: string[]; rows: string[][] } {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("|"));
  const cells = (l: string) =>
    l
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.trim());
  const head = cells(lines[0] ?? "");
  const rows = lines.slice(1).filter((l) => !/^\|\s*-{2,}/.test(l)).map(cells);
  return { head, rows };
}

/** A framed table between crimson rules, with an optional note; background dhb makes it a statement band. */
export function TableBand({ block, ctx }: BlockProps<"table-band">) {
  const f = block.fields;
  const { head, rows } = parseTable(f.table);
  return (
    <section className={cx("b-table-band section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} intro={f.intro} ctx={ctx} />
        <div className="table-frame stack">
          <table>
            <thead>
              <tr>
                {head.map((h, i) => (
                  <th scope="col" key={i}>
                    {inline(h, ctx, `th${i}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td data-label={head[j]} key={j}>
                      {inline(c, ctx, `td${i}-${j}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {f.note && <div className="table-note">{md(f.note, ctx)}</div>}
      </div>
    </section>
  );
}
