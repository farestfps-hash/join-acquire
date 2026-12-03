import { afterEach, describe, expect, it, vi } from "vitest";
import { deliverFile } from "./download";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });
function browser(touch: boolean, share?: () => Promise<void>) {
  const anchor = { href: "", download: "", click: vi.fn(), remove: vi.fn() };
  vi.stubGlobal("matchMedia", () => ({ matches: touch }));
  vi.stubGlobal("navigator", share ? { canShare: () => true, share } : {});
  vi.stubGlobal("document", { createElement: () => anchor, body: { appendChild: vi.fn() } });
  vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:test"), revokeObjectURL: vi.fn() });
  return anchor;
}
describe("PDF delivery", () => {
  it("downloads a PDF with its filename and delays URL cleanup", async () => {
    vi.useFakeTimers(); const anchor = browser(false);
    expect(await deliverFile(new Blob(["%PDF-1.7"], { type: "application/pdf" }), "CV_Student.pdf")).toBe(true);
    expect(anchor.download).toBe("CV_Student.pdf"); expect(anchor.click).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000); expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:test");
  });
  it("returns false on cancelled mobile sharing without downloading or suggesting draft cleanup", async () => {
    const anchor = browser(true, async () => { throw new DOMException("Cancelled", "AbortError"); });
    expect(await deliverFile(new Blob(["%PDF"], { type: "application/pdf" }), "CV.pdf")).toBe(false);
    expect(anchor.click).not.toHaveBeenCalled();
  });
  it("uses the native file share sheet when available", async () => {
    const share = vi.fn(async () => {}); const anchor = browser(true, share);
    expect(await deliverFile(new Blob(["%PDF"], { type: "application/pdf" }), "CV.pdf")).toBe(true);
    expect(share).toHaveBeenCalledOnce(); expect(anchor.click).not.toHaveBeenCalled();
    const payload = share.mock.calls[0]; expect(payload).toBeDefined();
  });
  it("falls back to download if file sharing fails for a reason other than cancellation", async () => {
    vi.useFakeTimers(); const anchor = browser(true, async () => { throw new DOMException("Unavailable", "NotAllowedError"); });
    expect(await deliverFile(new Blob(["%PDF"], { type: "application/pdf" }), "CV.pdf")).toBe(true);
    expect(anchor.click).toHaveBeenCalledOnce();
  });
});