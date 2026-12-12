import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Layers,
  Lock,
  PenTool,
  Plus,
  ShieldCheck,
  Shuffle,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import { BADGES, LEVEL_THRESHOLDS, getLevelInfo } from '../lib/gamification';
import type { ExamAttemptRecord, UserProfile } from '../types';

interface ProfileViewProps {
  profiles: UserProfile[];
  activeProfile: UserProfile;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string, targetCert: UserProfile['targetCert']) => void;
  onUpdateProfileInfo: (name: string, targetCert: UserProfile['targetCert']) => void;
}

const BADGE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen,
  Layers,
  GraduationCap,
  PenTool,
  Calculator,
  ClipboardCheck,
  Award,
  Trophy,
  Shuffle,
  Flame,
  Zap,
  ShieldCheck,
};

export function ProfileView({
  profiles,
  activeProfile,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfileInfo,
}: ProfileViewProps) {
  const [editName, setEditName] = useState(activeProfile.name);
  const [editCert, setEditCert] = useState<UserProfile['targetCert']>(
    activeProfile.targetCert,
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileCert, setNewProfileCert] = useState<UserProfile['targetCert']>('rzeczy');
  const [showNewForm, setShowNewForm] = useState(false);
  const [expandedAttempt, setExpandedAttempt] = useState<ExamAttemptRecord | null>(null);

  const level = getLevelInfo(activeProfile.xp);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onUpdateProfileInfo(editName.trim(), editCert);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    onCreateProfile(newProfileName.trim(), newProfileCert);
    setNewProfileName('');
    setShowNewForm(false);
  };

  const handleSwitch = (p: UserProfile) => {
    onSelectProfile(p.id);
    setEditName(p.name);
    setEditCert(p.targetCert);
    setExpandedAttempt(null);
  };

  const certLabel = (c: UserProfile['targetCert']) => {
    if (c === 'rzeczy') return 'Transport rzeczy';
    if (c === 'osoby') return 'Transport osób';
    return 'Transport rzeczy i osób';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Profil kursanta, odznaki i wyniki
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Śledź punkty XP, codzienną serię, zdobyte odznaki oraz pełną historię zapisanych egzaminów.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          Nowy profil użytkownika
        </button>
      </div>

      {/* Create New Profile Inline Form */}
      {showNewForm && (
        <form
          onSubmit={handleCreate}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5"
        >
          <div className="min-w-[200px] flex-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-amber-200">
              Nazwa nowego profilu
            </label>
            <input
              type="text"
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              placeholder="np. Jan Kowalski"
              required
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-amber-200">
              Cel egzaminu
            </label>
            <select
              value={newProfileCert}
              onChange={(e) =>
                setNewProfileCert(e.target.value as UserProfile['targetCert'])
              }
              className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="rzeczy">Transport rzeczy</option>
              <option value="osoby">Transport osób</option>
              <option value="oba">Oba certyfikaty</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            Utwórz profil
          </button>
        </form>
      )}

      {/* Profile Selector & Active Profile Editor + Gamification Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75 lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Aktywny profil ({profiles.length})
          </h2>

          {profiles.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {profiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSwitch(p)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    p.id === activeProfile.id
                      ? 'border-amber-500 bg-amber-500 text-slate-950'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  {p.name}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSaveEdit} className="space-y-3 pt-1">
            <div>
              <label
                htmlFor="profile-name-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Imię lub pseudonim
              </label>
              <input
                id="profile-name-input"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="profile-cert-select"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Zakres egzaminu CKZ
              </label>
              <select
                id="profile-cert-select"
                value={editCert}
                onChange={(e) => setEditCert(e.target.value as UserProfile['targetCert'])}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
              >
                <option value="rzeczy">Transport drogowy rzeczy</option>
                <option value="osoby">Transport drogowy osób</option>
                <option value="oba">Transport rzeczy i osób</option>
              </select>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 cursor-pointer"
              >
                Zapisz profil
              </button>
              {savedNotice && (
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Zaktualizowano profil
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Gamification Progress Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                {certLabel(activeProfile.targetCert)}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                Poziom {level.level}: {level.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                Łącznie zdobyto{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {activeProfile.xp} XP
                </span>
                {level.nextLevelXp !== null
                  ? ` • Do kolejnego poziomu brakuje ${level.nextLevelXp - activeProfile.xp} XP`
                  : ' • Osiągnięto maksymalny poziom!'}
              </p>
            </div>

            <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-2.5 text-right">
              <div className="flex items-center justify-end gap-1.5 text-orange-600 dark:text-orange-400">
                <Flame className="h-4 w-4" />
                <span className="font-display text-lg font-bold tabular-nums">
                  {activeProfile.streakDays}{' '}
                  {activeProfile.streakDays === 1 ? 'dzień' : 'dni'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                Rekord: {activeProfile.longestStreak}{' '}
                {activeProfile.longestStreak === 1 ? 'dzień' : 'dni'}
              </p>
            </div>
          </div>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-300"
              style={{ width: `${level.progressPercent}%` }}
            />
          </div>

          {/* Rank Ladder preview */}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LEVEL_THRESHOLDS.map((lvl) => {
              const reached = activeProfile.xp >= lvl.minXp;
              return (
                <div
                  key={lvl.level}
                  className={`rounded-lg border px-2.5 py-2 text-xs ${
                    reached
                      ? 'border-amber-500/35 bg-amber-500/10 text-slate-900 dark:text-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-500'
                  }`}
                >
                  <p className="font-mono font-semibold tabular-nums">Poz. {lvl.level}</p>
                  <p className="truncate font-medium">{lvl.title}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Badges Gallery */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Odznaki ({activeProfile.unlockedBadgeIds.length} / {BADGES.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Każda odblokowana odznaka przyznaje dodatkowe punkty doświadczenia XP.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BADGES.map((badge) => {
            const unlocked = activeProfile.unlockedBadgeIds.includes(badge.id);
            const IconComp = BADGE_ICONS[badge.icon] ?? Award;
            return (
              <div
                key={badge.id}
                className={`flex items-start gap-3.5 rounded-xl border p-4 transition ${
                  unlocked
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : 'border-slate-200 bg-slate-50/70 opacity-75 dark:border-slate-800 dark:bg-slate-950/40'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    unlocked
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500'
                  }`}
                >
                  {unlocked ? <IconComp className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {badge.title}
                    </h3>
                    <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                      +{badge.xpReward} XP
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {badge.description}
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {unlocked ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        Zdobyto
                      </>
                    ) : (
                      badge.conditionLabel
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Saved Exam History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Zapisana historia egzaminów ({activeProfile.examHistory.length})
        </h2>

        {activeProfile.examHistory.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
            Brak zapisanych podejść. Przejdź do sekcji „Pełne egzaminy”, aby rozwiązać test i zapisać wynik.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Egzamin</th>
                  <th className="py-2.5 pr-4 font-medium">Data</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Punkty</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Wynik</th>
                  <th className="py-2.5 pr-4 text-right font-medium">XP</th>
                  <th className="py-2.5 text-right font-medium">Szczegóły</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {[...activeProfile.examHistory].reverse().map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">
                      {rec.examTitle}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {new Date(rec.dateIso).toLocaleString('pl-PL', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {rec.score}/{rec.totalQuestions}
                    </td>
                    <td
                      className={`py-3 pr-4 text-right font-mono text-xs font-bold tabular-nums ${
                        rec.passed
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {rec.percentage}%
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-xs text-amber-600 dark:text-amber-400 tabular-nums">
                      +{rec.xpEarned}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAttempt((cur) => (cur?.id === rec.id ? null : rec))
                        }
                        className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400 cursor-pointer"
                      >
                        {expandedAttempt?.id === rec.id ? 'Ukryj' : 'Moduły'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {expandedAttempt && expandedAttempt.moduleBreakdown.length > 0 && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Rozkład modułów dla: {expandedAttempt.examTitle} (
              {new Date(expandedAttempt.dateIso).toLocaleDateString('pl-PL')})
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {expandedAttempt.moduleBreakdown.map((m) => (
                <div
                  key={m.module}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="truncate pr-2 text-slate-700 dark:text-slate-300">
                    {m.module}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {m.correct}/{m.total} ({m.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
