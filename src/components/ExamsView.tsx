import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Grid,
  Info,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { ALL_QUESTIONS, EXAMS } from '../data';
import {
  PASS_THRESHOLD_PERCENT,
  buildRandomExam,
  evaluateExamAttempt,
  isQuestionAnswerCorrect,
} from '../lib/examEngine';
import { calculateExamXp } from '../lib/gamification';
import type {
  BadgeDefinition,
  ExamAttemptRecord,
  ExamSet,
  UserProfile,
} from '../types';

interface ExamsViewProps {
  profile: UserProfile;
  autoStartRandom?: boolean;
  onConsumeAutoStartRandom: () => void;
  onSaveExamAttempt: (attempt: ExamAttemptRecord) => BadgeDefinition[];
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ExamsView({
  profile,
  autoStartRandom,
  onConsumeAutoStartRandom,
  onSaveExamAttempt,
}: ExamsViewProps) {
  const [activeExam, setActiveExam] = useState<ExamSet | null>(null);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedByQ, setSelectedByQ] = useState<Record<string, number[]>>({});
  const [checkedByQ, setCheckedByQ] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [showQuestionMap, setShowQuestionMap] = useState<boolean>(false);
  const [confirmEarlyFinish, setConfirmEarlyFinish] = useState<boolean>(false);
  const [finishedRecord, setFinishedRecord] = useState<ExamAttemptRecord | null>(null);
  const [unlockedNow, setUnlockedNow] = useState<BadgeDefinition[]>([]);

  const startExam = (exam: ExamSet) => {
    setActiveExam(exam);
    setCurrentIdx(0);
    setSelectedByQ({});
    setCheckedByQ({});
    setElapsedSeconds(0);
    setShowQuestionMap(false);
    setConfirmEarlyFinish(false);
    setFinishedRecord(null);
    setUnlockedNow([]);
  };

  const handleStartRandom = () => {
    const randomExam = buildRandomExam(ALL_QUESTIONS, 64);
    startExam(randomExam);
  };

  useEffect(() => {
    if (autoStartRandom) {
      handleStartRandom();
      onConsumeAutoStartRandom();
    }
  }, [autoStartRandom, onConsumeAutoStartRandom]);

  useEffect(() => {
    if (!activeExam || finishedRecord) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, finishedRecord]);

  const examBestScores = useMemo(() => {
    const map = new Map<string, { best: number; attempts: number }>();
    for (const h of profile.examHistory) {
      const prev = map.get(h.examId);
      if (!prev) {
        map.set(h.examId, { best: h.percentage, attempts: 1 });
      } else {
        map.set(h.examId, {
          best: Math.max(prev.best, h.percentage),
          attempts: prev.attempts + 1,
        });
      }
    }
    return map;
  }, [profile.examHistory]);

  // 1. EXAM HUB VIEW
  if (!activeExam) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Pełne egzaminy testowe CKZ
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Rozwiązuj pełne zestawy egzaminacyjne (do 64 pytań). Po każdym pytaniu natychmiast sprawdzisz poprawną odpowiedź wraz z wyjaśnieniem, a końcowy wynik zapisze się w Twoim profilu.
          </p>
        </div>

