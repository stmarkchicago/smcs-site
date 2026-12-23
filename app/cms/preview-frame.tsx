import { useEffect, useRef, useState } from "react";

const DESKTOP_WIDTH = 1280;
const PHONE_WIDTH = 390;

/**
 * A frame of the draft (the page, or one block alone) beside an editor, at desktop width scaled to fit
 * or at phone width. Given a form, it follows the form: every change (debounced) posts the form to
 * /api/preview-block, which renders the block with the public renderer; the frame swaps the block in
 * and outlines the element that renders the field with focus. Nothing is saved.
 */
export function PreviewFrame({ src, slug, index, formRef, label }: { src: string; slug: string; index?: number; formRef?: React.RefObject<HTMLFormElement | null>; label: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [status, setStatus] = useState(`Loading ${label}…`);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(800);

  // Fit the page width to the pane: a desktop page is scaled down, a phone page is shown at size.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const fit = () => {
      const s = device === "desktop" ? Math.min(1, view.clientWidth / DESKTOP_WIDTH) : 1;
      setScale(s);
      setHeight(view.clientHeight / s);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(view);
    return () => ro.disconnect();
  }, [device]);

  useEffect(() => {
    const frame = frameRef.current;
    const form = formRef?.current ?? null;
    if (!frame) return;
    const target = () => frame.contentWindow;
    let timer: number | undefined;
    let seq = 0;
    const onFocus = (e: Event) => {
      const t = e.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      if (!t || !("value" in t) || !t.name || t.tagName === "BUTTON") return;
      target()?.postMessage({ type: "smcs-focus", value: t.value }, location.origin);
    };
    const ready = () => {
      setStatus(form ? "Preview matches the draft" : "The draft as it stands");
      const active = document.activeElement;
      if (form && active && form.contains(active)) onFocus({ target: active } as unknown as Event);
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === "smcs-ready") ready();
    };
    window.addEventListener("message", onMessage);
    // The frame is served with the page, so it can finish loading, and say so, before this listener exists.
    try {
      const doc = frame.contentDocument;
      if (doc?.readyState === "complete" && doc.location.href !== "about:blank") ready();
    } catch {
      // not readable yet: the frame's own message will arrive
    }
    if (!form || index === undefined) return () => window.removeEventListener("message", onMessage);

    const send = async () => {
      const fd = new FormData(form);
      fd.set("slug", slug);
      fd.set("index", String(index));
      const my = ++seq;
      // The field with focus right now, so the frame outlines what it renders after the swap.
      const active = document.activeElement as HTMLInputElement | null;
      const focus = active && form.contains(active) && "value" in active && active.name ? active.value : "";
      setStatus("Updating…");
      try {
        const res = await fetch("/api/preview-block", { method: "POST", body: fd });
        const data = (await res.json()) as { html?: string; issues?: string[]; error?: string };
        if (my !== seq) return;
        if (data.html) {
          target()?.postMessage({ type: "smcs-block", html: data.html, focus }, location.origin);
          setStatus(data.issues?.length ? `Shown with ${data.issues.length} issue${data.issues.length === 1 ? "" : "s"}: ${data.issues[0]}` : "Preview matches the form");
        } else setStatus(data.error ?? "The preview could not be updated");
      } catch {
        if (my === seq) setStatus("The preview could not be updated");
      }
    };
    const onInput = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(send, 350);
    };
    const onBlur = () => target()?.postMessage({ type: "smcs-blur" }, location.origin);
    form.addEventListener("input", onInput);
    form.addEventListener("change", onInput);
    form.addEventListener("focusin", onFocus);
    form.addEventListener("focusout", onBlur);
    return () => {
      window.clearTimeout(timer);
      form.removeEventListener("input", onInput);
      form.removeEventListener("change", onInput);
      form.removeEventListener("focusin", onFocus);
      form.removeEventListener("focusout", onBlur);
      window.removeEventListener("message", onMessage);
    };
  }, [slug, index, formRef]);

  const width = device === "desktop" ? DESKTOP_WIDTH : PHONE_WIDTH;
  return (
    <aside className="live-pane" aria-label="Live preview">
      <div className="live-pane-head">
        <strong>Live preview</strong>
        <span className="status" data-live-status="">
          {status}
        </span>
        <span className="actions">
          <button type="button" className={device === "desktop" ? "small primary" : "small"} onClick={() => setDevice("desktop")}>
            Desktop
          </button>
          <button type="button" className={device === "phone" ? "small primary" : "small"} onClick={() => setDevice("phone")}>
            Phone
          </button>
        </span>
      </div>
      <div className={device === "phone" ? "live-view phone" : "live-view"} ref={viewRef}>
        <iframe ref={frameRef} title="Live preview of the draft page" src={src} style={{ width, height, transform: `scale(${scale})` }} />
      </div>
    </aside>
  );
}
