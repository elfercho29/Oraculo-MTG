import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";

interface Props {
  role: "user" | "assistant";
  content: string;
}

const mdComponents: Components = {
  code({ children, className, ...rest }) {
    const isBlock = className?.includes("language-");
    if (isBlock) {
      return (
        <pre
          className="p-3 rounded-lg overflow-x-auto text-xs"
          style={{ backgroundColor: "#0f0f13", border: "1px solid var(--border)" }}
        >
          <code className={className} {...rest}>
            {children}
          </code>
        </pre>
      );
    }
    return (
      <code
        className="px-1 py-0.5 rounded text-xs"
        style={{ backgroundColor: "#0f0f13", color: "var(--gold-light)" }}
        {...rest}
      >
        {children}
      </code>
    );
  },
  strong({ children }) {
    return <strong style={{ color: "var(--gold-light)" }}>{children}</strong>;
  },
};

export default function ChatMessage({ role, content }: Props) {
  const isUser = role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm ${isUser ? "rounded-br-sm" : "rounded-bl-sm"}`}
        style={{
          backgroundColor: isUser ? "rgba(201,168,76,0.2)" : "var(--card-bg)",
          border: isUser ? "1px solid rgba(201,168,76,0.4)" : "1px solid var(--border)",
          color: "var(--foreground)",
        }}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{content}</p>
        ) : (
          <div style={{ color: "var(--foreground)" }}>
            <ReactMarkdown components={mdComponents}>{content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
