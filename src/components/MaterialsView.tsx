import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  Download,
  FileText,
  Library,
  Search,
} from 'lucide-react';
import { MATERIALS, PDF_ATTACHMENTS } from '../data';
import type { UserProfile } from '../types';
import { RichTextView } from './RichTextView';

interface MaterialsViewProps {
  profile: UserProfile;
  readingFontSize: 'normal' | 'large';
  onToggleBookmark: (materialId: string) => void;
}

export function MaterialsView({
  profile,
  readingFontSize,
  onToggleBookmark,
}: MaterialsViewProps) {
  const [activeTab, setActiveTab] = useState<'guides' | 'pdfs'>('guides');
  const [selectedId, setSelectedId] = useState<string>(MATERIALS[0].id);
  const [selectedPdfId, setSelectedPdfId] = useState<string>(PDF_ATTACHMENTS[0].id);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyBookmarked, setOnlyBookmarked] = useState<boolean>(false);

  const selectedGuide = useMemo(
    () => MATERIALS.find((m) => m.id === selectedId) ?? MATERIALS[0],
    [selectedId],
  );

  const selectedPdf = useMemo(
    () => PDF_ATTACHMENTS.find((p) => p.id === selectedPdfId) ?? PDF_ATTACHMENTS[0],
    [selectedPdfId],
  );

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MATERIALS.filter((m) => {
      if (onlyBookmarked && !profile.bookmarkedMaterialIds.includes(m.id)) {
        return false;
      }
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.sections.some(
          (s) =>
            s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q),
        )
      );
    });
  }, [searchQuery, onlyBookmarked, profile.bookmarkedMaterialIds]);

  const visibleSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return selectedGuide.sections;
    const matched = selectedGuide.sections.filter(
      (s) => s.title.toLowerCase().includes(q) || s.content.toLowerCase().includes(q),
    );
    return matched.length > 0 ? matched : selectedGuide.sections;
  }, [selectedGuide, searchQuery]);

  const isBookmarked = profile.bookmarkedMaterialIds.includes(selectedGuide.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Pełne materiały CKZ
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Kompletne opracowania wszystkich działów tematycznych oraz załączone arkusze i infografiki PDF.
          </p>
        </div>

        {/* Mode switch: Kompendia vs Dokumenty PDF */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setActiveTab('guides')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'guides'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Library className="h-3.5 w-3.5" />
            Kompendia CKZ ({MATERIALS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pdfs')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === 'pdfs'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Arkusze i infografika PDF ({PDF_ATTACHMENTS.length})
          </button>
        </div>
      </div>

      {activeTab === 'guides' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column: Search + 9 CKZ topics */}
          <aside className="space-y-3 lg:col-span-4 xl:col-span-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800/90 dark:bg-slate-900/75 lg:sticky lg:top-20">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Szukaj hasła w materiałach..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
                />
              </div>

              <label className="mt-2.5 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyBookmarked}
                  onChange={(e) => setOnlyBookmarked(e.target.checked)}
                  className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                />
                Pokaż tylko zapisane zakładki
              </label>

              <div className="mt-3 space-y-1">
                {filteredGuides.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Brak materiałów spełniających kryteria wyszukiwania.
                  </p>
                ) : (
                  filteredGuides.map((mat) => {
                    const active = mat.id === selectedGuide.id;
                    const saved = profile.bookmarkedMaterialIds.includes(mat.id);
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => setSelectedId(mat.id)}
                        className={`w-full rounded-lg px-3 py-2.5 text-left transition cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 text-slate-950 ring-1 ring-amber-500/40 dark:text-white'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            {mat.moduleCode}
                          </span>
                          {saved && <BookmarkCheck className="h-3.5 w-3.5 text-amber-500" />}
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {mat.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {mat.sectionCount} rozdziałów • ok. {mat.estimatedMinutes} min
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </aside>

          {/* Right column: Compendium reader + TOC */}
          <section className="space-y-4 lg:col-span-8 xl:col-span-9">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
              <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                      {selectedGuide.moduleCode}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {selectedGuide.estimatedMinutes} min czytania
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                    CKZ: {selectedGuide.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {selectedGuide.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(selectedGuide.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition shrink-0 cursor-pointer ${
                    isBookmarked
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {isBookmarked ? (
                    <>
                      <BookmarkCheck className="h-3.5 w-3.5" />
                      Zapisano w zakładkach
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3.5 w-3.5" />
                      Dodaj do zakładek
                    </>
                  )}
                </button>
              </div>

              {/* Jump-to Table of Contents */}
              {visibleSections.length > 1 && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Spis rozdziałów ({visibleSections.length})
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {visibleSections.map((sec, idx) => (
                      <a
                        key={sec.id}
                        href={`#${sec.id}`}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 transition hover:border-amber-500/50 hover:text-amber-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-amber-400"
                      >
                        {idx + 1}. {sec.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Full content sections */}
              <div className="mt-6 max-w-3xl space-y-10">
                {visibleSections.map((sec, idx) => (
                  <article
                    key={sec.id}
                    id={sec.id}
                    className="scroll-mt-24 border-b border-slate-100 pb-8 last:border-b-0 last:pb-0 dark:border-slate-800/80"
                  >
                    <h3 className="mb-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                      <span className="mr-2 font-mono text-sm text-amber-600 dark:text-amber-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {sec.title}
                    </h3>
                    <RichTextView
                      text={sec.content}
                      fontSize={readingFontSize}
                      highlightQuery={searchQuery}
                    />
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* PDF Reference Viewer Tab */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="space-y-2 lg:col-span-4">
            {PDF_ATTACHMENTS.map((pdf) => {
              const active = pdf.id === selectedPdf.id;
              return (
                <button
                  key={pdf.id}
                  type="button"
                  onClick={() => setSelectedPdfId(pdf.id)}
                  className={`w-full rounded-xl border p-4 text-left transition cursor-pointer ${
                    active
                      ? 'border-amber-500/50 bg-amber-500/10 text-slate-950 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/75 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    {pdf.category}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                    {pdf.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {pdf.subtitle}
                  </p>
                </button>
              );
            })}
          </aside>

          <section className="lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {selectedPdf.title}
                </h2>
                <a
                  href={selectedPdf.url}
                  download
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Pobierz plik PDF
                </a>
              </div>
              <iframe
                src={selectedPdf.url}
                title={selectedPdf.title}
                className="h-[72vh] w-full bg-white"
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
