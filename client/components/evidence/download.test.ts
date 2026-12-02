import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadText } from "@/lib/download";

function mockDownload(click = vi.fn()) {
  const anchor = {
    href: "",
    download: "",
    style: { display: "" },
    click,
    remove: vi.fn(),
  };
  const appendChild = vi.fn();
  const revokeObjectURL = vi.fn();
  const createObjectURL = vi.fn(() => "blob:local-download");
  vi.stubGlobal("document", {
    createElement: vi.fn(() => anchor),
    body: { appendChild },
  });
  vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
  vi.stubGlobal("window", { setTimeout });
  return { anchor, appendChild, revokeObjectURL, createObjectURL };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("local download lifecycle", () => {
  it("attaches and removes the download anchor, then revokes the URL after consumption", () => {
    vi.useFakeTimers();
    const mock = mockDownload();
    downloadText("aggregate only", "analysis.json", "application/json");
    expect(mock.appendChild).toHaveBeenCalledWith(mock.anchor);
    expect(mock.anchor.download).toBe("analysis.json");
    expect(mock.anchor.click).toHaveBeenCalledOnce();
    expect(mock.anchor.remove).toHaveBeenCalledOnce();
    expect(mock.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(mock.revokeObjectURL).toHaveBeenCalledWith("blob:local-download");
  });

  it("cleans up even when the browser rejects the click", () => {
    vi.useFakeTimers();
    const mock = mockDownload(
      vi.fn(() => {
        throw new Error("download blocked");
      }),
    );
    expect(() => downloadText("text", "reference.csv", "text/csv")).toThrow(
      /blocked/,
    );
    expect(mock.anchor.remove).toHaveBeenCalledOnce();
    vi.runAllTimers();
    expect(mock.revokeObjectURL).toHaveBeenCalledOnce();
  });
});
