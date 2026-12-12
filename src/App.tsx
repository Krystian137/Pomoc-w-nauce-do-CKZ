import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Flame,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  PenTool,
  Settings,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { ExamsView } from './components/ExamsView';
import { LessonsView } from './components/LessonsView';
import { MaterialsView } from './components/MaterialsView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { WrittenTasksView } from './components/WrittenTasksView';
import { LESSONS } from './data';
import {
  XP_REWARDS,
  evaluateBadges,
  getLevelInfo,
  touchDailyStreak,
} from './lib/gamification';
import {
  applyThemeToDocument,
  createDefaultProfile,
  loadAppState,
  saveAppState,
  validateImportedState,
} from './lib/storage';
import type {
  AppSection,
  AppState,
  BadgeDefinition,
  ExamAttemptRecord,
  TaskStatus,
  ThemeMode,
  UserProfile,
  UserScheduleRow,
} from './types';

interface ToastMessage {
  id: number;
  title: string;
  subtitle?: string;
}

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Pulpit', icon: LayoutDashboard },
  { id: 'lessons', label: 'Lekcje', icon: BookOpen },
  { id: 'materials', label: 'Pełne materiały CKZ', icon: Library },
  { id: 'tasks', label: 'Zadania pisemne', icon: PenTool },
  { id: 'exams', label: 'Pełne egzaminy', icon: ClipboardCheck },
  { id: 'profile', label: 'Profil i odznaki', icon: Award },
  { id: 'settings', label: 'Ustawienia i Windows', icon: Settings },
];

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [section, setSection] = useState<AppSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [autoStartRandom, setAutoStartRandom] = useState(false);
  const [pendingLessonId, setPendingLessonId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  useEffect(() => {
    applyThemeToDocument(appState.theme);
  }, [appState.theme]);

  const activeProfile = useMemo(
    () =>
      appState.profiles.find((p) => p.id === appState.activeProfileId) ??
      appState.profiles[0],
    [appState],
  );

  const levelInfo = useMemo(() => getLevelInfo(activeProfile.xp), [activeProfile.xp]);

  const showToast = useCallback((title: string, subtitle?: string) => {
    const id = Date.now();
    setToast({ id, title, subtitle });
    window.setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
    }, 3600);
  }, []);

  const mutateActiveProfile = useCallback(
    (
      updater: (profile: UserProfile) => UserProfile,
      options?: { awardBadges?: boolean; touchStreak?: boolean },
    ): BadgeDefinition[] => {
      let unlockedList: BadgeDefinition[] = [];
      setAppState((prev) => {
        const profiles = prev.profiles.map((p) => {
          if (p.id !== prev.activeProfileId) return p;
          let next = updater(p);
          if (options?.touchStreak) {
            next = touchDailyStreak(next);
          }
          if (options?.awardBadges) {
            const evalRes = evaluateBadges(next, LESSONS.length);
            next = evalRes.profile;
            unlockedList = evalRes.newlyUnlocked;
          }
          return next;
        });
        return { ...prev, profiles };
      });
      return unlockedList;
    },
    [],
  );

  const handleTogglePartComplete = useCallback(
    (partId: string, lessonId: string, totalPartsInLesson: number) => {
      const alreadyDone = activeProfile.completedPartIds.includes(partId);
      if (alreadyDone) {
        mutateActiveProfile((p) => ({
          ...p,
          completedPartIds: p.completedPartIds.filter((id) => id !== partId),
        }));
        return;
      }

      const lesson = LESSONS.find((l) => l.id === lessonId);
      const lessonPartIds = lesson ? lesson.parts.map((x) => x.id) : [];

      mutateActiveProfile(
        (p) => {
          const nextParts = [...p.completedPartIds, partId];
          const doneInLesson = lessonPartIds.filter((id) => nextParts.includes(id)).length;
          const allDoneNow =
            doneInLesson >= totalPartsInLesson && !p.completedLessonIds.includes(lessonId);
          return {
            ...p,
            xp:
              p.xp +
              XP_REWARDS.lessonPartComplete +
              (allDoneNow ? XP_REWARDS.lessonDayComplete : 0),
            completedPartIds: nextParts,
            completedLessonIds: allDoneNow
              ? [...p.completedLessonIds, lessonId]
              : p.completedLessonIds,
          };
        },
        { touchStreak: true, awardBadges: true },
      );

      showToast(
        `+${XP_REWARDS.lessonPartComplete} XP za ukończenie części lekcji`,
        'Kontynuuj naukę, aby utrzymać serię dni.',
      );
    },
    [activeProfile.completedPartIds, mutateActiveProfile, showToast],
  );

  const handleMarkLessonComplete = useCallback(
    (lessonId: string, allPartIds: string[]) => {
      if (activeProfile.completedLessonIds.includes(lessonId)) return;
      mutateActiveProfile(
        (p) => {
          const mergedParts = Array.from(new Set([...p.completedPartIds, ...allPartIds]));
          return {
            ...p,
            xp: p.xp + XP_REWARDS.lessonDayComplete,
            completedPartIds: mergedParts,
            completedLessonIds: [...p.completedLessonIds, lessonId],
          };
        },
        { touchStreak: true, awardBadges: true },
      );
      showToast(
        `Ukończono lekcję (+${XP_REWARDS.lessonDayComplete} XP)`,
        'Postęp został zapisany w Twoim profilu.',
      );
    },
    [activeProfile.completedLessonIds, mutateActiveProfile, showToast],
  );

  const handleToggleBookmark = useCallback(
    (materialId: string) => {
      mutateActiveProfile((p) => {
        const exists = p.bookmarkedMaterialIds.includes(materialId);
        return {
          ...p,
          bookmarkedMaterialIds: exists
            ? p.bookmarkedMaterialIds.filter((id) => id !== materialId)
            : [...p.bookmarkedMaterialIds, materialId],
        };
      });
    },
    [mutateActiveProfile],
  );

  const handleSaveTaskDraft = useCallback(
    (taskId: string, draft: string) => {
      mutateActiveProfile((p) => {
        const prev = p.taskProgress[taskId];
        return {
          ...p,
          taskProgress: {
            ...p.taskProgress,
            [taskId]: {
              draft,
              status: prev?.status ?? 'unstarted',
              updatedAt: new Date().toISOString(),
              scheduleDrafts: prev?.scheduleDrafts,
            },
          },
        };
      });
    },
    [mutateActiveProfile],
  );

  const handleSaveScheduleDraft = useCallback(
    (taskId: string, tableId: string, rows: UserScheduleRow[]) => {
      mutateActiveProfile((p) => {
        const prev = p.taskProgress[taskId];
        return {
          ...p,
          taskProgress: {
            ...p.taskProgress,
            [taskId]: {
              draft: prev?.draft ?? '',
              status: prev?.status ?? 'unstarted',
              updatedAt: new Date().toISOString(),
              scheduleDrafts: {
                ...(prev?.scheduleDrafts ?? {}),
                [tableId]: rows,
              },
            },
          },
        };
      });
    },
    [mutateActiveProfile],
  );

  const handleSetTaskStatus = useCallback(
    (taskId: string, status: TaskStatus) => {
      const prevStatus = activeProfile.taskProgress[taskId]?.status ?? 'unstarted';
      const grantXp = status === 'mastered' && prevStatus !== 'mastered';

      mutateActiveProfile(
        (p) => ({
          ...p,
          xp: grantXp ? p.xp + XP_REWARDS.writtenTaskMastered : p.xp,
          taskProgress: {
            ...p.taskProgress,
            [taskId]: {
              draft: p.taskProgress[taskId]?.draft ?? '',
              status,
              updatedAt: new Date().toISOString(),
            },
          },
        }),
        { touchStreak: grantXp, awardBadges: grantXp },
      );

      if (grantXp) {
        showToast(
          `Zadanie opanowane (+${XP_REWARDS.writtenTaskMastered} XP)`,
          'Świetna robota z częścią praktyczną CKZ!',
        );
      }
    },
    [activeProfile.taskProgress, mutateActiveProfile, showToast],
  );

  const handleSaveExamAttempt = useCallback(
    (attempt: ExamAttemptRecord): BadgeDefinition[] => {
      // Pre-evaluate badges synchronously against the next profile snapshot so ExamsView can render them immediately
      let nextProfileSnapshot: UserProfile = {
        ...activeProfile,
        xp: activeProfile.xp + attempt.xpEarned,
        examHistory: [...activeProfile.examHistory, attempt],
      };
      nextProfileSnapshot = touchDailyStreak(nextProfileSnapshot);
      const badgeEval = evaluateBadges(nextProfileSnapshot, LESSONS.length);

      setAppState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId ? badgeEval.profile : p,
        ),
      }));

      showToast(
        `Zapisano wynik egzaminu: ${attempt.percentage}% (+${attempt.xpEarned} XP)`,
        badgeEval.newlyUnlocked.length > 0
          ? `Odblokowano nowe odznaki (${badgeEval.newlyUnlocked.length})!`
          : 'Wynik dostępny w historii profilu.',
      );

      return badgeEval.newlyUnlocked;
    },
    [activeProfile, showToast],
  );

  const handleChangeTheme = useCallback((theme: ThemeMode) => {
    setAppState((prev) => ({ ...prev, theme }));
  }, []);

  const handleChangeFontSize = useCallback((readingFontSize: 'normal' | 'large') => {
    setAppState((prev) => ({ ...prev, readingFontSize }));
  }, []);

  const handleSelectProfile = useCallback((profileId: string) => {
    setAppState((prev) => ({ ...prev, activeProfileId: profileId }));
  }, []);

  const handleCreateProfile = useCallback(
    (name: string, targetCert: UserProfile['targetCert']) => {
      const created = createDefaultProfile(name, targetCert);
      setAppState((prev) => ({
        ...prev,
        activeProfileId: created.id,
        profiles: [...prev.profiles, created],
      }));
      showToast(`Utworzono profil: ${created.name}`);
    },
    [showToast],
  );

  const handleUpdateProfileInfo = useCallback(
    (name: string, targetCert: UserProfile['targetCert']) => {
      mutateActiveProfile((p) => ({ ...p, name, targetCert }));
    },
    [mutateActiveProfile],
  );

  const handleImportState = useCallback(
    (rawJson: string): boolean => {
      const validated = validateImportedState(rawJson);
      if (!validated) return false;
      setAppState(validated);
      showToast('Przywrócono dane z kopii zapasowej');
      return true;
    },
    [showToast],
  );

  const handleResetActiveProfile = useCallback(() => {
    mutateActiveProfile((p) => ({
      ...createDefaultProfile(p.name, p.targetCert),
      id: p.id,
    }));
    showToast('Wyzerowano postępy aktywnego profilu');
  }, [mutateActiveProfile, showToast]);

  const navigateTo = (target: AppSection) => {
    setSection(target);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartRandomFromDashboard = () => {
    setAutoStartRandom(true);
    navigateTo('exams');
  };

  const handleOpenLessonFromDashboard = (lessonId: string) => {
    setPendingLessonId(lessonId);
    navigateTo('lessons');
  };

  const currentNavLabel =
    NAV_ITEMS.find((n) => n.id === section)?.label ?? 'Pulpit';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand */}
        <div className="flex items-center gap-3 px-4 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              Trener CKZ
            </p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Kurs i egzaminy
            </p>
          </div>
        </div>

        {/* Navigation links */}
        <nav aria-label="Główna nawigacja" className="mt-2 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-amber-600 dark:text-amber-400' : ''
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Compact Profile Card */}
      <div className="p-3">
        <button
          type="button"
          onClick={() => navigateTo('profile')}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:border-amber-500/40 dark:border-slate-800 dark:bg-slate-950/60 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
              {activeProfile.name}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-orange-600 dark:text-orange-400 tabular-nums shrink-0">
              <Flame className="h-3.5 w-3.5" />
              {activeProfile.streakDays}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Poz. {levelInfo.level} • {levelInfo.title}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-amber-500"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {activeProfile.xp} XP
            {levelInfo.nextLevelXp !== null ? ` / ${levelInfo.nextLevelXp} XP` : ''}
          </p>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Desktop fixed sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white dark:border-slate-800/90 dark:bg-[#0F1520] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0F1520]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Zamknij menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-64">
        {/* Top contextual bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0B0F17]/90 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
              aria-label="Otwórz nawigację"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
              {currentNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400 sm:flex tabular-nums">
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 dark:text-amber-400">
                <Award className="h-3.5 w-3.5" />
                {activeProfile.xp} XP
              </span>
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-orange-600 dark:text-orange-400">
                <Flame className="h-3.5 w-3.5" />
                {activeProfile.streakDays} {activeProfile.streakDays === 1 ? 'dzień' : 'dni'}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                handleChangeTheme(appState.theme === 'dark' ? 'light' : 'dark')
              }
              title={
                appState.theme === 'dark'
                  ? 'Przełącz na motyw jasny'
                  : 'Przełącz na motyw ciemny'
              }
              aria-label={
                appState.theme === 'dark'
                  ? 'Przełącz na motyw jasny'
                  : 'Przełącz na motyw ciemny'
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              {appState.theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Jasny</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Ciemny</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
          {section === 'dashboard' && (
            <DashboardView
              profile={activeProfile}
              onNavigate={navigateTo}
              onStartRandomExam={handleStartRandomFromDashboard}
              onOpenLesson={handleOpenLessonFromDashboard}
            />
          )}

          {section === 'lessons' && (
            <LessonsView
              profile={activeProfile}
              initialLessonId={pendingLessonId}
              readingFontSize={appState.readingFontSize}
              onTogglePartComplete={handleTogglePartComplete}
              onMarkLessonComplete={handleMarkLessonComplete}
            />
          )}

          {section === 'materials' && (
            <MaterialsView
              profile={activeProfile}
              readingFontSize={appState.readingFontSize}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {section === 'tasks' && (
            <WrittenTasksView
              profile={activeProfile}
              readingFontSize={appState.readingFontSize}
              onSaveTaskDraft={handleSaveTaskDraft}
              onSaveScheduleDraft={handleSaveScheduleDraft}
              onSetTaskStatus={handleSetTaskStatus}
            />
          )}

          {section === 'exams' && (
            <ExamsView
              profile={activeProfile}
              autoStartRandom={autoStartRandom}
              onConsumeAutoStartRandom={() => setAutoStartRandom(false)}
              onSaveExamAttempt={handleSaveExamAttempt}
            />
          )}

          {section === 'profile' && (
            <ProfileView
              profiles={appState.profiles}
              activeProfile={activeProfile}
              onSelectProfile={handleSelectProfile}
              onCreateProfile={handleCreateProfile}
              onUpdateProfileInfo={handleUpdateProfileInfo}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              appState={appState}
              onChangeTheme={handleChangeTheme}
              onChangeFontSize={handleChangeFontSize}
              onImportState={handleImportState}
              onResetActiveProfile={handleResetActiveProfile}
            />
          )}
        </main>
      </div>

      {/* Non-blocking Gamification Toast (top-right below header so bottom CTA buttons stay clear) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-6 top-20 z-50 flex max-w-sm items-start gap-3 rounded-xl border border-amber-500/40 bg-slate-900/95 px-4 py-3 text-white shadow-xl backdrop-blur-sm dark:bg-slate-800/95"
        >
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold text-amber-400">{toast.title}</p>
            {toast.subtitle && (
              <p className="mt-0.5 text-xs text-slate-300">{toast.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Zamknij powiadomienie"
            className="rounded p-0.5 text-slate-400 hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
