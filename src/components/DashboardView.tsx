import React from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  PenTool,
  Shuffle,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { EXAMS, LESSONS, WRITTEN_TASKS } from '../data';
import { BADGES, getLevelInfo } from '../lib/gamification';
import type { AppSection, UserProfile } from '../types';

interface DashboardViewProps {
  profile: UserProfile;
  onNavigate: (section: AppSection) => void;
  onStartRandomExam: () => void;
  onOpenLesson: (lessonId: string) => void;
}

export function DashboardView({
  profile,
  onNavigate,
  onStartRandomExam,
  onOpenLesson,
}: DashboardViewProps) {
  const level = getLevelInfo(profile.xp);
  const completedLessons = profile.completedLessonIds.length;
  const masteredTasks = Object.values(profile.taskProgress).filter(
    (t) => t.status === 'mastered',
  ).length;
  const avgExam =
    profile.examHistory.length > 0
      ? Math.round(
          profile.examHistory.reduce((acc, item) => acc + item.percentage, 0) /
            profile.examHistory.length,
        )
      : null;

  const nextLesson =
    LESSONS.find((l) => !profile.completedLessonIds.includes(l.id)) ?? LESSONS[0];

  const recentExams = [...profile.examHistory].reverse().slice(0, 5);
  const recentBadges = BADGES.filter((b) => profile.unlockedBadgeIds.includes(b.id)).slice(
    -4,
  );

  return (
    <div className="space-y-8">
      {/* Header row with XP level & primary CTA */}
      <section className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
            Certyfikat Kompetencji Zawodowych • Profil: {profile.name}
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Gotowy na kolejną sesję nauki?
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Masz dostęp do {LESSONS.length} lekcji kursu, 9 pełnych kompendiów CKZ,{' '}
            {WRITTEN_TASKS.length} zadań pisemnych z tabelami i rozwiązaniami oraz {EXAMS.length}{' '}
            pełnych egzaminów testowych.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onStartRandomExam}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2 dark:focus:ring-offset-slate-900 cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="h-4 w-4" />
            Losowy egzamin (64 pytania)
          </button>
          <button
            type="button"
            onClick={() => onOpenLesson(nextLesson.id)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4" />
            Kontynuuj: {nextLesson.label}
          </button>
        </div>
      </section>

      {/* Compact single-elevation KPI strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/75">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-sm font-medium">Poziom i punkty XP</span>
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              Poziom {level.level}
            </span>
            <span className="text-sm font-medium text-amber-600 dark:text-amber-400 tabular-nums">
              {profile.xp} XP
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{level.title}</p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-300"
              style={{ width: `${level.progressPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/75">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-sm font-medium">Codzienna seria</span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {profile.streakDays} {profile.streakDays === 1 ? 'dzień' : 'dni'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Najdłuższa seria: {profile.longestStreak}{' '}
            {profile.longestStreak === 1 ? 'dzień' : 'dni'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/75">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-sm font-medium">Postęp materiału</span>
            <BookOpen className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {completedLessons}/{LESSONS.length}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">lekcji</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Zadania pisemne opanowane: {masteredTasks}/{WRITTEN_TASKS.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/75">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-sm font-medium">Wyniki egzaminów</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {avgExam !== null ? `${avgExam}%` : '—'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">średnia</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Ukończonych testów: {profile.examHistory.length} • Odznaki:{' '}
            {profile.unlockedBadgeIds.length}/{BADGES.length}
          </p>
        </div>
      </section>

      {/* Study Modules quick grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('lessons')}
          className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-500/50 dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-amber-500/40 cursor-pointer"
        >
          <div>
            <div className="flex items-center justify-between">
              <BookOpen className="h-5 w-5 text-amber-500" />
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-500" />
            </div>
            <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
              Lekcje kursu (Lekcja 1–{LESSONS.length})
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Materiały podzielone na przystępne części z kartami kluczowych faktów i infografiką.
            </p>
          </div>
          <p className="mt-4 text-xs font-medium text-amber-600 dark:text-amber-400 tabular-nums">
            Ukończono {completedLessons} z {LESSONS.length} lekcji
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-500/50 dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-amber-500/40 cursor-pointer"
        >
          <div>
            <div className="flex items-center justify-between">
              <PenTool className="h-5 w-5 text-sky-500" />
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-500" />
            </div>
            <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
              Zadania pisemne (CP, Prom, Obsada, W, L)
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Interaktywne tabele czasu pracy do samodzielnego wypełnienia oraz zadania obliczeniowe z wzorami.
            </p>
          </div>
          <p className="mt-4 text-xs font-medium text-sky-600 dark:text-sky-400 tabular-nums">
            Opanowano {masteredTasks} z {WRITTEN_TASKS.length} zadań
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('exams')}
          className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-500/50 dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-amber-500/40 cursor-pointer"
        >
          <div>
            <div className="flex items-center justify-between">
              <ClipboardCheck className="h-5 w-5 text-emerald-500" />
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-500" />
            </div>
            <h2 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
              Pełne egzaminy testowe
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {EXAMS.length} zestawów egzaminacyjnych + generator 64 losowych pytań z wyjaśnieniami na bieżąco.
            </p>
          </div>
          <p className="mt-4 text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
            Baza 447 pytań z wyjaśnieniami
          </p>
        </button>
      </section>

      {/* Two-column lower section: Recent Exams + Badges */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/75 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Ostatnie podejścia do egzaminów
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400 cursor-pointer"
            >
              Pełna historia
            </button>
          </div>

          {recentExams.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Nie rozwiązano jeszcze żadnego pełnego egzaminu.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('exams')}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Wybierz pierwszy egzamin
              </button>
            </div>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Zestaw</th>
                    <th className="py-2.5 pr-4 font-medium">Data</th>
                    <th className="py-2.5 pr-4 text-right font-medium">Wynik</th>
                    <th className="py-2.5 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {recentExams.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">
                        {rec.examTitle}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {new Date(rec.dateIso).toLocaleDateString('pl-PL')}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {rec.score}/{rec.totalQuestions} ({rec.percentage}%)
                      </td>
                      <td className="py-3 text-right text-xs font-semibold">
                        {rec.passed ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Zaliczony
                          </span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">
                            Do poprawy
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/75 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Odznaki i cele
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400 cursor-pointer"
            >
              Wszystkie ({profile.unlockedBadgeIds.length}/{BADGES.length})
            </button>
          </div>

          <div className="mt-3 space-y-3">
            {recentBadges.length > 0 ? (
              recentBadges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {badge.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {badge.description}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="space-y-2.5 pt-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Najbliższe odznaki do zdobycia:
                </p>
                {BADGES.slice(0, 3).map((badge) => (
                  <div
                    key={badge.id}
                    className="rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {badge.title}
                      </span>
                      <span className="font-mono text-xs text-amber-600 dark:text-amber-400 tabular-nums">
                        +{badge.xpReward} XP
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {badge.conditionLabel}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
