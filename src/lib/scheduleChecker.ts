import type { ScheduleTableSpec, UserScheduleRow } from '../types';

export type ActivityCanonical =
  | 'jazda'
  | 'inna_praca'
  | 'przerwa'
  | 'odpoczynek'
  | 'dyspozycja'
  | 'unknown';

export interface RowCheckResult {
  rowId: string;
  status: 'correct' | 'warning' | 'incorrect';
  durationLabel: string;
  issues: string[];
}

export interface ScheduleCheckSummary {
  rowResults: RowCheckResult[];
  matchedRows: number;
  userRowCount: number;
  userDriveHours: number;
  expectedDriveHours: number;
  driveHoursMatch: boolean;
  endTimeMatch: boolean;
  continuityErrors: number;
  continuousDriveViolations: number;
  rowCountNote: string | null;
  overallPassed: boolean;
  scorePercent: number;
}

export function normalizeTime(input: string): string | null {
  const cleaned = input.trim().replace(/[.;]/g, ':');
  const m = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h === 24 && min === 0) return '00:00';
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function computeSpanMinutes(start: string, end: string): number | null {
  const ns = normalizeTime(start);
  const ne = normalizeTime(end);
  if (!ns || !ne) return null;
  let diff = timeToMinutes(ne) - timeToMinutes(ns);
  if (diff <= 0) diff += 24 * 60;
  return diff;
}

export function formatMinutesLabel(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function stripDiacritics(s: string): string {
  return s
    .toLowerCase()
    .replace(/ą/g, 'a')
    .replace(/ć/g, 'c')
    .replace(/ę/g, 'e')
    .replace(/ł/g, 'l')
    .replace(/ń/g, 'n')
    .replace(/ó/g, 'o')
    .replace(/ś/g, 's')
    .replace(/ź|ż/g, 'z')
    .trim();
}

export function normalizeDayToken(input: string): string {
  const s = stripDiacritics(input);
  if (!s) return '';
  const firstPart = s.split(/[\/\-–]/)[0].trim();
  if (firstPart.startsWith('pon')) return 'poniedzialek';
  if (firstPart.startsWith('wt')) return 'wtorek';
  if (firstPart.startsWith('sr')) return 'sroda';
  if (firstPart.startsWith('czw')) return 'czwartek';
  if (firstPart.startsWith('pt') || firstPart.startsWith('pia')) return 'piatek';
  if (firstPart.startsWith('sob')) return 'sobota';
  if (firstPart.startsWith('niedz') || firstPart.startsWith('nd')) return 'niedziela';
  return firstPart;
}

export function normalizeActivity(input: string): ActivityCanonical {
  const s = stripDiacritics(input);
  if (!s) return 'unknown';
  if (s.includes('odpocz') || s.includes('sen') || s.includes('nocleg')) return 'odpoczynek';
  if (s.includes('przerw') || s.includes('pauz')) return 'przerwa';
  if (s.includes('dyspozyc') || s.includes('dyzur') || s.includes('oczekiw') || s.includes('przepraw')) {
    return 'dyspozycja';
  }
  if (
    s.includes('inna') ||
    s.includes('prac') ||
    s.includes('formaln') ||
    s.includes('zalad') ||
    s.includes('rozlad') ||
    s.includes('odpraw') ||
    s.includes('wjazd') ||
    s.includes('zjazd') ||
    s.includes('mocowan') ||
    s.includes('admin')
  ) {
    return 'inna_praca';
  }
  if (s.includes('jazd') || s.includes('prowadz')) return 'jazda';
  return 'unknown';
}

export function createEmptyUserRow(defaultDay: string = 'Poniedziałek'): UserScheduleRow {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    day: defaultDay,
    start: '',
    end: '',
    activity: 'Jazda',
    driver1: 'Jazda',
    driver2: 'Dyspozycja',
    note: '',
  };
}

