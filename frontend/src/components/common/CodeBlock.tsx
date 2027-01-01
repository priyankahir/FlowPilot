type CodeBlockProps = { label: string; children: string };

const CodeBlock = ({ label, children }: CodeBlockProps) => (
  <pre
    tabIndex={0}
    aria-label={label}
    className="mt-1 max-h-72 overflow-auto rounded-lg border border-(--border-default) bg-(--bg-muted) px-3.5 py-3 font-mono text-xs wrap-anywhere whitespace-pre-wrap"
  >
    {children}
  </pre>
);

export default CodeBlock;
