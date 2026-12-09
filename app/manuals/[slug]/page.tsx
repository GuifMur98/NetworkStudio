import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, ArrowLeft, ArrowRight, FileText } from "lucide-react";
import { getManual, getAllManuals } from "@/lib/content";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { LessonOutlineClient } from "@/components/LessonOutlineClient";
import { extractMarkdownHeadings } from "@/lib/markdown-toc";

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function ManualDetailPage({ params }: Props) {
  const { slug } = await params;
  const manual = getManual(slug);
  if (!manual) notFound();

  const allManuals = getAllManuals();
  const currentIdx = allManuals.findIndex((m) => m.slug === slug);
  const prevManual = currentIdx > 0 ? allManuals[currentIdx - 1] : null;
  const nextManual =
    currentIdx >= 0 && currentIdx < allManuals.length - 1 ? allManuals[currentIdx + 1] : null;
  const relatedManuals = allManuals
    .filter((m) => m.slug !== slug && m.category === manual.category)
    .slice(0, 3);
  const fallbackRelated =
    relatedManuals.length > 0
      ? relatedManuals
      : allManuals.filter((m) => m.slug !== slug).slice(0, 3);
  const headings = extractMarkdownHeadings(manual.content);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Back button */}
      <div className="flex items-center justify-between">
        <Link
          href="/manuals"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-signal transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a la Biblioteca ({allManuals.length} manuales)
        </Link>

        <span className="font-mono text-[11px] text-slate-500">
          Manual {currentIdx + 1} de {allManuals.length}
        </span>
      </div>

      {/* Manual Header */}
      <div className="noc-panel rounded-2xl p-6 sm:p-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="rounded bg-signal/15 px-2.5 py-0.5 text-signal font-bold">
            {manual.category}
          </span>
          <span className="flex items-center gap-1 text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            {manual.readTimeMinutes} min de lectura
          </span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
          {manual.title}
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">{manual.description}</p>
      </div>

      {/* Markdown Content + TOC */}
      <div
        className={`grid grid-cols-1 gap-6 items-start ${
          headings.length > 0 ? "xl:grid-cols-[minmax(0,1fr)_16rem]" : ""
        }`}
      >
        <article className="noc-panel rounded-2xl p-6 sm:p-8 min-w-0 w-full overflow-hidden">
          <MarkdownRenderer content={manual.content} highlight />
        </article>
        <LessonOutlineClient headings={headings} title="Contenido del Manual" />
      </div>

      {/* Prev / Next Navigation */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs">
        {prevManual ? (
          <Link
            href={`/manuals/${prevManual.slug}`}
            className="noc-panel flex items-center gap-2 rounded-xl px-4 py-3 text-slate-300 hover:border-signal hover:text-white transition w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <div className="text-left min-w-0">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Manual Anterior</div>
              <div className="font-semibold line-clamp-1">{prevManual.title}</div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextManual && (
          <Link
            href={`/manuals/${nextManual.slug}`}
            className="noc-panel flex items-center gap-2 rounded-xl px-4 py-3 text-slate-300 hover:border-signal hover:text-white transition w-full sm:w-auto justify-end text-right"
          >
            <div className="text-right min-w-0">
              <div className="text-[10px] text-slate-500 uppercase font-mono">Siguiente Manual</div>
              <div className="font-semibold line-clamp-1">{nextManual.title}</div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </div>

      {/* Related Manuals */}
      <div className="border-t border-slate-800/80 pt-6 space-y-4">
        <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
          <FileText className="h-4 w-4 text-signal" />
          Manuales Relacionados
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {fallbackRelated.map((om) => (
            <Link
              key={om.slug}
              href={`/manuals/${om.slug}`}
              className="noc-panel rounded-xl p-4 hover:border-signal/40 transition group"
            >
              <div className="text-[11px] font-mono text-signal">{om.category}</div>
              <div className="text-xs font-semibold text-slate-200 group-hover:text-white line-clamp-2 mt-1">
                {om.title}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