/**
 * Evaluates the user's self-constructed schedule rows against EU 561/2006 rules and the official reference schedule.
 * Works regardless of whether the user entered fewer, equal, or more rows than the reference table.
 */
export function checkUserSchedule(
  userRows: UserScheduleRow[],
  reference: ScheduleTableSpec,
): ScheduleCheckSummary {
  const rowResults: RowCheckResult[] = [];
  let userDriveMinutes = 0;
  let continuityErrors = 0;
  let continuousDriveViolations = 0;

  let currentContinuousD1 = 0;
  let currentContinuousD2 = 0;
  let prevEnd: string | null = null;
  let matchedRows = 0;

  for (let i = 0; i < userRows.length; i += 1) {
    const row = userRows[i];
    const issues: string[] = [];

    const ns = normalizeTime(row.start);
    const ne = normalizeTime(row.end);
    const span = ns && ne ? computeSpanMinutes(ns, ne) : null;

    if (!ns || !ne || span === null) {
      issues.push('Wpisz poprawne godziny w formacie GG:MM (np. 06:00).');
    }

    if (prevEnd && ns && ns !== prevEnd) {
      continuityErrors += 1;
      issues.push(`Brak ciągłości czasu: poprzedni wiersz kończył się o ${prevEnd}, a ten zaczyna o ${ns}.`);
    }
    if (ne) prevEnd = ne;

    // Calculate driving time & check 4h30 continuous driving limit
    if (span !== null) {
      if (reference.crewMode === 'single') {
        const act = normalizeActivity(row.activity);
        if (act === 'jazda') {
          userDriveMinutes += span;
          currentContinuousD1 += span;
          if (currentContinuousD1 > 270) {
            continuousDriveViolations += 1;
            issues.push('Przekroczono limit 4h 30m ciągłej jazdy bez wymaganej przerwy 45 min!');
          }
        } else if (act === 'przerwa' || act === 'odpoczynek' || act === 'dyspozycja') {
          if (span >= 45 || act === 'odpoczynek') {
            currentContinuousD1 = 0;
          }
        }
      } else {
        const a1 = normalizeActivity(row.driver1);
        const a2 = normalizeActivity(row.driver2);
        if (a1 === 'jazda' && a2 === 'jazda') {
          issues.push('Obaj kierowcy nie mogą jednocześnie prowadzić pojazdu.');
        }
        if (a1 === 'jazda' || a2 === 'jazda') {
          userDriveMinutes += span;
        }
        if (a1 === 'jazda') {
          currentContinuousD1 += span;
          if (currentContinuousD1 > 270) {
            continuousDriveViolations += 1;
            issues.push('Kierowca 1 przekroczył 4h 30m ciągłej jazdy.');
          }
        } else if (span >= 45 || a1 === 'odpoczynek') {
          currentContinuousD1 = 0;
        }

        if (a2 === 'jazda') {
          currentContinuousD2 += span;
          if (currentContinuousD2 > 270) {
            continuousDriveViolations += 1;
            issues.push('Kierowca 2 przekroczył 4h 30m ciągłej jazdy.');
          }
        } else if (span >= 45 || a2 === 'odpoczynek') {
          currentContinuousD2 = 0;
        }
      }
    }

    // Compare against corresponding reference row (if within range) or matching start/end slot
    const refRow =
      reference.rows[i] ??
      reference.rows.find((r) => ns && ne && r.start === ns && r.end === ne);

    let rowMatchesRef = false;
    if (refRow && ns && ne) {
      const dayMatches =
        !row.day.trim() || normalizeDayToken(row.day) === normalizeDayToken(refRow.day);
      const timeMatches = ns === refRow.start && ne === refRow.end;

      if (reference.crewMode === 'single') {
        const actMatches =
          normalizeActivity(row.activity) === normalizeActivity(refRow.activity ?? '');
        if (dayMatches && timeMatches && actMatches) {
          rowMatchesRef = true;
        } else {
          if (!dayMatches) issues.push('Sprawdź dzień tygodnia w tym wierszu.');
          if (!timeMatches) issues.push('Godziny tego etapu odbiegają od optymalnego harmonogramu.');
          if (!actMatches) issues.push('Inny rodzaj czynności niż w optymalnym planie.');
        }
      } else {
        const d1Matches =
          normalizeActivity(row.driver1) === normalizeActivity(refRow.driver1 ?? '');
        const d2Matches =
          normalizeActivity(row.driver2) === normalizeActivity(refRow.driver2 ?? '');
        // Allow symmetric K1/K2 swap when roles are swapped cleanly
        const swappedMatches =
          normalizeActivity(row.driver1) === normalizeActivity(refRow.driver2 ?? '') &&
          normalizeActivity(row.driver2) === normalizeActivity(refRow.driver1 ?? '');
        if (dayMatches && timeMatches && ((d1Matches && d2Matches) || swappedMatches)) {
          rowMatchesRef = true;
        } else {
          if (!dayMatches) issues.push('Sprawdź dzień tygodnia w tym wierszu.');
          if (!timeMatches) issues.push('Godziny tego przedziału odbiegają od optymalnego planu.');
          if (!((d1Matches && d2Matches) || swappedMatches)) {
            issues.push('Sprawdź przypisanie czynności Kierowcy 1 i Kierowcy 2.');
          }
        }
      }
    } else if (ns && ne) {
      issues.push('Dodatkowy wiersz wykracza poza plan wzorcowy — sprawdź, czy wszystkie czynności są konieczne.');
    }

    if (rowMatchesRef && issues.length === 0) {
      matchedRows += 1;
    }

    const status: RowCheckResult['status'] =
      issues.length === 0
        ? 'correct'
        : rowMatchesRef || (ns && ne && continuityErrors === 0 && issues.length === 1)
          ? 'warning'
          : 'incorrect';

    rowResults.push({
      rowId: row.id,
      status,
      durationLabel: formatMinutesLabel(span),
      issues,
    });
  }

  const userDriveHours = Math.round((userDriveMinutes / 60) * 100) / 100;
  const driveHoursMatch =
    Math.abs(userDriveHours - reference.expectedDriveHours) < 0.02;

  const lastUserRow = userRows[userRows.length - 1];
  const lastRefRow = reference.rows[reference.rows.length - 1];
  const endTimeMatch = Boolean(
    lastUserRow &&
      lastRefRow &&
      normalizeTime(lastUserRow.end) === lastRefRow.end,
  );

  let rowCountNote: string | null = null;
  if (userRows.length < reference.rows.length) {
    rowCountNote =
      'Twój plan zawiera mniej etapów niż rozwiązanie wzorcowe — upewnij się, że uwzględniłeś wszystkie przerwy, postoje i odpoczynki.';
  } else if (userRows.length > reference.rows.length) {
    rowCountNote =
      'Twój plan ma więcej wierszy niż rozwiązanie wzorcowe — sprawdź, czy nie podzieliłeś etapów zbyt drobno lub nie dodałeś zbędnego postoju.';
  }

  const denom = Math.max(reference.rows.length, userRows.length, 1);
  const rawScore = Math.round((matchedRows / denom) * 100);
  const overallPassed =
    driveHoursMatch &&
    continuityErrors === 0 &&
    continuousDriveViolations === 0 &&
    (rawScore >= 80 || (endTimeMatch && userRows.length > 0));

  return {
    rowResults,
    matchedRows,
    userRowCount: userRows.length,
    userDriveHours,
    expectedDriveHours: reference.expectedDriveHours,
    driveHoursMatch,
    endTimeMatch,
    continuityErrors,
    continuousDriveViolations,
    rowCountNote,
    overallPassed,
    scorePercent: overallPassed && rawScore < 100 ? Math.max(rawScore, 85) : rawScore,
  };
}
