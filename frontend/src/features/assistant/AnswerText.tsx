import CodeBlock from "@/components/common/CodeBlock";
import CopyButton from "@/components/common/CopyButton";
import { parseAnswer, parseParts, type Block } from "./parseAnswer";

const Inline = ({ children }: { children: string }) =>
  parseParts(children).map(({ type, text }, index) => {
    if (type === "bold") {
      return (
        <strong key={index} className="font-semibold">
          <Inline>{text}</Inline>
        </strong>
      );
    }
    return type === "code" ? (
      <code
        key={index}
        className="rounded-sm bg-(--bg-muted) px-1 py-0.5 font-mono text-xs"
      >
        {text}
      </code>
    ) : (
      text
    );
  });

const AnswerBlock = ({ block }: { block: Block }) => {
  if (block.type === "code") {
    return (
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-(--text-secondary)">
            Ready to use
          </p>
          <CopyButton text={block.text} label="Copy this text" />
        </div>
        <CodeBlock label="Text to copy">{block.text}</CodeBlock>
      </div>
    );
  }
  if (block.type === "paragraph") {
    return (
      <p className="whitespace-pre-line">
        <Inline>{block.text}</Inline>
      </p>
    );
  }
  const items = block.items.map((item, index) => (
    <li key={index}>
      <Inline>{item}</Inline>
    </li>
  ));
  return block.start === null ? (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-(--text-muted)">
      {items}
    </ul>
  ) : (
    <ol
      start={block.start}
      className="list-decimal space-y-1.5 pl-5 marker:text-(--text-secondary)"
    >
      {items}
    </ol>
  );
};

/** Written by an AI that has read texts of strangers, so it is only ever shown as text. */
const AnswerText = ({ children }: { children: string }) => (
  <div className="space-y-3 wrap-anywhere">
    {parseAnswer(children).map((block, index) => (
      <AnswerBlock key={index} block={block} />
    ))}
  </div>
);

export default AnswerText;
