import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Lightbulb,
  X,
} from 'lucide-react';
import { LESSONS, PDF_ATTACHMENTS } from '../data';
import type { UserProfile } from '../types';
import { RichTextView } from './RichTextView';

interface LessonsViewProps {
  profile: UserProfile;
  initialLessonId?: string | null;
  readingFontSize: 'normal' | 'large';
  onTogglePartComplete: (partId: string, lessonId: string, totalPartsInLesson: number) => void;
  onMarkLessonComplete: (lessonId: string, allPartIds: string[]) => void;
}

export function LessonsView({
  profile,
  initialLessonId,
  readingFontSize,
  onTogglePartComplete,
  onMarkLessonComplete,
}: LessonsViewProps) {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialLessonId && LESSONS.some((l) => l.id === initialLessonId)
      ? initialLessonId
      : LESSONS[0].id,
  );
  const [partIndex, setPartIndex] = useState<number>(0);
  const [showKeyCards, setShowKeyCards] = useState<boolean>(false);
  const [showInfographicModal, setShowInfographicModal] = useState<boolean>(false);

  const selectedLesson = useMemo(
    () => LESSONS.find((l) => l.id === selectedLessonId) ?? LESSONS[0],
    [selectedLessonId],
  );

  const safePartIndex = Math.min(partIndex, Math.max(0, selectedLesson.parts.length - 1));
  const activePart = selectedLesson.parts[safePartIndex];
  const isPartDone = activePart
    ? profile.completedPartIds.includes(activePart.id)
    : false;
  const isDayDone = profile.completedLessonIds.includes(selectedLesson.id);

  const infographicPdf = PDF_ATTACHMENTS[0];

  const handleSelectLesson = (id: string) => {
    setSelectedLessonId(id);
    setPartIndex(0);
    setShowKeyCards(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Lekcje kursu CKZ
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Przerabiaj materiał lekcja po lekcji w podzielonych częściach z pigułkami wiedzy i infografiką.
          </p>
        </div>
        <div className="text-sm font-medium text-slate-600 dark:text-slate-400 tabular-nums">
          Ukończono {profile.completedLessonIds.length} / {LESSONS.length} lekcji
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left rail: Day selector */}
        <aside className="space-y-2 lg:col-span-4 xl:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800/90 dark:bg-slate-900/75 lg:sticky lg:top-20">
            <div className="max-h-[70vh] space-y-1 overflow-y-auto pr-1">
              {LESSONS.map((lesson) => {
                const done = profile.completedLessonIds.includes(lesson.id);
                const doneParts = lesson.parts.filter((p) =>
                  profile.completedPartIds.includes(p.id),
                ).length;
                const active = lesson.id === selectedLesson.id;

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => handleSelectLesson(lesson.id)}
                    className={`w-full rounded-lg px-3 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 text-slate-950 ring-1 ring-amber-500/40 dark:bg-amber-500/15 dark:text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-amber-600 dark:text-amber-400">
                        {lesson.label}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>
                          {doneParts}/{lesson.parts.length}
                        </span>
                        {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                      </div>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {lesson.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {lesson.category}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right main study stage */}
        <section className="space-y-4 lg:col-span-8 xl:col-span-9">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
            {/* Lesson Header */}
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {selectedLesson.label}
                  </span>
                  <span>•</span>
                  <span>{selectedLesson.category}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    ok. {selectedLesson.estimatedMinutes} min
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                  {selectedLesson.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {selectedLesson.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedLesson.hasInfographic && (
                  <button
                    type="button"
                    onClick={() => setShowInfographicModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-sky-300 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Infografika PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onMarkLessonComplete(
                      selectedLesson.id,
                      selectedLesson.parts.map((p) => p.id),
                    )
                  }
                  disabled={isDayDone}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    isDayDone
                      ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-default'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isDayDone ? 'Lekcja ukończona' : 'Ukończ całą lekcję (+60 XP)'}
                </button>
              </div>
            </div>

            {/* Part step selector */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {selectedLesson.parts.map((part, idx) => {
                const done = profile.completedPartIds.includes(part.id);
                const current = idx === safePartIndex;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => {
                      setPartIndex(idx);
                      setShowKeyCards(false);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      current
                        ? 'border-amber-500 bg-amber-500/15 text-slate-950 dark:text-amber-200'
                        : done
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="tabular-nums">Cz. {part.partNumber}</span>
                    {done && <CheckCircle2 className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>

            {/* Active Part Content */}
            {activePart && (
              <div className="mt-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      Część {activePart.partNumber} z {selectedLesson.parts.length}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {activePart.title}
                    </h3>
                  </div>

                  {activePart.keyPoints.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowKeyCards((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        showKeyCards
                          ? 'border-amber-500 bg-amber-500 text-slate-950'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {showKeyCards
                        ? 'Wróć do pełnego tekstu'
                        : `Pigułka wiedzy (${activePart.keyPoints.length})`}
                    </button>
                  )}
                </div>

                {showKeyCards && activePart.keyPoints.length > 0 ? (
                  <div className="space-y-3 py-2">
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                      Najważniejsze zasady i fakty do zapamiętania z tej części:
                    </p>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {activePart.keyPoints.map((pt, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-amber-500/25 bg-amber-50/60 p-4 dark:border-amber-400/20 dark:bg-amber-500/10"
                        >
                          <p className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                            Punkt #{idx + 1}
                          </p>
                          <p className="mt-1.5 text-sm leading-6 text-slate-800 dark:text-slate-100">
                            {pt}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="max-w-3xl py-1">
                    <RichTextView text={activePart.content} fontSize={readingFontSize} />
                  </div>
                )}

                {/* Bottom navigation & completion controls */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPartIndex((i) => Math.max(0, i - 1));
                      setShowKeyCards(false);
                    }}
                    disabled={safePartIndex === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Poprzednia część
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onTogglePartComplete(
                        activePart.id,
                        selectedLesson.id,
                        selectedLesson.parts.length,
                      )
                    }
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                      isPartDone
                        ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isPartDone ? 'Część przerobiona' : 'Oznacz część jako przerobioną (+25 XP)'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (safePartIndex + 1 < selectedLesson.parts.length) {
                        setPartIndex(safePartIndex + 1);
                        setShowKeyCards(false);
                      }
                    }}
                    disabled={safePartIndex + 1 >= selectedLesson.parts.length}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white cursor-pointer disabled:cursor-not-allowed"
                  >
                    Następna część
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Infographic PDF Modal */}
      {showInfographicModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Infografika czasu pracy kierowcy"
        >
          <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div className="flex items-center gap-2 text-white">
                <BookOpen className="h-4 w-4 text-amber-400" />
                <span className="font-display text-sm font-semibold">
                  {infographicPdf.title}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={infographicPdf.url}
                  download
                  className="text-xs font-medium text-amber-400 hover:underline"
                >
                  Pobierz PDF
                </a>
                <button
                  type="button"
                  onClick={() => setShowInfographicModal(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  aria-label="Zamknij podgląd"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe
              src={infographicPdf.url}
              title={infographicPdf.title}
              className="h-full w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
