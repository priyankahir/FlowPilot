export type Block =
  | { type: "paragraph"; text: string }
  | { type: "code"; text: string }
  | { type: "list"; start: number | null; items: string[] };

const FENCE = /^\s*```/;
const LIST_ITEM = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/;

/**
 * Splits the little Markdown that the AI is told to write: paragraphs, lists and code
 * blocks. Everything else stays as it is. It also works while the text is still growing.
 */
export function parseAnswer(answer: string): Block[] {
  const blocks: Block[] = [];
  let isCode = false;
  let isNewBlock = true;

  for (const line of answer.split("\n")) {
    const last = blocks.at(-1);

    if (FENCE.test(line)) {
      isCode = !isCode;
      isNewBlock = true;
      if (isCode) blocks.push({ type: "code", text: "" });
      continue;
    }
    if (isCode && last?.type === "code") {
      last.text += last.text ? `\n${line}` : line;
      continue;
    }
    if (!line.trim()) {
      isNewBlock = true;
      continue;
    }

    const [isItem, number, text = ""] = LIST_ITEM.exec(line) ?? [];
    if (isItem) {
      // An empty line between two items does not end the list.
      const isSameList =
        last?.type === "list" && (last.start === null) === !number;
      if (isSameList) last.items.push(text);
      else {
        const start = number ? Number(number) : null;
        blocks.push({ type: "list", start, items: [text] });
      }
    } else if (!isNewBlock && last?.type === "list") {
      last.items.push(`${last.items.pop() ?? ""} ${line.trim()}`);
    } else if (!isNewBlock && last?.type === "paragraph") {
      last.text += `\n${line}`;
    } else {
      blocks.push({ type: "paragraph", text: line });
    }
    isNewBlock = false;
  }
  return blocks;
}

export type Part = { type: "text" | "bold" | "code"; text: string };

/** The end of the text also closes a part, because the rest of it may still be missing. */
const PART = /\*\*(.+?)(?:\*\*|$)|`([^`]+)(?:`|$)/g;

export function parseParts(text: string): Part[] {
  const parts: Part[] = [];
  let end = 0;
  for (const match of text.matchAll(PART)) {
    const [whole, bold, code] = match;
    parts.push({ type: "text", text: text.slice(end, match.index) });
    parts.push(
      bold ? { type: "bold", text: bold } : { type: "code", text: code ?? "" },
    );
    end = match.index + whole.length;
  }
  parts.push({ type: "text", text: text.slice(end) });
  return parts.filter((part) => part.text);
}
