import type { BadgeDefinition, UserProfile } from '../types';

export interface LevelInfo {
  level: number;
  title: string;
  currentXp: number;
  levelStartXp: number;
  nextLevelXp: number | null;
  progressPercent: number;
}

export const LEVEL_THRESHOLDS: Array<{ level: number; minXp: number; title: string }> = [
  { level: 1, minXp: 0, title: 'Kursant CKZ' },
  { level: 2, minXp: 250, title: 'Asystent Dyspozytora' },
  { level: 3, minXp: 650, title: 'Planista Tras' },
  { level: 4, minXp: 1200, title: 'Specjalista Transportu' },
  { level: 5, minXp: 2000, title: 'Koordynator Floty' },
  { level: 6, minXp: 3100, title: 'Menedżer Logistyki' },
  { level: 7, minXp: 4500, title: 'Ekspert CKZ' },
  { level: 8, minXp: 6500, title: 'Zarządzający Transportem' },
];

export const XP_REWARDS = {
  lessonPartComplete: 25,
  lessonDayComplete: 60,
  writtenTaskMastered: 80,
  examCorrectAnswer: 5,
  examCompletedBonus: 100,
  examPassedBonus: 120,
} as const;

export const BADGES: BadgeDefinition[] = [
  {
    id: 'first-lesson',
    title: 'Pierwszy krok za kierownicą',
    description: 'Ukończ pierwszą lekcję z harmonogramu kursu.',
    icon: 'BookOpen',
    xpReward: 50,
    conditionLabel: 'Ukończ 1 lekcję',
  },
  {
    id: 'five-lessons',
    title: 'Systematyczny kursant',
    description: 'Ukończ 5 lekcji kursu CKZ.',
    icon: 'Layers',
    xpReward: 120,
    conditionLabel: 'Ukończ 5 lekcji',
  },
  {
    id: 'all-lessons',
    title: 'Mistrz teorii',
    description: 'Ukończ wszystkie 11 lekcji kursu CKZ.',
    icon: 'GraduationCap',
    xpReward: 300,
    conditionLabel: 'Ukończ wszystkie 11 lekcji',
  },
  {
    id: 'first-task',
    title: 'Pierwsze rozliczenie',
    description: 'Opanuj pierwsze zadanie pisemne z części praktycznej.',
    icon: 'PenTool',
    xpReward: 60,
    conditionLabel: 'Opanuj 1 zadanie pisemne',
  },
  {
    id: 'five-tasks',
    title: 'Praktyk CKZ',
    description: 'Opanuj co najmniej 5 zadań pisemnych (czas pracy, płace lub leasing).',
    icon: 'Calculator',
    xpReward: 150,
    conditionLabel: 'Opanuj 5 zadań pisemnych',
  },
  {
    id: 'first-exam',
    title: 'Chrzest bojowy',
    description: 'Ukończ pierwszy pełny egzamin testowy i zapisz wynik.',
    icon: 'ClipboardCheck',
    xpReward: 80,
    conditionLabel: 'Ukończ 1 pełny egzamin',
  },
  {
    id: 'exam-passed',
    title: 'Wynik pozytywny',
    description: 'Zdaj pełny egzamin testowy z wynikiem co najmniej 60%.',
    icon: 'Award',
    xpReward: 140,
    conditionLabel: 'Uzyskaj ≥ 60% na egzaminie',
  },
  {
    id: 'exam-master',
    title: 'Bezkonkurencyjny',
    description: 'Osiągnij wynik co najmniej 85% na pełnym egzaminie testowym.',
    icon: 'Trophy',
    xpReward: 250,
    conditionLabel: 'Uzyskaj ≥ 85% na egzaminie',
  },
  {
    id: 'random-challenger',
    title: 'Gotowy na los',
    description: 'Ukończ losowy egzamin z 64 pytań z całej bazy CKZ.',
    icon: 'Shuffle',
    xpReward: 100,
    conditionLabel: 'Ukończ 1 losowy egzamin',
  },
  {
    id: 'streak-3',
    title: 'Seria 3 dni',
    description: 'Ucz się regularnie przez 3 kolejne dni bez przerwy.',
    icon: 'Flame',
    xpReward: 90,
    conditionLabel: '3 dni nauki z rzędu',
  },
  {
    id: 'streak-7',
    title: 'Tydzień w trasie',
    description: 'Utrzymaj codzienną serię nauki przez 7 dni z rzędu.',
    icon: 'Zap',
    xpReward: 220,
    conditionLabel: '7 dni nauki z rzędu',
  },
  {
    id: 'exam-collector',
    title: 'Weteran testów',
    description: 'Ukończ co najmniej 3 pełne zestawy egzaminacyjne.',
    icon: 'ShieldCheck',
    xpReward: 200,
    conditionLabel: 'Ukończ 3 egzaminy testowe',
  },
];

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = LEVEL_THRESHOLDS[0];
  let next: { level: number; minXp: number; title: string } | null = null;

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (safeXp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] ?? null;
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      currentXp: safeXp,
      levelStartXp: current.minXp,
      nextLevelXp: null,
      progressPercent: 100,
    };
  }

  const span = next.minXp - current.minXp;
  const gained = safeXp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    level: current.level,
    title: current.title,
    currentXp: safeXp,
    levelStartXp: current.minXp,
    nextLevelXp: next.minXp,
    progressPercent,
  };
}

