import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  checkUserSchedule,
  computeSpanMinutes,
  createEmptyUserRow,
  formatMinutesLabel,
  normalizeTime,
} from '../lib/scheduleChecker';
import type {
  ScheduleCheckSummary,
} from '../lib/scheduleChecker';
import type { ScheduleTableSpec, UserScheduleRow } from '../types';

const DAY_OPTIONS = [
  'Poniedziałek',
  'Poniedziałek / Wtorek',
  'Wtorek',
  'Wtorek / Środa',
  'Środa',
  'Środa / Czwartek',
  'Czwartek',
  'Czwartek / Piątek',
  'Piątek',
  'Piątek / Sobota',
  'Sobota',
  'Niedziela',
];

const SINGLE_ACTIVITY_OPTIONS = [
  'Jazda',
  'Inna praca',
  'Przerwa',
  'Odpoczynek dzienny',
  'Odpoczynek na promie',
  'Dyspozycja',
];

const DOUBLE_ACTIVITY_OPTIONS = [
  'Jazda',
  'Dyspozycja',
  'Inna praca',
  'Przerwa',
  'Odpoczynek dzienny',
];

function activityTone(act: string): string {
  const s = act.toLowerCase();
  if (s.includes('jazd')) {
    return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
  }
  if (s.includes('odpocz')) {
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  }
  if (s.includes('przerw')) {
    return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';
  }
  if (s.includes('dyspozyc')) {
    return 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30';
  }
  return 'bg-slate-200/80 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700';
}

interface ScheduleTableEditorProps {
  spec: ScheduleTableSpec;
  rows: UserScheduleRow[];
  onChangeRows: (nextRows: UserScheduleRow[]) => void;
}

