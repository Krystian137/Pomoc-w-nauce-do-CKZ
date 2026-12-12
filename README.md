# Trener CKZ — Pomoc w nauce do egzaminu CKZ

[![Deploy to GitHub Pages](https://github.com/Krystian137/Pomoc-w-nauce-do-CKZ/actions/workflows/deploy.yml/badge.svg)](https://github.com/Krystian137/Pomoc-w-nauce-do-CKZ/actions/workflows/deploy.yml)

Interaktywna aplikacja webowa w **React 19 + TypeScript + Vite + Tailwind CSS 4** stworzona do nauki i przygotowania do egzaminu na **Certyfikat Kompetencji Zawodowych (CKZ)** w transporcie drogowym (rzeczy i osób).

## Funkcjonalności

- **Dashboard postępów (`DashboardView`)** — szybki podgląd dziennego celu nauki, serii dni (streak), ukończonych lekcji i wyników egzaminów próbnych.
- **Lekcje dzienne (`LessonsView`)** — uporządkowany harmonogram nauki z podziałem na dni i śledzeniem postępu w `localStorage`.
- **Pełne materiały CKZ (`MaterialsView`)** — baza wiedzy z działów egzaminacyjnych (czas pracy kierowców, prawo podatkowe, handlowe, dostęp do rynku, bezpieczeństwo drogowe, finanse, transport osób) z wyszukiwaniem.
- **Egzaminy testowe (`ExamsView` + `examEngine.ts`)** — pełne egzaminy próbne oraz losowe sesje pytań z natychmiastową oceną, wyjaśnieniami odpowiedzi i analizą błędów.
- **Zadania praktyczne i grafik kierowców (`WrittenTasksView` + `ScheduleTableWorkspace` + `scheduleChecker.ts`)** — zadania pisemne z kluczami odpowiedzi oraz interaktywna tabela czasu pracy kierowców z automatyczną walidacją norm jazdy, przerw i odpoczynków (Rozporządzenie WE 561/2006).
- **System gamifikacji i profil (`ProfileView` + `gamification.ts`)** — punkty XP, poziomy, odznaki i statystyki nauki.
- **Ustawienia i eksport danych (`SettingsView` + `storage.ts`)** — zarządzanie zapisanym postępem nauki w przeglądarce.

## Stack technologiczny

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Motion, Lucide Icons
- **Architektura danych:** ustrukturyzowane zbiory JSON (`src/data/lessons.json`, `materials.json`, `exams.json`, `tasks.json`), persystencja w `localStorage`
- **Logika domenowa i testy:** `src/lib/examEngine.ts`, `scheduleChecker.ts`, `gamification.ts` + testy jednostkowe (`*.test.ts`)
- **CI/CD:** GitHub Actions (type-check + build + automatyczny deploy na **GitHub Pages**)

## Uruchomienie lokalne

```bash
npm install
npm run dev
```

Aplikacja uruchomi się domyślnie pod adresem `http://localhost:3000`.

### Budowanie i sprawdzanie typów

```bash
npm run lint   # sprawdzenie TypeScript (tsc --noEmit)
npm run build  # produkcyjny build do katalogu dist/
```

## Wdrożenie na GitHub Pages

Repozytorium zawiera gotowy workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Aby włączyć darmowy hosting **Live Demo**:
1. W ustawieniach repozytorium na GitHubie przejdź do **Settings → Pages**.
2. W sekcji **Build and deployment → Source** wybierz **GitHub Actions**.
3. Po kolejnym pushu aplikacja będzie dostępna publicznie pod adresem `https://krystian137.github.io/Pomoc-w-nauce-do-CKZ/`.