export function getTodayDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function diffDays(earlierIso: string, laterIso: string): number {
  const [ey, em, ed] = earlierIso.split('-').map(Number);
  const [ly, lm, ld] = laterIso.split('-').map(Number);
  const t1 = Date.UTC(ey, em - 1, ed);
  const t2 = Date.UTC(ly, lm - 1, ld);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function touchDailyStreak(
  profile: UserProfile,
  todayStr: string = getTodayDateString(),
): UserProfile {
  const activeDates = profile.activeDates.includes(todayStr)
    ? profile.activeDates
    : [...profile.activeDates, todayStr].slice(-60);

  if (profile.lastActiveDate === todayStr) {
    return { ...profile, activeDates };
  }

  let nextStreak = 1;
  if (profile.lastActiveDate) {
    const gap = diffDays(profile.lastActiveDate, todayStr);
    if (gap === 1) {
      nextStreak = profile.streakDays + 1;
    } else if (gap === 0) {
      nextStreak = Math.max(1, profile.streakDays);
    } else {
      nextStreak = 1;
    }
  }

  return {
    ...profile,
    streakDays: nextStreak,
    longestStreak: Math.max(profile.longestStreak, nextStreak),
    lastActiveDate: todayStr,
    activeDates,
  };
}

export function calculateExamXp(score: number, passed: boolean): number {
  return (
    score * XP_REWARDS.examCorrectAnswer +
    XP_REWARDS.examCompletedBonus +
    (passed ? XP_REWARDS.examPassedBonus : 0)
  );
}

/**
 * Evaluates newly unlocked badges for a profile and adds their bonus XP.
 */
export function evaluateBadges(
  profile: UserProfile,
  totalLessonsCount: number = 11,
): { profile: UserProfile; newlyUnlocked: BadgeDefinition[] } {
  const masteredTasksCount = Object.values(profile.taskProgress).filter(
    (t) => t.status === 'mastered',
  ).length;
  const examsCount = profile.examHistory.length;
  const hasPassedExam = profile.examHistory.some((e) => e.passed);
  const hasHighExam = profile.examHistory.some((e) => e.percentage >= 85);
  const hasRandomExam = profile.examHistory.some((e) => e.isRandom);

  const checks: Record<string, boolean> = {
    'first-lesson': profile.completedLessonIds.length >= 1,
    'five-lessons': profile.completedLessonIds.length >= 5,
    'all-lessons': profile.completedLessonIds.length >= totalLessonsCount,
    'first-task': masteredTasksCount >= 1,
    'five-tasks': masteredTasksCount >= 5,
    'first-exam': examsCount >= 1,
    'exam-passed': hasPassedExam,
    'exam-master': hasHighExam,
    'random-challenger': hasRandomExam,
    'streak-3': profile.longestStreak >= 3 || profile.streakDays >= 3,
    'streak-7': profile.longestStreak >= 7 || profile.streakDays >= 7,
    'exam-collector': examsCount >= 3,
  };

  const newlyUnlocked: BadgeDefinition[] = [];
  let bonusXp = 0;

  for (const badge of BADGES) {
    if (!profile.unlockedBadgeIds.includes(badge.id) && checks[badge.id]) {
      newlyUnlocked.push(badge);
      bonusXp += badge.xpReward;
    }
  }

  if (newlyUnlocked.length === 0) {
    return { profile, newlyUnlocked: [] };
  }

  return {
    profile: {
      ...profile,
      xp: profile.xp + bonusXp,
      unlockedBadgeIds: [
        ...profile.unlockedBadgeIds,
        ...newlyUnlocked.map((b) => b.id),
      ],
    },
    newlyUnlocked,
  };
}
