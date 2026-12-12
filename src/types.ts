export type ThemeMode = 'dark' | 'light';

export type AppSection =
  | 'dashboard'
  | 'lessons'
  | 'materials'
  | 'tasks'
  | 'exams'
  | 'profile'
  | 'settings';

export interface ExamQuestion {
  id: string;
  number: number;
  originalNumber: number;
  prompt: string;
  options: string[];
  correctIndices: number[];
  module: string;
  explanation: string;
}

export interface ExamSet {
  id: string;
  number: number;
  title: string;
  description: string;
  questionCount: number;
  topModules: string[];
  questions: ExamQuestion[];
  isRandom?: boolean;
}

export interface LessonPart {
  id: string;
  partNumber: number;
  title: string;
  content: string;
  keyPoints: string[];
}

export interface LessonDay {
  id: string;
  dayNumber: number;
  lessonNumber: number;
  label: string;
  title: string;
  subtitle: string;
  category: string;
  estimatedMinutes: number;
  hasInfographic: boolean;
  parts: LessonPart[];
}

export interface MaterialSection {
  id: string;
  title: string;
  content: string;
}

export interface MaterialGuide {
  id: string;
  title: string;
  summary: string;
  moduleCode: string;
  sectionCount: number;
  estimatedMinutes: number;
  sections: MaterialSection[];
}

export type TaskCategoryCode = 'CP' | 'PROM' | 'OBSADA' | 'W' | 'L';

export interface ScheduleRow {
  day: string;
  start: string;
  end: string;
  duration: string;
  activity?: string;
  driver1?: string;
  driver2?: string;
  note: string;
}

export interface ScheduleTableSpec {
  id: string;
  title: string;
  crewMode: 'single' | 'double';
  expectedDriveHours: number;
  summaryNote: string;
  rows: ScheduleRow[];
}

export interface UserScheduleRow {
  id: string;
  day: string;
  start: string;
  end: string;
  activity: string;
  driver1: string;
  driver2: string;
  note: string;
}

export interface WrittenTask {
  id: string;
  code: string;
  number: number;
  title: string;
  subtitle: string;
  category: string;
  categoryCode: TaskCategoryCode;
  statement: string;
  solution: string;
  highlights: string[];
  scheduleTables?: ScheduleTableSpec[];
}

export interface PdfAttachment {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  url: string;
}

export interface ModuleBreakdownItem {
  module: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface ExamAttemptRecord {
  id: string;
  examId: string;
  examTitle: string;
  isRandom: boolean;
  dateIso: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  durationSeconds: number;
  xpEarned: number;
  moduleBreakdown: ModuleBreakdownItem[];
}

export type TaskStatus = 'unstarted' | 'review' | 'mastered';

export interface TaskUserProgress {
  draft: string;
  status: TaskStatus;
  updatedAt: string;
  scheduleDrafts?: Record<string, UserScheduleRow[]>;
}

export interface UserProfile {
  id: string;
  name: string;
  targetCert: 'rzeczy' | 'osoby' | 'oba';
  createdAt: string;
  xp: number;
  streakDays: number;
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  activeDates: string[]; // YYYY-MM-DD list
  completedLessonIds: string[];
  completedPartIds: string[];
  bookmarkedMaterialIds: string[];
  taskProgress: Record<string, TaskUserProgress>;
  examHistory: ExamAttemptRecord[];
  unlockedBadgeIds: string[];
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  conditionLabel: string;
}

export interface AppState {
  activeProfileId: string;
  profiles: UserProfile[];
  theme: ThemeMode;
  readingFontSize: 'normal' | 'large';
}
