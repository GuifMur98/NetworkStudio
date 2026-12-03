"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy, Terminal } from "lucide-react";
import { notifyToast } from "@/lib/toast";
import { slugifyHeading } from "@/lib/markdown-toc";

function extractNodeText(children: React.ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(extractNodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return extractNodeText(children.props.children);
  }
  return "";
}

function formatLanguageLabel(className?: string): string {
  if (!className) return "CLI / Terminal";
  const m = className.match(/language-([a-z0-9_-]+)/i);
  const raw = (m?.[1] || "").toLowerCase();
  if (!raw || raw === "text" || raw === "plaintext") return "CLI / Output";
  if (raw === "cisco" || raw === "ios") return "Cisco IOS";
  if (raw === "bash" || raw === "sh" || raw === "shell") return "Bash / Shell";
  if (raw === "powershell" || raw === "ps1") return "PowerShell";
  if (raw === "json") return "JSON";
  if (raw === "yaml" || raw === "yml") return "YAML";
  if (raw === "python" || raw === "py") return "Python";
  return raw.toUpperCase();
}

function CodeBlockFrame({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const rawCode = extractNodeText(children).replace(/\n$/, "");
  const langLabel = formatLanguageLabel(className);

  const handleCopy = () => {
    navigator.clipboard.writeText(rawCode);
    setCopied(true);
    notifyToast("Código copiado al portapapeles", "info", 1800);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-slate-700/70 bg-[#03050a] shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-800/90 bg-[#0a101d] px-3.5 py-1.5 font-mono text-[10px]">
        <span className="inline-flex items-center gap-1.5 text-slate-400 uppercase tracking-wider">
          <Terminal className="h-3 w-3 text-signal" />
          {langLabel}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="no-print inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-[#05080f] px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:border-signal hover:text-signal transition"
          title="Copiar bloque completo"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-300">Copiado</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>
      <pre className="!my-0 !rounded-none !border-0 !bg-transparent px-4 py-3 overflow-x-auto">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
  highlight?: boolean;
  className?: string;
}

export function MarkdownRenderer({
  content,
  highlight = false,
  className = "",
}: MarkdownRendererProps) {
  return (
    <div className={`prose max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={highlight ? [rehypeHighlight] : []}
        components={{
          h2({ children }) {
            const id = slugifyHeading(extractNodeText(children));
            return (
              <h2 id={id} className="scroll-mt-20">
                {children}
              </h2>
            );
          },
          h3({ children }) {
            const id = slugifyHeading(extractNodeText(children));
            return (
              <h3 id={id} className="scroll-mt-20">
                {children}
              </h3>
            );
          },
          pre({ children }) {
            if (React.isValidElement<{ className?: string; children?: React.ReactNode }>(children)) {
              return (
                <CodeBlockFrame className={children.props.className}>
                  {children.props.children}
                </CodeBlockFrame>
              );
            }
            return <CodeBlockFrame>{children}</CodeBlockFrame>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
