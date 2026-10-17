import type { BlockProps } from "./index";
import { bgClass, cx, md } from "~/lib/render";

/** Long text with headings in one reading column (the Privacy Policy). */
export function Document({ block, ctx }: BlockProps<"document">) {
  const f = block.fields;
  return (
    <section className={cx("b-document section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <div className="document-body">{md(f.body, ctx, { dropcap: f.dropcap })}</div>
      </div>
    </section>
  );
}
