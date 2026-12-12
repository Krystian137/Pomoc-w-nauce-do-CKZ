import type { AppState, ThemeMode, UserProfile } from '../types';

export const STORAGE_KEY = 'ckz_trener_state_v1';
export const THEME_KEY = 'ckz_trener_theme';

export function createDefaultProfile(
  name: string = 'Kursant CKZ',
  targetCert: UserProfile['targetCert'] = 'rzeczy',
): UserProfile {
  return {
    id: `profile-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Kursant CKZ',
    targetCert,
    createdAt: new Date().toISOString(),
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
  };
}

export function createInitialAppState(): AppState {
  const defaultProfile = createDefaultProfile('Kursant CKZ', 'rzeczy');
  return {
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile],
    theme: 'dark',
    readingFontSize: 'normal',
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
      return createInitialAppState();
    }
    const validProfiles = parsed.profiles.filter(
      (p): p is UserProfile => Boolean(p && typeof p.id === 'string' && typeof p.name === 'string'),
    );
    if (validProfiles.length === 0) return createInitialAppState();

    const activeId = validProfiles.some((p) => p.id === parsed.activeProfileId)
      ? (parsed.activeProfileId as string)
      : validProfiles[0].id;

    return {
      activeProfileId: activeId,
      profiles: validProfiles,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      readingFontSize: parsed.readingFontSize === 'large' ? 'large' : 'normal',
    };
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(THEME_KEY, state.theme);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.add('theme-transition');
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  window.setTimeout(() => {
    root.classList.remove('theme-transition');
  }, 240);
}

export function validateImportedState(rawJson: string): AppState | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
      return null;
    }
    const validProfiles = parsed.profiles.filter(
      (p): p is UserProfile =>
        Boolean(
          p &&
            typeof p.id === 'string' &&
            typeof p.name === 'string' &&
            typeof p.xp === 'number' &&
            Array.isArray(p.examHistory),
        ),
    );
    if (validProfiles.length === 0) return null;

    const activeProfileId = validProfiles.some((p) => p.id === parsed.activeProfileId)
      ? (parsed.activeProfileId as string)
      : validProfiles[0].id;

    return {
      activeProfileId,
      profiles: validProfiles,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      readingFontSize: parsed.readingFontSize === 'large' ? 'large' : 'normal',
    };
  } catch {
    return null;
  }
}
