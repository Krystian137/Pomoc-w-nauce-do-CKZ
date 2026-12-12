import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateExamXp,
  evaluateBadges,
  getLevelInfo,
  touchDailyStreak,
} from './gamification.ts';
import type { UserProfile } from '../types.ts';

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'test-p1',
    name: 'Tester',
    targetCert: 'rzeczy',
    createdAt: '2026-01-01T00:00:00.000Z',
    xp: 0,
    streakDays: 0,
    longestStreak: 0,
    lastActiveDate: null,
    activeDates: [],
    completedLessonIds: [],
    completedPartIds: [],
    bookmarkedMaterialIds: [],
    taskProgress: {},
    examHistory: [],
    unlockedBadgeIds: [],
    ...overrides,
  };
}

test('getLevelInfo computes correct level boundaries and percentages', () => {
  const lvl1 = getLevelInfo(0);
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.progressPercent, 0);

  const lvl2 = getLevelInfo(250);
  assert.equal(lvl2.level, 2);
  assert.equal(lvl2.title, 'Asystent Dyspozytora');

  const maxLvl = getLevelInfo(9999);
  assert.equal(maxLvl.level, 8);
  assert.equal(maxLvl.nextLevelXp, null);
  assert.equal(maxLvl.progressPercent, 100);
});

test('touchDailyStreak increments consecutive days, keeps same day idempotent, and resets on gap', () => {
  let p = makeProfile();
  p = touchDailyStreak(p, '2026-05-10');
  assert.equal(p.streakDays, 1);
  assert.equal(p.longestStreak, 1);

  // Same day does not double-increment
  p = touchDailyStreak(p, '2026-05-10');
  assert.equal(p.streakDays, 1);

  // Next consecutive day increments
  p = touchDailyStreak(p, '2026-05-11');
  assert.equal(p.streakDays, 2);
  p = touchDailyStreak(p, '2026-05-12');
  assert.equal(p.streakDays, 3);
  assert.equal(p.longestStreak, 3);

  // Skipping a day resets current streak while preserving longestStreak
  p = touchDailyStreak(p, '2026-05-15');
  assert.equal(p.streakDays, 1);
  assert.equal(p.longestStreak, 3);
});

test('evaluateBadges unlocks eligible badges once and grants bonus XP', () => {
  const p = makeProfile({
    xp: 100,
    streakDays: 3,
    longestStreak: 3,
    completedLessonIds: ['day-2'],
    examHistory: [
      {
        id: 'att-1',
        examId: 'random-1',
        examTitle: 'Losowy Egzamin',
        isRandom: true,
        dateIso: '2026-05-12T10:00:00.000Z',
        score: 56,
        totalQuestions: 64,
        percentage: 88,
        passed: true,
        durationSeconds: 1200,
        xpEarned: calculateExamXp(56, true),
        moduleBreakdown: [],
      },
    ],
  });

  const first = evaluateBadges(p, 11);
  const unlockedIds = first.newlyUnlocked.map((b) => b.id);
  assert.ok(unlockedIds.includes('first-lesson'));
  assert.ok(unlockedIds.includes('first-exam'));
  assert.ok(unlockedIds.includes('exam-passed'));
  assert.ok(unlockedIds.includes('exam-master'));
  assert.ok(unlockedIds.includes('random-challenger'));
  assert.ok(unlockedIds.includes('streak-3'));
  assert.ok(first.profile.xp > 100);

  // Re-evaluating immediately grants no duplicate badges
  const second = evaluateBadges(first.profile, 11);
  assert.equal(second.newlyUnlocked.length, 0);
  assert.equal(second.profile.xp, first.profile.xp);
});
