import type { BlockProps } from "./index";
import { SectionHead, bgClass, cx, inline } from "~/lib/render";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = [
  ["Sunday", "Sun"],
  ["Monday", "Mon"],
  ["Tuesday", "Tue"],
  ["Wednesday", "Wed"],
  ["Thursday", "Thu"],
  ["Friday", "Fri"],
  ["Saturday", "Sat"],
];

/** A month grid with marked days; the names move to a list below 600px. */
export function Calendar({ block, n, ctx }: BlockProps<"calendar">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  const [y, m] = (f.month || "2027-01").split("-").map(Number);
  const monthName = `${MONTHS[m - 1]} ${y}`;
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const events = new Map(block.items.map((it) => [Number(it.day), it.label ?? ""]));
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return (
    <section className={cx("b-calendar section", bgClass(f.background))} id={f.id || undefined} aria-labelledby={hid}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} headingId={hid} intro={f.intro} ctx={ctx} />
        <div className="cal">
          <div className="cal-head">
            <button type="button" className="cal-nav" aria-label="Previous month">
              <span aria-hidden="true">‹</span>
            </button>
            <p className="cal-month">{monthName}</p>
            <button type="button" className="cal-nav" aria-label="Next month">
              <span aria-hidden="true">›</span>
            </button>
          </div>
          <table className="cal-grid">
            <caption className="visually-hidden">{monthName}</caption>
            <thead>
              <tr>
                {DAYS.map(([full, short]) => (
                  <th scope="col" key={short}>
                    <abbr title={full}>{short}</abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((w, wi) => (
                <tr key={wi}>
                  {w.map((d, di) =>
                    d === null ? (
                      <td className="is-blank" key={di}></td>
                    ) : (
                      <td className={events.has(d) ? "has-event" : ""} key={di}>
                        <span className="cal-day">{d}</span>
                        {events.has(d) && <span className="cal-event">{inline(events.get(d)!, ctx, `e${d}`)}</span>}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <ol className="cal-list" aria-hidden="true">
            {block.items.map((it, i) => (
              <li key={i}>
                <b>{`${it.day} ${MONTHS[m - 1]}`}</b>
                {inline(` ${it.label ?? ""}`, ctx, `cl${i}`)}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
