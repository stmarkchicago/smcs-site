import type { BlockProps } from "./index";
import { Img, Prov, cx, inline } from "~/lib/render";

/** The closing band (directive Part 8 element 9): Come and See, Inquire · Visit · Apply,
 *  Tuition & Scholarships full width beneath. */
export function ClosingBand({ block, n, ctx }: BlockProps<"closing-band">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  return (
    <section className={cx("b-closing-band on-dark", f.photo && "has-photo")} aria-labelledby={hid}>
      {f.photo && (
        <div className="band-media">
          <Img src={f.photo} alt={f.alt ?? ""} ctx={ctx} lazy />
        </div>
      )}
      <div className="wrap" data-reveal="">
        <h2 id={hid}>{inline(f.heading, ctx, "h")}</h2>
        <p className="closing-text">{inline(f.text, ctx, "t")}</p>
        <div className="adm-grid">
          <a className="btn btn-inquire" href={f.inquire_url}>
            {f.inquire_label || "Inquire"}
          </a>
          <a className="btn btn-ivory" href={f.visit_url}>
            {f.visit_label || "Visit"}
          </a>
          <a className="btn btn-apply" href={f.apply_url}>
            {f.apply_label || "Apply"}
          </a>
          <a className="btn btn-tuition" href={f.tuition_url}>
            {f.tuition_label || "Tuition & Scholarships"}
          </a>
        </div>
      </div>
      {f.photo && <Prov caption={f.caption} ctx={ctx} />}
    </section>
  );
}