export function ScheduleTableEditor({
  spec,
  rows,
  onChangeRows,
}: ScheduleTableEditorProps) {
  const [checkResult, setCheckResult] = useState<ScheduleCheckSummary | null>(null);

  const safeRows = useMemo(
    () =>
      rows.length > 0
        ? rows
        : [createEmptyUserRow(spec.rows[0]?.day ?? 'Poniedziałek')],
    [rows, spec.rows],
  );

  const updateRow = (
    rowId: string,
    field: keyof UserScheduleRow,
    value: string,
  ) => {
    const next = safeRows.map((r) =>
      r.id === rowId ? { ...r, [field]: value } : r,
    );
    onChangeRows(next);
    if (checkResult) setCheckResult(null);
  };

  const handleAddRow = () => {
    const last = safeRows[safeRows.length - 1];
    const nextRow = createEmptyUserRow(last?.day || 'Poniedziałek');
    if (last?.end && normalizeTime(last.end)) {
      nextRow.start = normalizeTime(last.end) ?? last.end;
      // If previous day was a cross-midnight label like "Poniedziałek / Wtorek", advance to second day
      if (last.day.includes('/')) {
        const secondDay = last.day.split('/')[1]?.trim();
        if (secondDay) nextRow.day = secondDay;
      }
    }
    onChangeRows([...safeRows, nextRow]);
    setCheckResult(null);
  };

  const handleRemoveRow = (rowId: string) => {
    if (safeRows.length <= 1) {
      onChangeRows([createEmptyUserRow(spec.rows[0]?.day ?? 'Poniedziałek')]);
    } else {
      onChangeRows(safeRows.filter((r) => r.id !== rowId));
    }
    setCheckResult(null);
  };

  const handleClearTable = () => {
    onChangeRows([createEmptyUserRow(spec.rows[0]?.day ?? 'Poniedziałek')]);
    setCheckResult(null);
  };

  const handleCheck = () => {
    setCheckResult(checkUserSchedule(safeRows, spec));
  };

  const isDouble = spec.crewMode === 'double';
  const resultByRowId = useMemo(() => {
    const map = new Map<string, ScheduleCheckSummary['rowResults'][number]>();
    if (checkResult) {
      for (const r of checkResult.rowResults) {
        map.set(r.rowId, r);
      }
    }
    return map;
  }, [checkResult]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-slate-900/75">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            Interaktywna tabela harmonogramu •{' '}
            {isDouble ? 'Załoga dwuosobowa (K1 / K2)' : 'Jeden kierowca'}
          </p>
          <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
            {spec.title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Dodawaj kolejne wiersze samodzielnie w miarę układania planu — system nie podpowiada liczby wierszy przed sprawdzeniem.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearTable}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Wyczyść tabelę
        </button>
      </div>

      {/* Editable Grid Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="py-2 pr-2 font-semibold w-8">#</th>
              <th className="py-2 pr-2 font-semibold w-40">Dzień</th>
              <th className="py-2 pr-2 font-semibold w-24">Od</th>
              <th className="py-2 pr-2 font-semibold w-24">Do</th>
              <th className="py-2 pr-2 font-semibold w-20">Czas</th>
              {isDouble ? (
                <>
                  <th className="py-2 pr-2 font-semibold w-40">Kierowca 1</th>
                  <th className="py-2 pr-2 font-semibold w-40">Kierowca 2</th>
                </>
              ) : (
                <th className="py-2 pr-2 font-semibold w-44">Czynność</th>
              )}
              <th className="py-2 pr-2 font-semibold">Opis / notatka (opcjonalnie)</th>
              <th className="py-2 w-14 text-right font-semibold">Stan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {safeRows.map((row, idx) => {
              const span = computeSpanMinutes(row.start, row.end);
              const rowCheck = resultByRowId.get(row.id);

              return (
                <React.Fragment key={row.id}>
                  <tr
                    className={
                      rowCheck?.status === 'correct'
                        ? 'bg-emerald-500/5'
                        : rowCheck?.status === 'incorrect'
                          ? 'bg-rose-500/8'
                          : rowCheck?.status === 'warning'
                            ? 'bg-amber-500/8'
                            : ''
                    }
                  >
                    <td className="py-2 pr-2 font-mono text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>

                    <td className="py-2 pr-2">
                      <select
                        aria-label={`Wiersz ${idx + 1} dzień`}
                        value={row.day}
                        onChange={(e) => updateRow(row.id, 'day', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
                      >
                        {DAY_OPTIONS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        aria-label={`Wiersz ${idx + 1} godzina rozpoczęcia`}
                        value={row.start}
                        onChange={(e) => updateRow(row.id, 'start', e.target.value)}
                        placeholder="06:00"
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 font-mono text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
                      />
                    </td>

                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        aria-label={`Wiersz ${idx + 1} godzina zakończenia`}
                        value={row.end}
                        onChange={(e) => updateRow(row.id, 'end', e.target.value)}
                        placeholder="07:30"
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 font-mono text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
                      />
                    </td>

                    <td className="py-2 pr-2 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                      {formatMinutesLabel(span)}
                    </td>

                    {isDouble ? (
                      <>
                        <td className="py-2 pr-2">
                          <select
                            aria-label={`Wiersz ${idx + 1} Kierowca 1`}
                            value={row.driver1}
                            onChange={(e) =>
                              updateRow(row.id, 'driver1', e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
                          >
                            {DOUBLE_ACTIVITY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <select
                            aria-label={`Wiersz ${idx + 1} Kierowca 2`}
                            value={row.driver2}
                            onChange={(e) =>
                              updateRow(row.id, 'driver2', e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
                          >
                            {DOUBLE_ACTIVITY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                      </>
                    ) : (
                      <td className="py-2 pr-2">
                        <select
                          aria-label={`Wiersz ${idx + 1} czynność`}
                          value={row.activity}
                          onChange={(e) =>
                            updateRow(row.id, 'activity', e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
                        >
                          {SINGLE_ACTIVITY_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                    )}

                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        aria-label={`Wiersz ${idx + 1} opis`}
                        value={row.note}
                        onChange={(e) => updateRow(row.id, 'note', e.target.value)}
                        placeholder="np. formalności, załadunek..."
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
                      />
                    </td>

                    <td className="py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {rowCheck?.status === 'correct' && (
                          <CheckCircle2
                            className="h-4 w-4 text-emerald-500"
                            aria-label="Wiersz poprawny"
                          />
                        )}
                        {rowCheck?.status === 'warning' && (
                          <AlertTriangle
                            className="h-4 w-4 text-amber-500"
                            aria-label="Wiersz wymaga uwagi"
                          />
                        )}
                        {rowCheck?.status === 'incorrect' && (
                          <XCircle
                            className="h-4 w-4 text-rose-500"
                            aria-label="Wiersz błędny"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          aria-label={`Usuń wiersz ${idx + 1}`}
                          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600 dark:hover:bg-slate-800 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Inline per-row feedback when checked and issues exist */}
                  {rowCheck && rowCheck.issues.length > 0 && (
                    <tr className="bg-rose-500/5">
                      <td colSpan={isDouble ? 9 : 8} className="px-3 py-1.5 text-[11px] text-rose-700 dark:text-rose-300">
                        Wiersz {idx + 1}: {rowCheck.issues.join(' • ')}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add row + Check actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleAddRow}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Dodaj wiersz
        </button>

        <button
          type="button"
          onClick={handleCheck}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 cursor-pointer"
        >
          <ClipboardCheck className="h-3.5 w-3.5" />
          Sprawdź moją tabelę
        </button>
      </div>

      {/* Verification Summary Banner */}
      {checkResult && (
        <div
          className={`mt-4 rounded-xl border p-4 text-xs ${
            checkResult.overallPassed
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100'
              : 'border-amber-500/40 bg-amber-500/10 text-slate-900 dark:text-amber-100'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-bold">
              {checkResult.overallPassed
                ? 'Harmonogram poprawny i zgodny z przepisami WE 561/2006!'
                : 'Wykryto rozbieżności w harmonogramie — sprawdź zaznaczone wiersze.'}
            </span>
            <span className="font-mono font-bold tabular-nums">
              Zgodność: {checkResult.scorePercent}%
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-slate-700 dark:text-slate-300 tabular-nums">
            <span>
              Łączny czas jazdy w Twojej tabeli:{' '}
              <strong
                className={
                  checkResult.driveHoursMatch
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-600 dark:text-rose-400'
                }
              >
                {checkResult.userDriveHours}h
              </strong>{' '}
              (wymagane: {checkResult.expectedDriveHours}h)
            </span>
            <span>
              Błędy ciągłości godzin:{' '}
              <strong>{checkResult.continuityErrors}</strong>
            </span>
            <span>
              Przekroczenia 4,5h jazdy ciągłej:{' '}
              <strong>{checkResult.continuousDriveViolations}</strong>
            </span>
          </div>

          {checkResult.rowCountNote && (
            <p className="mt-2 font-medium text-amber-800 dark:text-amber-200">
              {checkResult.rowCountNote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface ReferenceScheduleTableProps {
  spec: ScheduleTableSpec;
}

export function ReferenceScheduleTable({ spec }: ReferenceScheduleTableProps) {
  const isDouble = spec.crewMode === 'double';

  return (
    <div className="rounded-xl border border-emerald-500/30 bg-white p-4 dark:bg-slate-900/90">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
        <h4 className="font-display text-sm font-bold text-slate-900 dark:text-emerald-200">
          {spec.title}
        </h4>
        <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
          Suma jazdy: {spec.expectedDriveHours}h
        </span>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="py-2 pr-3 font-semibold">Lp.</th>
              <th className="py-2 pr-3 font-semibold">Dzień</th>
              <th className="py-2 pr-3 font-semibold">Godziny</th>
              <th className="py-2 pr-3 font-semibold">Czas</th>
              {isDouble ? (
                <>
                  <th className="py-2 pr-3 font-semibold">Kierowca 1</th>
                  <th className="py-2 pr-3 font-semibold">Kierowca 2</th>
                </>
              ) : (
                <th className="py-2 pr-3 font-semibold">Czynność</th>
              )}
              <th className="py-2 font-semibold">Szczegóły / uzasadnienie</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {spec.rows.map((row, idx) => (
              <tr
                key={idx}
                className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <td className="py-2.5 pr-3 font-mono text-slate-400 tabular-nums">
                  {idx + 1}
                </td>
                <td className="py-2.5 pr-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                  {row.day}
                </td>
                <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                  {row.start} – {row.end}
                </td>
                <td className="py-2.5 pr-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                  {row.duration}
                </td>
                {isDouble ? (
                  <>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${activityTone(
                          row.driver1 ?? '',
                        )}`}
                      >
                        {row.driver1}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${activityTone(
                          row.driver2 ?? '',
                        )}`}
                      >
                        {row.driver2}
                      </span>
                    </td>
                  </>
                ) : (
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${activityTone(
                        row.activity ?? '',
                      )}`}
                    >
                      {row.activity}
                    </span>
                  </td>
                )}
                <td className="py-2.5 text-slate-700 dark:text-slate-300">
                  {row.note}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {spec.summaryNote && (
        <p className="mt-3 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
          {spec.summaryNote}
        </p>
      )}
    </div>
  );
}
