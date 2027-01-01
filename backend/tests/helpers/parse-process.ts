import { parsePage } from "../../src/modules/audits/engine/parse-page.js";

process.once("message", (html: string) => {
  process.send?.(parsePage(Buffer.from(html)));
});
