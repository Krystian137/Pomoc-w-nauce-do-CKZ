import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Landmark,
  RotateCcw,
  Save,
  Ship,
  Sparkles,
  Table2,
  Users,
  Wallet,
} from 'lucide-react';
import { WRITTEN_TASKS } from '../data';
import type {
  TaskCategoryCode,
  TaskStatus,
  UserProfile,
  UserScheduleRow,
} from '../types';
import { RichTextView } from './RichTextView';
import {
  ReferenceScheduleTable,
  ScheduleTableEditor,
} from './ScheduleTableWorkspace';

interface WrittenTasksViewProps {
  profile: UserProfile;
  readingFontSize: 'normal' | 'large';
  onSaveTaskDraft: (taskId: string, draft: string) => void;
  onSaveScheduleDraft: (
    taskId: string,
    tableId: string,
    rows: UserScheduleRow[],
  ) => void;
  onSetTaskStatus: (taskId: string, status: TaskStatus) => void;
}

const CATEGORY_CARDS: Array<{
  code: TaskCategoryCode;
  shortName: string;
  title: string;
  description: string;
  hasScheduleTable: boolean;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    code: 'CP',
    shortName: 'CP',
    title: 'Czas pracy kierowców',
    description:
      'Planowanie tras pojedynczego kierowcy wg WE 561/2006 (jazda, przerwy, pora nocna, odpoczynki) z interaktywną tabelą.',
    hasScheduleTable: true,
    icon: Clock,
  },
  {
    code: 'PROM',
    shortName: 'PROM',
    title: 'Przeprawy promowe',
    description:
      'Harmonogramy z przeprawą promową, dzieleniem odpoczynku regularnego i okresem dyspozycji w formie interaktywnej tabeli.',
    hasScheduleTable: true,
    icon: Ship,
  },
  {
    code: 'OBSADA',
    shortName: 'OBSADA',
    title: 'Załoga dwuosobowa',
    description:
      'Rozpisywanie czynności Kierowcy 1 i Kierowcy 2 w cyklu 30-godzinnym z tabelą zmianową do samodzielnego wypełnienia.',
    hasScheduleTable: true,
    icon: Users,
  },
  {
    code: 'W',
    shortName: 'W',
    title: 'Wynagrodzenia i ZUS',
    description:
      'Obliczanie płacy netto, składek społecznych i zdrowotnych, zaliczki PIT, nadgodzin oraz całkowitych kosztów pracodawcy.',
    hasScheduleTable: false,
    icon: Wallet,
  },
  {
    code: 'L',
    shortName: 'L',
    title: 'Leasing i finanse kontraktu',
    description:
      'Analiza kosztów wstępnych i eksploatacyjnych, kalkulacja stawek za km, zysku netto i opłacalności inwestycji transportowej.',
    hasScheduleTable: false,
    icon: Landmark,
  },
];

function evaluateSimpleCalc(expr: string): string {
  const cleaned = expr
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .trim();
  if (!cleaned) return '';
  if (!/^[0-9+\-*/().\s]+$/.test(cleaned)) {
    return 'Dozwolone tylko liczby i operatory + - * / ( )';
  }
  try {
    const fn = new Function(`"use strict"; return (${cleaned});`);
    const result = fn();
    if (typeof result !== 'number' || !Number.isFinite(result)) {
      return 'Błąd obliczenia';
    }
    return Number(result.toFixed(4)).toString().replace('.', ',');
  } catch {
    return 'Niepoprawne wyrażenie';
  }
}

