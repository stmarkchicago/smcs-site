import type { BlockProps } from "./index";
import { bgClass, cx, inline, md } from "~/lib/render";

/** The frame for the FACTS inquiry form, with its caption. The form itself is on FACTS;
 *  the frame gives its address so the page reads fully without scripts. */
export function FormEmbed({ block, ctx }: BlockProps<"form-embed">) {
  const f = block.fields;
  const style = f.height ? ({ "--h": `${f.height}px` } as React.CSSProperties) : undefined;
  return (
    <section className={cx("b-form-embed section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        {f.heading && <h2 className="h2">{inline(f.heading, ctx, "h")}</h2>}
        <div className="form-frame" style={style}>
          <div>
            {f.frame_label && <p className="label">{inline(f.frame_label, ctx, "fl")}</p>}
            <p>{inline(f.frame_text, ctx, "ft")}</p>
            {f.url && (
              <p>
                {/* A new tab, so the school's site stays open behind the form (the Fathers, 23 December 2026). */}
                <a href={f.url} target="_blank" rel="noopener">
                  Open the form
                </a>
              </p>
            )}
          </div>
        </div>
        {f.caption && <div className="form-caption">{md(f.caption, ctx)}</div>}
      </div>
    </section>
  );
}
