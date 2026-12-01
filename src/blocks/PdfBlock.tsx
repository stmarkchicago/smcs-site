import { useEffect, useRef, useState } from 'react';
import type { PdfConfig } from '../lib/blockTypes';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

// Shows every page of a PDF right on the page, drawn with PDF.js so it looks
// the same on iPhone, Android and computers (iPhone Safari won't scroll through
// a PDF placed in a frame). Pages are drawn as they come near the screen and
// cleared once far away, so long PDFs don't run a phone out of memory.

// PDF.js is large, so it only loads on pages that have a PDF section.
// The "legacy" build also works on older iPhones.
let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;
function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
    ]).then(([lib, worker]) => {
      lib.GlobalWorkerOptions.workerSrc = worker.default;
      return lib as unknown as typeof import('pdfjs-dist');
    });
  }
  return pdfjsPromise;
}

// Uploaded PDFs live in Azure storage. They are read through this site's own
// /api/pdf address so the browser allows PDF.js to load them.
const UPLOADED_PDF = /^https:\/\/[a-z0-9]+\.blob\.core\.windows\.net\/media\/([A-Za-z0-9-]+\.pdf)(?:\?.*)?$/i;

export function pdfLinks(url: string, title?: string) {
  const m = url.trim().match(UPLOADED_PDF);
  if (!m) return { view: url, open: url, download: url };
  const base = `/api/pdf/${m[1]}`;
  const as = title?.trim() ? `&as=${encodeURIComponent(title.trim())}` : '';
  return { view: base, open: base, download: `${base}?download=1${as}` };
}

// iPhones refuse to draw very large canvases, so each page is kept under this many pixels.
const MAX_CANVAS_PIXELS = 4_000_000;

function PdfPage({ doc, pageNumber, ratio, width, total }: { doc: PDFDocumentProxy; pageNumber: number; ratio: number; width: number; total: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: '1200px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!near || width <= 0) {
      // Release the page's memory while it's far off screen.
      canvas.width = 0;
      canvas.height = 0;
      return;
    }
    let task: RenderTask | null = null;
    let cancelled = false;
    (async () => {
      const page = await doc.getPage(pageNumber);
      if (cancelled) return;
      const base = page.getViewport({ scale: 1 });
      let scale = (width / base.width) * Math.min(window.devicePixelRatio || 1, 2);
      const pixels = base.width * base.height * scale * scale;
      if (pixels > MAX_CANVAS_PIXELS) scale *= Math.sqrt(MAX_CANVAS_PIXELS / pixels);
      const viewport = page.getViewport({ scale });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      task = page.render({ canvasContext: ctx, viewport });
      await task.promise.catch(() => { /* cancelled when scrolled away or resized */ });
    })();
    return () => { cancelled = true; task?.cancel(); };
  }, [doc, pageNumber, near, width]);

  return (
    <div ref={boxRef} className="pdf-page" style={{ aspectRatio: String(ratio) }}>
      <canvas ref={canvasRef} role="img" aria-label={`Page ${pageNumber} of ${total}`} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}

export default function PdfBlock({ config }: { config: PdfConfig }) {
  const url = config.url?.trim();
  const links = url ? pdfLinks(url, config.title) : null;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [ratios, setRatios] = useState<number[]>([]);
  const [error, setError] = useState(false);
  const [width, setWidth] = useState(0);

  // Load the file and learn each page's shape, so space is held for every page up front.
  useEffect(() => {
    if (!links) return;
    let cancelled = false;
    let loaded: PDFDocumentProxy | null = null;
    setDoc(null); setRatios([]); setError(false);
    loadPdfjs()
      .then((pdfjs) => pdfjs.getDocument({ url: links.view, isEvalSupported: false }).promise)
      .then(async (d) => {
        loaded = d;
        if (cancelled) { d.destroy(); return; }
        const shapes: number[] = [];
        for (let i = 1; i <= d.numPages; i++) {
          const vp = (await d.getPage(i)).getViewport({ scale: 1 });
          shapes.push(vp.width / vp.height);
        }
        if (cancelled) return;
        setRatios(shapes);
        setDoc(d);
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; loaded?.destroy(); };
  }, [links?.view]);

  // Redraw pages at the right sharpness when the screen width changes (e.g. turning a phone).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setWidth((cur) => {
      const w = Math.round(el.clientWidth);
      return Math.abs(w - cur) > 8 ? w : cur;
    });
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [!!links]);

  if (!links) return null;
  const showDownload = config.showDownload !== false;
  const showOpen = config.showOpen !== false;

  return (
    <section className="pdf-block">
      {config.heading && <h2 className="block-heading">{config.heading}</h2>}
      {(showDownload || showOpen) && (
        <div className="pdf-actions">
          {showDownload && <a className="cta-label cta-primary" href={links.download} download>Download</a>}
          {showOpen && <a className="cta-label cta-outline" href={links.open} target="_blank" rel="noopener noreferrer">Open full screen</a>}
        </div>
      )}
      <div ref={wrapRef} className="pdf-pages">
        {error && (
          <p className="pdf-status">This document couldn't be shown here. Use <strong>Download</strong> or <strong>Open full screen</strong> to view it.</p>
        )}
        {!error && !doc && <p className="pdf-status">Loading document…</p>}
        {doc && ratios.map((r, i) => (
          <PdfPage key={i} doc={doc} pageNumber={i + 1} ratio={r} width={width} total={ratios.length} />
        ))}
      </div>
    </section>
  );
}