export function WrittenTasksView({
  profile,
  readingFontSize,
  onSaveTaskDraft,
  onSaveScheduleDraft,
  onSetTaskStatus,
}: WrittenTasksViewProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<TaskCategoryCode | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showSolution, setShowSolution] = useState<boolean>(false);
  const [showCalc, setShowCalc] = useState<boolean>(false);
  const [calcExpr, setCalcExpr] = useState<string>('');
  const [calcResult, setCalcResult] = useState<string>('');
  const [draftSavedNotice, setDraftSavedNotice] = useState<boolean>(false);

  const categoryTasks = useMemo(
    () =>
      selectedCategory
        ? WRITTEN_TASKS.filter((t) => t.categoryCode === selectedCategory)
        : [],
    [selectedCategory],
  );

  const activeTask = useMemo(() => {
    if (!selectedCategory) return null;
    return (
      categoryTasks.find((t) => t.id === selectedTaskId) ??
      categoryTasks[0] ??
      null
    );
  }, [selectedCategory, categoryTasks, selectedTaskId]);

  const [draftText, setDraftText] = useState<string>('');

  const handleOpenCategory = (code: TaskCategoryCode) => {
    const first = WRITTEN_TASKS.find((t) => t.categoryCode === code);
    setSelectedCategory(code);
    setSelectedTaskId(first?.id ?? null);
    setDraftText(first ? profile.taskProgress[first.id]?.draft ?? '' : '');
    setShowSolution(false);
    setDraftSavedNotice(false);
  };

  const handleSelectTask = (taskId: string) => {
    if (
      activeTask &&
      draftText !== (profile.taskProgress[activeTask.id]?.draft ?? '')
    ) {
      onSaveTaskDraft(activeTask.id, draftText);
    }
    setSelectedTaskId(taskId);
    setDraftText(profile.taskProgress[taskId]?.draft ?? '');
    setShowSolution(false);
    setDraftSavedNotice(false);
  };

  const handleBackToCategories = () => {
    if (
      activeTask &&
      draftText !== (profile.taskProgress[activeTask.id]?.draft ?? '')
    ) {
      onSaveTaskDraft(activeTask.id, draftText);
    }
    setSelectedCategory(null);
    setSelectedTaskId(null);
    setShowSolution(false);
  };

  const handleSaveDraft = () => {
    if (!activeTask) return;
    onSaveTaskDraft(activeTask.id, draftText);
    setDraftSavedNotice(true);
    window.setTimeout(() => setDraftSavedNotice(false), 1800);
  };

  const handleRunCalc = (e: React.FormEvent) => {
    e.preventDefault();
    setCalcResult(evaluateSimpleCalc(calcExpr));
  };

  const masteredCount = Object.values(profile.taskProgress).filter(
    (p) => p.status === 'mastered',
  ).length;

  // LEVEL 1: CATEGORY HUB VIEW
  if (!selectedCategory || !activeTask) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Zadania pisemne — wybierz kategorię
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Wybierz dział zadań praktycznych CKZ. Zadania z czasu pracy (CP), promów i obsady zawierają interaktywne tabele harmonogramu do wypełnienia i sprawdzenia.
            </p>
          </div>
          <div className="text-sm font-medium text-slate-600 dark:text-slate-400 tabular-nums">
            Opanowano {masteredCount} / {WRITTEN_TASKS.length} zadań
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {CATEGORY_CARDS.map((cat) => {
            const Icon = cat.icon;
            const tasksInCat = WRITTEN_TASKS.filter(
              (t) => t.categoryCode === cat.code,
            );
            const doneInCat = tasksInCat.filter(
              (t) => profile.taskProgress[t.id]?.status === 'mastered',
            ).length;

            return (
              <button
                key={cat.code}
                type="button"
                onClick={() => handleOpenCategory(cat.code)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition hover:border-amber-500/50 dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-amber-500/40 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-500" />
                  </div>

                  <p className="mt-4 font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                    Kategoria {cat.shortName} • {tasksInCat.length}{' '}
                    {tasksInCat.length === 1
                      ? 'zadanie'
                      : tasksInCat.length < 5
                        ? 'zadania'
                        : 'zadań'}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {cat.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-500 dark:text-slate-400">
                    {cat.hasScheduleTable ? (
                      <>
                        <Table2 className="h-3.5 w-3.5 text-sky-500" />
                        Interaktywna tabela
                      </>
                    ) : (
                      <>
                        <Calculator className="h-3.5 w-3.5 text-emerald-500" />
                        Obliczenia pisemne
                      </>
                    )}
                  </span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    {doneInCat}/{tasksInCat.length} opan.
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // LEVEL 2: INSIDE SELECTED CATEGORY (Zadanie 1, 2, 3...)
  const activeCatMeta = CATEGORY_CARDS.find((c) => c.code === selectedCategory)!;
  const progress = profile.taskProgress[activeTask.id];
  const status = progress?.status ?? 'unstarted';
  const hasScheduleTables = Boolean(
    activeTask.scheduleTables && activeTask.scheduleTables.length > 0,
  );

  return (
    <div className="space-y-6">
      {/* Breadcrumb + category switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBackToCategories}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Wszystkie kategorie
          </button>
          <div>
            <p className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
              Kategoria {activeCatMeta.shortName}
            </p>
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {activeCatMeta.title}
            </h1>
          </div>
        </div>

        {/* Quick category pills to jump between CP / PROM / OBSADA / W / L */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_CARDS.map((cat) => (
            <button
              key={cat.code}
              type="button"
              onClick={() => handleOpenCategory(cat.code)}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
                cat.code === selectedCategory
                  ? 'border-amber-500 bg-amber-500 text-slate-950'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {cat.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left list of tasks inside THIS category */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800/90 dark:bg-slate-900/75 lg:sticky lg:top-20">
            <p className="px-2.5 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Zadania w dziale {activeCatMeta.shortName} ({categoryTasks.length})
            </p>
            <div className="space-y-1">
              {categoryTasks.map((task, idx) => {
                const st = profile.taskProgress[task.id]?.status ?? 'unstarted';
                const active = task.id === activeTask.id;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => handleSelectTask(task.id)}
                    className={`w-full rounded-lg px-3 py-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 text-slate-950 ring-1 ring-amber-500/40 dark:text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
                        Zadanie {idx + 1} (nr {task.number})
                      </span>
                      {st === 'mastered' && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      )}
                      {st === 'review' && (
                        <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                          Powtórka
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                      {task.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right workspace */}
        <section className="space-y-5 lg:col-span-8 xl:col-span-9">
          {/* Task Statement Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  {activeTask.category} • Kod: {activeTask.code}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                  {activeTask.title}: {activeTask.subtitle}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowCalc((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  showCalc
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Calculator className="h-3.5 w-3.5" />
                Kalkulator pomocniczy
              </button>
            </div>

            {showCalc && (
              <form
                onSubmit={handleRunCalc}
                className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <input
                  type="text"
                  value={calcExpr}
                  onChange={(e) => setCalcExpr(e.target.value)}
                  placeholder="np. 570/60 + 1960/70 albo 3950 * 0.1371"
                  className="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  Oblicz
                </button>
                {calcResult && (
                  <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    = {calcResult}
                  </span>
                )}
              </form>
            )}

            <div className="mt-5">
              <RichTextView
                text={activeTask.statement}
                fontSize={readingFontSize}
              />
            </div>
          </div>

          {/* Interactive Schedule Tables (ONLY for CP, PROM, OBSADA) */}
          {hasScheduleTables &&
            activeTask.scheduleTables!.map((spec) => (
              <ScheduleTableEditor
                key={spec.id}
                spec={spec}
                rows={progress?.scheduleDrafts?.[spec.id] ?? []}
                onChangeRows={(nextRows) =>
                  onSaveScheduleDraft(activeTask.id, spec.id, nextRows)
                }
              />
            ))}

          {/* Written Calculations / Notes Workspace */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="written-task-draft"
                className="font-display text-base font-semibold text-slate-900 dark:text-white"
              >
                {hasScheduleTables
                  ? 'Obliczenia pisemne (Etap 1 — czas jazdy i Etap 4 — liczba kursów)'
                  : 'Twoje rozwiązanie i obliczenia'}
              </label>
              <div className="flex items-center gap-2">
                {draftSavedNotice && (
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Zapisano brudnopis
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  Zapisz notatki
                </button>
              </div>
            </div>

            <textarea
              id="written-task-draft"
              rows={hasScheduleTables ? 5 : 8}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onBlur={() => onSaveTaskDraft(activeTask.id, draftText)}
              placeholder={
                hasScheduleTables
                  ? 'Zapisz obliczenia czasu jazdy (Etap 1) oraz limitu kursów w tygodniu / dwóch tygodniach (Etap 4)...'
                  : 'Rozpisz kolejne kroki obliczeń (składki, podstawy, koszty wstępne, eksploatacyjne, zysk netto)...'
              }
              className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onSaveTaskDraft(activeTask.id, draftText);
                  setShowSolution((v) => !v);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 cursor-pointer"
              >
                {showSolution ? (
                  <>
                    <EyeOff className="h-4 w-4" />
                    Ukryj rozwiązanie wzorcowe
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" />
                    Sprawdź rozwiązanie wzorcowe
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSetTaskStatus(activeTask.id, 'review')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    status === 'review'
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Do powtórki
                </button>
                <button
                  type="button"
                  onClick={() => onSetTaskStatus(activeTask.id, 'mastered')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    status === 'mastered'
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {status === 'mastered'
                    ? 'Zadanie opanowane'
                    : 'Rozwiązane poprawnie (+80 XP)'}
                </button>
              </div>
            </div>
          </div>

          {/* Revealed Official Solution (with full structured tables for CP / PROM / OBSADA) */}
          {showSolution && (
            <div className="space-y-5 rounded-2xl border border-emerald-500/35 bg-emerald-50/40 p-6 dark:border-emerald-500/30 dark:bg-emerald-950/20">
              <div className="flex items-center gap-2 border-b border-emerald-500/20 pb-3">
                <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-emerald-200">
                  Rozwiązanie wzorcowe — {activeTask.title}
                </h3>
              </div>

              {activeTask.highlights.length > 0 && (
                <div className="rounded-xl border border-emerald-500/30 bg-white/80 p-4 dark:bg-slate-900/80">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Kluczowe wyniki końcowe:
                  </p>
                  <ul className="mt-1.5 space-y-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {activeTask.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Official Schedule Tables rendered as real tables */}
              {hasScheduleTables && (
                <div className="space-y-4">
                  {activeTask.scheduleTables!.map((spec) => (
                    <ReferenceScheduleTable key={spec.id} spec={spec} />
                  ))}
                </div>
              )}

              <div>
                <RichTextView
                  text={activeTask.solution}
                  fontSize={readingFontSize}
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
