"use client";

import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy, Image as ImageIcon, Maximize2, Terminal, X } from "lucide-react";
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
  if (raw === "fortigate" || raw === "fortios") return "FortiOS CLI";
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
  const [crossfading, setCrossfading] = useState(false);
  const rawCode = extractNodeText(children).replace(/\n$/, "");
  const langLabel = formatLanguageLabel(className);

  const handleCopy = () => {
    navigator.clipboard.writeText(rawCode);
    setCrossfading(true);
    setTimeout(() => {
      setCopied(true);
      setCrossfading(false);
    }, 90);
    notifyToast("Código copiado al portapapeles", "info", 1800);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-4 w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-slate-700/70 bg-[#03050a] shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-800/90 bg-[#0a101d] px-3.5 py-1.5 font-mono text-[10px]">
        <span className="inline-flex items-center gap-1.5 text-slate-400 uppercase tracking-wider">
          <Terminal className="h-3 w-3 text-signal" />
          {langLabel}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="no-print inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-[#05080f] px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:border-signal hover:text-signal transition-[color,border-color,transform] duration-150 ease-[var(--ease-out)]"
          title="Copiar bloque completo"
        >
          <span
            className={`inline-flex items-center gap-1 transition-[filter,opacity] duration-150 ${
              crossfading ? "blur-[1.5px] opacity-60" : "blur-0 opacity-100"
            }`}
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
          </span>
        </button>
      </div>
      <pre className="!my-0 !rounded-none !border-0 !bg-transparent px-4 py-3 overflow-x-auto">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

function IllustrationFigure({ src, alt }: { src?: string; alt?: string }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  if (!src) return null;

  return (
    <>
      <figure className="my-6 w-full max-w-full overflow-hidden rounded-2xl border border-slate-700/70 bg-[#040914] shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800/90 bg-[#0a101d] px-4 py-2 font-mono text-[10px]">
          <span className="inline-flex items-center gap-1.5 text-signal uppercase tracking-wider font-semibold">
            <ImageIcon className="h-3.5 w-3.5" />
            Ilustración Técnica
          </span>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="no-print inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-[#05080f] px-2.5 py-0.5 text-[10px] font-semibold text-slate-300 hover:border-signal hover:text-signal transition"
            title="Ampliar diagrama"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Ampliar</span>
          </button>
        </div>
        <div className="bg-[#060b16] p-3 sm:p-4 flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt || "Diagrama técnico"}
            loading="lazy"
            onClick={() => setExpanded(true)}
            className="w-full max-w-4xl h-auto rounded-xl border border-slate-800/70 cursor-zoom-in"
          />
        </div>
        {alt && (
          <figcaption className="border-t border-slate-800/80 bg-[#070c17] px-4 py-2.5 text-xs text-slate-300 leading-relaxed">
            {alt}
          </figcaption>
        )}
      </figure>

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt || "Ilustración técnica ampliada"}
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ns-modal-surface relative w-full max-w-6xl max-h-[92vh] overflow-auto rounded-2xl border border-slate-700 bg-[#050a14] p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 pb-3 mb-3 border-b border-slate-800">
              <span className="text-xs font-mono text-signal uppercase tracking-wider font-semibold">
                {alt || "Diagrama Técnico"}
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:border-signal hover:text-signal transition"
              >
                <X className="h-3.5 w-3.5" />
                Cerrar
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt || "Diagrama técnico"}
              className="w-full h-auto rounded-xl bg-[#060b16]"
            />
          </div>
        </div>
      )}
    </>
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
    <div className={`prose w-full min-w-0 max-w-full ${className}`}>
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
          p({ node, children }) {
            const hastChildren = (node as { children?: Array<{ type?: string; tagName?: string }> } | undefined)?.children;
            if (hastChildren && hastChildren.length === 1 && hastChildren[0]?.tagName === "img") {
              return <>{children}</>;
            }
            return <p>{children}</p>;
          },
          img({ src, alt }) {
            return <IllustrationFigure src={typeof src === "string" ? src : undefined} alt={alt} />;
          },
          table({ children }) {
            return (
              <div className="my-5 w-full max-w-full overflow-x-auto rounded-xl border border-slate-700/60 bg-[#050a14]/75 shadow-sm">
                <table>{children}</table>
              </div>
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