        {/* Highlighted Random 64-question Exam Launcher */}
        <section className="flex flex-col gap-5 rounded-2xl border border-amber-500/40 bg-amber-50/60 p-6 dark:border-amber-500/30 dark:bg-amber-500/10 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Shuffle className="h-4 w-4" />
              Tryb losowy z całej bazy ({ALL_QUESTIONS.length} pytań)
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Losowy Egzamin — 64 pytania
            </h2>
            <p className="max-w-2xl text-sm text-slate-700 dark:text-slate-300">
              Generator wybiera 64 unikalne pytania ze wszystkich modułów CKZ. Idealny sprawdzian przed właściwym egzaminem państwowym.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartRandom}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="h-4 w-4" />
            Rozpocznij losowy egzamin
          </button>
        </section>

        {/* Grid of Full Exams 1..7 */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {EXAMS.map((exam) => {
            const stat = examBestScores.get(exam.id);
            return (
              <div
                key={exam.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-amber-500/40 dark:border-slate-800/90 dark:bg-slate-900/75"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      Zestaw #{exam.number} • {exam.questionCount} pytań
                    </span>
                    {stat && (
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          stat.best >= PASS_THRESHOLD_PERCENT
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        Najlepszy: {stat.best}%
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {exam.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {exam.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    Główne działy: {exam.topModules.join(', ')}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {stat ? `Podejść: ${stat.attempts}` : 'Nie rozpoczęto'}
                  </span>
                  <button
                    type="button"
                    onClick={() => startExam(exam)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white cursor-pointer"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    Rozpocznij
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  // 2. END-OF-EXAM SUMMARY VIEW
  if (finishedRecord) {
    const wrongQuestions = activeExam.questions.filter(
      (q) => !isQuestionAnswerCorrect(selectedByQ[q.id] ?? [], q.correctIndices),
    );

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                Wynik zapisano w profilu: {profile.name}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                {finishedRecord.examTitle} — Podsumowanie
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                Czas rozwiązania: {formatSeconds(finishedRecord.durationSeconds)} • Zdobyte XP: +
                {finishedRecord.xpEarned} XP
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-display text-4xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {finishedRecord.percentage}%
                </p>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {finishedRecord.score} / {finishedRecord.totalQuestions} pkt
                </p>
              </div>
              <div
                className={`rounded-xl px-4 py-2.5 text-sm font-bold ${
                  finishedRecord.passed
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {finishedRecord.passed ? 'ZALICZONY' : 'DO POPRAWY'}
              </div>
            </div>
          </div>

          {unlockedNow.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-amber-800 dark:text-amber-200">
                <Award className="h-4 w-4 text-amber-500" />
                Odblokowano nowe odznaki!
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {unlockedNow.map((b) => (
                  <span
                    key={b.id}
                    className="rounded-lg border border-amber-500/30 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-900 dark:bg-slate-900 dark:text-amber-200"
                  >
                    {b.title} (+{b.xpReward} XP)
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Module breakdown */}
          <div className="mt-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Wyniki według modułów CKZ
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {finishedRecord.moduleBreakdown.map((item) => (
                <div
                  key={item.module}
                  className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.module}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-400">
                      {item.correct}/{item.total} ({item.percentage}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        item.percentage >= PASS_THRESHOLD_PERCENT
                          ? 'bg-emerald-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveExam(null)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Wróć do listy egzaminów
            </button>
            <button
              type="button"
              onClick={() =>
                activeExam.isRandom ? handleStartRandom() : startExam(activeExam)
              }
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              {activeExam.isRandom ? 'Wylosuj nowy zestaw 64 pytań' : 'Rozwiąż ponownie'}
            </button>
          </div>
        </div>

        {/* Wrong answers review */}
        {wrongQuestions.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Przegląd błędnych lub pominiętych pytań ({wrongQuestions.length})
            </h2>
            <div className="mt-4 space-y-4">
              {wrongQuestions.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    Pytanie {q.number} • {q.module}
                  </p>
                  <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {q.prompt}
                  </p>
                  <div className="mt-2.5 space-y-1 text-sm">
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Poprawne odpowiedzi:
                    </p>
                    <ul className="list-disc pl-5 text-slate-700 dark:text-slate-300">
                      {q.correctIndices.map((ci) => (
                        <li key={ci}>{q.options[ci]}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="mt-2.5 rounded-lg bg-slate-100 p-3 text-xs leading-5 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Wyjaśnienie:{' '}
                    </span>
                    {q.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. ACTIVE EXAM RUNNER VIEW
  const question = activeExam.questions[currentIdx];
  const selectedIndices = selectedByQ[question.id] ?? [];
  const isChecked = Boolean(checkedByQ[question.id]);
  const isCurrentCorrect = isChecked
    ? isQuestionAnswerCorrect(selectedIndices, question.correctIndices)
    : false;

  const checkedCount = Object.keys(checkedByQ).length;
  const currentScore = activeExam.questions.reduce((acc, q) => {
    if (!checkedByQ[q.id]) return acc;
    return acc + (isQuestionAnswerCorrect(selectedByQ[q.id] ?? [], q.correctIndices) ? 1 : 0);
  }, 0);

  const toggleOption = (optIdx: number) => {
    if (isChecked) return;
    setSelectedByQ((prev) => {
      const cur = prev[question.id] ?? [];
      const next = cur.includes(optIdx)
        ? cur.filter((x) => x !== optIdx)
        : [...cur, optIdx];
      return { ...prev, [question.id]: next };
    });
  };

  const handleCheckCurrent = () => {
    if (selectedIndices.length === 0) return;
    setCheckedByQ((prev) => ({ ...prev, [question.id]: true }));
  };

  const finishExamAndSave = () => {
    const evalRes = evaluateExamAttempt(activeExam.questions, selectedByQ);
    const xpEarned = calculateExamXp(evalRes.score, evalRes.passed);
    const record: ExamAttemptRecord = {
      id: `attempt-${Date.now()}`,
      examId: activeExam.id,
      examTitle: activeExam.title,
      isRandom: Boolean(activeExam.isRandom),
      dateIso: new Date().toISOString(),
      score: evalRes.score,
      totalQuestions: evalRes.totalQuestions,
      percentage: evalRes.percentage,
      passed: evalRes.passed,
      durationSeconds: elapsedSeconds,
      xpEarned,
      moduleBreakdown: evalRes.moduleBreakdown,
    };
    const newlyUnlocked = onSaveExamAttempt(record);
    setUnlockedNow(newlyUnlocked);
    setFinishedRecord(record);
  };

  return (
    <div className="space-y-5">
      {/* Top runner bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800/90 dark:bg-slate-900/75">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveExam(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Wyjdź
          </button>
          <div>
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {activeExam.title}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Pytanie {currentIdx + 1} z {activeExam.questionCount} • Sprawdzono: {checkedCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            {formatSeconds(elapsedSeconds)}
          </span>
          <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            Wynik: {currentScore}/{checkedCount || 0}
          </span>
          <button
            type="button"
            onClick={() => setShowQuestionMap((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Grid className="h-3.5 w-3.5" />
            Mapa pytań
          </button>
          <button
            type="button"
            onClick={() => setConfirmEarlyFinish(true)}
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300 cursor-pointer"
          >
            Zakończ i zapisz
          </button>
        </div>
      </div>

      {/* Linear progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-amber-500 transition-all duration-300"
          style={{ width: `${((currentIdx + 1) / activeExam.questionCount) * 100}%` }}
        />
      </div>

      {/* Early finish confirmation banner */}
      {confirmEarlyFinish && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
          <p className="text-sm font-medium text-slate-900 dark:text-amber-100">
            Zakończyć egzamin teraz i zapisać bieżący wynik w profilu? (Sprawdzono {checkedCount} z{' '}
            {activeExam.questionCount} pytań)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmEarlyFinish(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            >
              Kontynuuj test
            </button>
            <button
              type="button"
              onClick={finishExamAndSave}
              className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              Tak, zakończ i zapisz
            </button>
          </div>
        </div>
      )}

      {/* Collapsible 1-64 question grid */}
      {showQuestionMap && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-16">
            {activeExam.questions.map((q, idx) => {
              const qChecked = Boolean(checkedByQ[q.id]);
              const qOk =
                qChecked && isQuestionAnswerCorrect(selectedByQ[q.id] ?? [], q.correctIndices);
              const isCur = idx === currentIdx;

              let cls =
                'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300';
              if (qChecked && qOk) {
                cls =
                  'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
              } else if (qChecked && !qOk) {
                cls = 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300';
              }
              if (isCur) {
                cls += ' ring-2 ring-amber-500';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setShowQuestionMap(false);
                  }}
                  className={`rounded-md border py-1.5 font-mono text-xs font-semibold tabular-nums transition cursor-pointer ${cls}`}
                >
                  {q.number}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Question Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            Moduł: {question.module}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Wielokrotny wybór (zaznacz 1, 2 lub 3 poprawne odpowiedzi)
          </span>
        </div>

        <h2 className="mt-3 font-display text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
          <span className="mr-2 font-mono text-amber-600 dark:text-amber-400 tabular-nums">
            {question.number}.
          </span>
          {question.prompt}
        </h2>

        {/* Answer Options */}
        <div className="mt-6 space-y-2.5">
          {question.options.map((opt, oi) => {
            const picked = selectedIndices.includes(oi);
            const isCorrectOpt = question.correctIndices.includes(oi);
            const letter = String.fromCharCode(65 + oi);

            let cardStyle =
              'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-amber-500/50 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200 dark:hover:border-amber-500/40';
            let statusTag: React.ReactNode = null;

            if (!isChecked && picked) {
              cardStyle =
                'border-amber-500 bg-amber-500/12 text-slate-950 dark:border-amber-400 dark:bg-amber-500/15 dark:text-white';
            } else if (isChecked) {
              if (isCorrectOpt && picked) {
                cardStyle =
                  'border-emerald-500 bg-emerald-500/12 text-slate-950 dark:border-emerald-500/70 dark:bg-emerald-500/15 dark:text-emerald-100';
                statusTag = (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                    <CheckCircle2 className="h-4 w-4" />
                    Poprawna
                  </span>
                );
              } else if (isCorrectOpt && !picked) {
                cardStyle =
                  'border-emerald-500/60 bg-emerald-500/8 text-slate-950 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-emerald-200';
                statusTag = (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                    <AlertCircle className="h-4 w-4" />
                    Pominięta poprawna
                  </span>
                );
              } else if (!isCorrectOpt && picked) {
                cardStyle =
                  'border-rose-500 bg-rose-500/12 text-slate-950 dark:border-rose-500/70 dark:bg-rose-500/15 dark:text-rose-100';
                statusTag = (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300 shrink-0">
                    <XCircle className="h-4 w-4" />
                    Błędna
                  </span>
                );
              } else {
                cardStyle =
                  'border-slate-200/70 bg-slate-50/40 text-slate-500 opacity-75 dark:border-slate-800/60 dark:bg-slate-950/30 dark:text-slate-400';
              }
            }

            return (
              <button
                key={oi}
                type="button"
                disabled={isChecked}
                onClick={() => toggleOption(oi)}
                aria-pressed={picked}
                className={`flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition ${cardStyle} ${
                  isChecked ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                      picked
                        ? 'border-amber-500 bg-amber-500 text-slate-950'
                        : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="text-sm leading-6 sm:text-[15px]">{opt}</span>
                </div>
                {statusTag}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback + Explanation Box */}
        {isChecked && (
          <div
            className={`mt-6 rounded-xl border p-4 ${
              isCurrentCorrect
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-rose-500/40 bg-rose-500/10'
            }`}
          >
            <div className="flex items-center gap-2">
              {isCurrentCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
              )}
              <p
                className={`font-display text-sm font-bold ${
                  isCurrentCorrect
                    ? 'text-emerald-800 dark:text-emerald-200'
                    : 'text-rose-800 dark:text-rose-200'
                }`}
              >
                {isCurrentCorrect
                  ? 'Poprawna odpowiedź! (+1 pkt)'
                  : 'Niepoprawna lub niepełna odpowiedź (0 pkt)'}
              </p>
            </div>

            <div className="mt-3 flex items-start gap-2.5 rounded-lg bg-white/85 p-3.5 text-sm leading-6 text-slate-800 dark:bg-slate-950/70 dark:text-slate-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div>
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                  Wyjaśnienie ({question.module})
                </p>
                <p className="mt-1">{question.explanation}</p>
              </div>
            </div>
          </div>
        )}

        {/* Action footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            disabled={currentIdx === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-4 w-4" />
            Poprzednie
          </button>

          <div className="flex items-center gap-3">
            {!isChecked ? (
              <button
                type="button"
                onClick={handleCheckCurrent}
                disabled={selectedIndices.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="h-4 w-4" />
                Sprawdź odpowiedź
              </button>
            ) : currentIdx + 1 < activeExam.questionCount ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => i + 1)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 cursor-pointer"
              >
                Następne pytanie
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishExamAndSave}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 cursor-pointer"
              >
                <Award className="h-4 w-4" />
                Zakończ i zapisz wynik
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
