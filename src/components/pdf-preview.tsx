import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

// Imported only by the browser-only CV builder; no PDF parser enters SSR.
export function PDFPreview({ blob }: { blob: Blob }) {
  const container = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let dispose: (() => void) | undefined;
    setLoading(true); setFailed(false);
    const target = container.current;
    target?.replaceChildren();
    async function render() {
      const [pdfjs, worker, bytes] = await Promise.all([
        import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url"), blob.arrayBuffer(),
      ]);
      if (!active || !target) return;
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      const task = pdfjs.getDocument({ data: new Uint8Array(bytes) });
      dispose = () => { void task.destroy(); };
      const document = await task.promise;
      for (let number = 1; number <= document.numPages && active; number++) {
        const page = await document.getPage(number);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = window.document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        canvas.className = "mb-3 block h-auto w-full last:mb-0";
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `CV PDF page ${number} of ${document.numPages}`);
        await page.render({ canvas, viewport }).promise;
        if (active) target.appendChild(canvas);
      }
      if (active) setLoading(false);
    }
    void render().catch(() => { if (active) { setLoading(false); setFailed(true); } });
    return () => { active = false; dispose?.(); target?.replaceChildren(); };
  }, [blob]);
  return <div className="relative h-full w-full overflow-auto" aria-label="CV PDF preview">
    <div ref={container} />
    {loading && <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background/90 text-sm"><Loader2 className="size-5 animate-spin" /> Preparing preview…</div>}
    {failed && <p role="status" className="p-4 text-sm text-muted-foreground">Preview unavailable. You can still download your PDF.</p>}
  </div>;
}