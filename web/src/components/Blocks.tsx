import type { Block } from "@/lib/types";
import type { ReactNode } from "react";

/** Renders Strapi "blocks" rich text (paragraphs, headings, lists, quotes, links). */
function Inline({ node }: { node: Block }): ReactNode {
  if (node.type === "text") {
    let el: ReactNode = node.text;
    if (node.bold) el = <strong>{el}</strong>;
    if (node.italic) el = <em>{el}</em>;
    if (node.underline) el = <u>{el}</u>;
    return el;
  }
  if (node.type === "link") {
    const external = /^https?:/.test(node.url || "");
    return <a href={node.url} {...(external ? { rel: "noopener noreferrer", target: "_blank" } : {})}>{node.children?.map((c, i) => <Inline key={i} node={c} />)}</a>;
  }
  return node.children?.map((c, i) => <Inline key={i} node={c} />) ?? null;
}

export default function Blocks({ blocks, className = "prose-cms" }: { blocks?: Block[] | null; className?: string }) {
  if (!blocks?.length) return null;
  const kids = (b: Block) => b.children?.map((c, i) => <Inline key={i} node={c} />);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "heading": {
            const H = (`h${Math.min(Math.max(b.level || 2, 2), 4)}`) as "h2" | "h3" | "h4";
            return <H key={i}>{kids(b)}</H>;
          }
          case "list": {
            const L = b.format === "ordered" ? "ol" : "ul";
            return <L key={i}>{b.children?.map((li, j) => <li key={j}>{kids(li)}</li>)}</L>;
          }
          case "quote":
            return <blockquote key={i}>{kids(b)}</blockquote>;
          default:
            return <p key={i}>{kids(b)}</p>;
        }
      })}
    </div>
  );
}

/** Minimal markdown for FAQ answers (paragraphs + **bold**). */
export function SimpleMarkdown({ text }: { text?: string | null }) {
  if (!text) return null;
  return (
    <div className="prose-cms">
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i}>{para.split(/(\*\*[^*]+\*\*)/).map((part, j) => (part.startsWith("**") ? <strong key={j}>{part.slice(2, -2)}</strong> : part))}</p>
      ))}
    </div>
  );
}
