import { describe, expect, it } from "vitest";
import { AuditError } from "../src/modules/audits/engine/audit-error.js";
import { crawlIsolated } from "../src/modules/audits/engine/crawl-isolated.js";
import { runInProcess, ProcessLimitError } from "../src/utils/runInProcess.js";

const PARSER = new URL("./helpers/parse-process.ts", import.meta.url);
/** Starting a process from source files takes a moment, more so on a busy computer. */
const PATIENT = { timeMs: 20_000, memoryMb: 256 };

describe("a process with limits", () => {
  it("returns what the process found", async () => {
    await expect(
      runInProcess(PARSER, "<title>Shop</title>", PATIENT),
    ).resolves.toMatchObject({ title: "Shop" });
  });

  it("stops a page that keeps the parser busy, while other work goes on", async () => {
    let otherWork = 0;
    const timer = setInterval(() => otherWork++, 50);
    try {
      await expect(
        // Within the size limit of a page. It would take minutes.
        runInProcess(PARSER, "<div>".repeat(400_000), {
          ...PATIENT,
          timeMs: 2_000,
        }),
      ).rejects.toThrow(ProcessLimitError);
    } finally {
      clearInterval(timer);
    }
    expect(otherWork).toBeGreaterThan(10);
  });

  it("stops a page that needs too much memory", async () => {
    await expect(
      runInProcess(PARSER, "<img>".repeat(400_000), {
        ...PATIENT,
        memoryMb: 64,
      }),
    ).rejects.toThrow(ProcessLimitError);
  });

  it("passes other errors on", async () => {
    await expect(
      runInProcess(new URL("./missing.ts", import.meta.url), "", PATIENT),
    ).rejects.not.toThrow(ProcessLimitError);
  });
});

it("still refuses private addresses, and says why", async () => {
  const visit = crawlIsolated("http://127.0.0.1/");
  await expect(visit).rejects.toThrow(AuditError);
  await expect(visit).rejects.toMatchObject({ isTemporary: false });
});
