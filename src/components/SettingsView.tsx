import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Type,
  Upload,
} from 'lucide-react';
import { EXAMS, LESSONS, MATERIALS, WRITTEN_TASKS } from '../data';
import {
  buildPythonDatabaseJson,
  buildPythonDesktopScript,
  buildWindowsBatLauncher,
  triggerFileDownload,
} from '../lib/pythonExporter';
import type { AppState, ThemeMode } from '../types';

interface SettingsViewProps {
  appState: AppState;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeFontSize: (size: 'normal' | 'large') => void;
  onImportState: (rawJson: string) => boolean;
  onResetActiveProfile: () => void;
}

export function SettingsView({
  appState,
  onChangeTheme,
  onChangeFontSize,
  onImportState,
  onResetActiveProfile,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExportBackup = () => {
    triggerFileDownload(
      `trener-ckz-kopia-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(appState, null, 2),
      'application/json;charset=utf-8',
    );
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportState(String(reader.result ?? ''));
      setImportFeedback(
        ok
          ? 'Pomyślnie wczytano kopię zapasową profili i wyników.'
          : 'Niepoprawny plik kopii zapasowej JSON.',
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadPythonApp = () => {
    triggerFileDownload('ckz_trener.py', buildPythonDesktopScript(), 'text/x-python;charset=utf-8');
  };

  const handleDownloadPythonData = () => {
    const json = buildPythonDatabaseJson({
      exams: EXAMS,
      lessons: LESSONS,
      materials: MATERIALS,
      tasks: WRITTEN_TASKS,
    });
    triggerFileDownload('ckz_baza.json', json, 'application/json;charset=utf-8');
  };

  const handleDownloadWindowsBat = () => {
    triggerFileDownload('uruchom_windows.bat', buildWindowsBatLauncher(), 'text/plain;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Ustawienia i wersja Windows (Python)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Dostosuj wygląd aplikacji, wykonaj kopię zapasową profilu lub pobierz samodzielną wersję desktopową w języku Python dla systemu Windows.
        </p>
      </div>

      {/* Theme Switcher */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Motyw kolorystyczny
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Domyślny motyw ciemny redukuje zmęczenie oczu podczas długiej nauki. W każdej chwili możesz płynnie przełączyć na motyw jasny.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition cursor-pointer ${
              appState.theme === 'dark'
                ? 'border-amber-500 bg-amber-500/12 ring-1 ring-amber-500/40'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
                <Moon className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Motyw ciemny (domyślny)
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Ciemny grafit i bursztynowe akcenty
                </p>
              </div>
            </div>
            {appState.theme === 'dark' && (
              <CheckCircle2 className="h-5 w-5 text-amber-500 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition cursor-pointer ${
              appState.theme === 'light'
                ? 'border-amber-500 bg-amber-500/12 ring-1 ring-amber-500/40'
                : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-amber-600">
                <Sun className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Motyw jasny
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Wysoki kontrast do czytania w dzień
                </p>
              </div>
            </div>
            {appState.theme === 'light' && (
              <CheckCircle2 className="h-5 w-5 text-amber-600 shrink-0" />
            )}
          </button>
        </div>

        {/* Font size */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Type className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Rozmiar tekstu w lekcjach i materiałach CKZ
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dostosuj wygodę czytania długich opracowań
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => onChangeFontSize('normal')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                appState.readingFontSize === 'normal'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Standardowy
            </button>
            <button
              type="button"
              onClick={() => onChangeFontSize('large')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                appState.readingFontSize === 'large'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Powiększony
            </button>
          </div>
        </div>
      </section>

      {/* Downloadable Python Desktop App for Windows */}
      <section className="rounded-2xl border border-amber-500/35 bg-white p-6 dark:border-amber-500/30 dark:bg-slate-900/75">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Monitor className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Aplikacja desktopowa w języku Python (Windows)
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Pobierz pełną aplikację okienkową w Pythonie 3 (Tkinter) wraz ze wszystkimi Twoimi materiałami CKZ, lekcjami, zadaniami pisemnymi i bazą 447 pytań egzaminacyjnych. Nie wymaga instalacji żadnych dodatkowych pakietów (działa na czystym Pythonie dla Windows).
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadPythonApp}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            1. Pobierz ckz_trener.py
          </button>
          <button
            type="button"
            onClick={handleDownloadPythonData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            2. Pobierz bazę ckz_baza.json
          </button>
          <button
            type="button"
            onClick={handleDownloadWindowsBat}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            3. Pobierz uruchom_windows.bat
          </button>
        </div>

        <ol className="mt-4 list-decimal space-y-1 pl-5 text-xs text-slate-600 dark:text-slate-400">
          <li>Zapisz wszystkie trzy pobrane pliki w jednym folderze na komputerze z systemem Windows.</li>
          <li>Upewnij się, że masz zainstalowany Python 3.9+ (z domyślną biblioteką Tkinter).</li>
          <li>Kliknij dwukrotnie plik <code className="font-mono text-slate-900 dark:text-slate-200">uruchom_windows.bat</code>, aby uruchomić aplikację okienkową offline.</li>
        </ol>
      </section>

      {/* Backup & Reset */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-slate-900/75">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Kopia zapasowa i zarządzanie danymi
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Wyniki egzaminów, postępy lekcji, brudnopisy zadań i odznaki zapisywane są lokalnie w przeglądarce. Możesz je wyeksportować do pliku JSON i przenieść na inny komputer.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Eksportuj postępy (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            Importuj kopię (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-400 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Wyzeruj aktywny profil
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5">
              <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                Na pewno wyzerować?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetActiveProfile();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                Tak, wyzeruj
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                Anuluj
              </button>
            </div>
          )}
        </div>

        {importFeedback && (
          <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-300">
            {importFeedback}
          </p>
        )}
      </section>
    </div>
  );
}
