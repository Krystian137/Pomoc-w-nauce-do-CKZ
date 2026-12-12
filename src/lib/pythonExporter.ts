import type { ExamSet, LessonDay, MaterialGuide, WrittenTask } from '../types';

export function buildPythonDatabaseJson(data: {
  exams: ExamSet[];
  lessons: LessonDay[];
  materials: MaterialGuide[];
  tasks: WrittenTask[];
}): string {
  return JSON.stringify(data, null, 2);
}

export function buildWindowsBatLauncher(): string {
  return `@echo off
chcp 65001 >nul
title Trener CKZ - Aplikacja do nauki (Windows)
echo Uruchamianie Trenera CKZ...
python --version >nul 2>&1
if errorlevel 1 (
    py -3 ckz_trener.py
) else (
    python ckz_trener.py
)
if errorlevel 1 (
    echo.
    echo Nie znaleziono Pythona 3. Zainstaluj Python 3.10+ ze strony https://www.python.org/downloads/
    pause
)
`;
}

/**
 * Generates a complete, standalone Windows desktop GUI application in Python 3 (Tkinter).
 * Uses only the Python standard library — no pip install needed on Windows.
 */
export function buildPythonDesktopScript(): string {
  return `#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Trener CKZ — Aplikacja desktopowa dla systemu Windows (Python 3 + Tkinter)
Wymagania: Python 3.9+ (bez dodatkowych bibliotek zewnętrznych).
Uruchomienie: umieść pliki ckz_trener.py oraz ckz_baza.json w jednym folderze i kliknij uruchom_windows.bat
"""

import json
import os
import random
from datetime import date, datetime
import tkinter as tk
from tkinter import ttk, messagebox

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(APP_DIR, "ckz_baza.json")
PROFILE_FILE = os.path.join(APP_DIR, "ckz_profil.json")

THEMES = {
    "dark": {
        "bg": "#0B0F17",
        "panel": "#131A26",
        "card": "#1A2333",
        "border": "#263248",
        "text": "#F1F5F9",
        "muted": "#94A3B8",
        "accent": "#F59E0B",
        "accent_fg": "#0B0F17",
        "ok": "#10B981",
        "err": "#EF4444",
        "input_bg": "#0F1520",
    },
    "light": {
        "bg": "#F8FAFC",
        "panel": "#FFFFFF",
        "card": "#F1F5F9",
        "border": "#CBD5E1",
        "text": "#0F172A",
        "muted": "#475569",
        "accent": "#D97706",
        "accent_fg": "#FFFFFF",
        "ok": "#059669",
        "err": "#DC2626",
        "input_bg": "#FFFFFF",
    },
}

LEVELS = [
    (0, "Kursant CKZ"),
    (250, "Asystent Dyspozytora"),
    (650, "Planista Tras"),
    (1200, "Specjalista Transportu"),
    (2000, "Koordynator Floty"),
    (3100, "Menedżer Logistyki"),
    (4500, "Ekspert CKZ"),
    (6500, "Zarządzający Transportem"),
]

BADGES = [
    ("first_lesson", "Pierwszy dzień za kierownicą", "Ukończ 1 lekcję"),
    ("five_lessons", "Systematyczny kursant", "Ukończ 5 lekcji"),
    ("first_task", "Pierwsze rozliczenie", "Opanuj 1 zadanie pisemne"),
    ("first_exam", "Chrzest bojowy", "Ukończ 1 pełny egzamin"),
    ("exam_passed", "Wynik pozytywny", "Zdaj egzamin (min. 60%)"),
    ("exam_master", "Bezkonkurencyjny", "Osiągnij min. 85% na egzaminie"),
    ("random_exam", "Gotowy na los", "Ukończ losowy egzamin 64 pytań"),
    ("streak_3", "Seria 3 dni", "Ucz się przez 3 dni z rzędu"),
]


class CkzDesktopApp(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Trener CKZ — Nauka i Egzaminy (Windows)")
        self.geometry("1240x800")
        self.minsize(1024, 680)

        if not os.path.exists(DATA_FILE):
            messagebox.showerror(
                "Brak pliku bazy danych",
                "Nie znaleziono pliku ckz_baza.json obok programu ckz_trener.py.\\n"
                "Pobierz oba pliki z zakładki Ustawienia w aplikacji webowej.",
            )
            self.destroy()
            return

        with open(DATA_FILE, "r", encoding="utf-8") as f:
            self.db = json.load(f)

        self.profile = self.load_profile()
        self.theme_name = self.profile.get("theme", "dark")
        self.current_section = "dashboard"
        self.exam_state = None

        self.build_shell()
        self.apply_theme()
        self.show_dashboard()

    def load_profile(self):
        if os.path.exists(PROFILE_FILE):
            try:
                with open(PROFILE_FILE, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return {
            "name": "Kursant CKZ",
            "theme": "dark",
            "xp": 0,
            "streak": 0,
            "last_date": None,
            "completed_lessons": [],
            "mastered_tasks": [],
            "task_drafts": {},
            "exam_history": [],
            "badges": [],
        }

    def save_profile(self):
        self.profile["theme"] = self.theme_name
        with open(PROFILE_FILE, "w", encoding="utf-8") as f:
            json.dump(self.profile, f, ensure_ascii=False, indent=2)

    def touch_streak(self):
        today = date.today().isoformat()
        last = self.profile.get("last_date")
        if last == today:
            return
        if last:
            try:
                delta = (date.fromisoformat(today) - date.fromisoformat(last)).days
                self.profile["streak"] = self.profile.get("streak", 0) + 1 if delta == 1 else 1
            except Exception:
                self.profile["streak"] = 1
        else:
            self.profile["streak"] = 1
        self.profile["last_date"] = today

    def check_badges(self):
        p = self.profile
        unlocked = set(p.get("badges", []))
        conds = {
            "first_lesson": len(p["completed_lessons"]) >= 1,
            "five_lessons": len(p["completed_lessons"]) >= 5,
            "first_task": len(p["mastered_tasks"]) >= 1,
            "first_exam": len(p["exam_history"]) >= 1,
            "exam_passed": any(e["percentage"] >= 60 for e in p["exam_history"]),
            "exam_master": any(e["percentage"] >= 85 for e in p["exam_history"]),
            "random_exam": any(e.get("is_random") for e in p["exam_history"]),
            "streak_3": p.get("streak", 0) >= 3,
        }
        new_titles = []
        for bid, title, _ in BADGES:
            if bid not in unlocked and conds.get(bid):
                unlocked.add(bid)
                p["xp"] += 75
                new_titles.append(title)
        p["badges"] = list(unlocked)
        self.save_profile()
        if new_titles:
            messagebox.showinfo("Nowa odznaka!", "Zdobyto odznaki (+75 XP):\\n- " + "\\n- ".join(new_titles))

    def get_level(self):
        xp = self.profile.get("xp", 0)
        lvl_idx, title = 1, LEVELS[0][1]
        for idx, (min_xp, t) in enumerate(LEVELS, 1):
            if xp >= min_xp:
                lvl_idx, title = idx, t
        return lvl_idx, title

    def build_shell(self):
        self.sidebar = tk.Frame(self, width=240)
        self.sidebar.pack(side=tk.LEFT, fill=tk.Y)
        self.sidebar.pack_propagate(False)

        self.logo_lbl = tk.Label(self.sidebar, text="TRENER CKZ", font=("Segoe UI", 16, "bold"), anchor="w")
        self.logo_lbl.pack(fill=tk.X, padx=20, pady=(20, 4))
        self.sub_lbl = tk.Label(self.sidebar, text="Wersja Windows (Python)", font=("Segoe UI", 9), anchor="w")
        self.sub_lbl.pack(fill=tk.X, padx=20, pady=(0, 16))

        self.nav_buttons = {}
        nav_items = [
            ("dashboard", "Pulpit i profil", self.show_dashboard),
            ("lessons", "Lekcje", self.show_lessons),
            ("materials", "Pełne materiały CKZ", self.show_materials),
            ("tasks", "Zadania pisemne", self.show_tasks),
            ("exams", "Pełne egzaminy (64 pyt.)", self.show_exams),
            ("settings", "Ustawienia i motyw", self.show_settings),
        ]
        for key, label, cmd in nav_items:
            btn = tk.Button(
                self.sidebar,
                text=label,
                command=cmd,
                font=("Segoe UI", 10, "bold"),
                anchor="w",
                padx=16,
                pady=10,
                bd=0,
                cursor="hand2",
            )
            btn.pack(fill=tk.X, padx=12, pady=3)
            self.nav_buttons[key] = btn

        self.stats_box = tk.Frame(self.sidebar, padx=14, pady=12)
        self.stats_box.pack(side=tk.BOTTOM, fill=tk.X, padx=12, pady=16)
        self.stats_lbl = tk.Label(self.stats_box, text="", font=("Segoe UI", 9), justify=tk.LEFT, anchor="w")
        self.stats_lbl.pack(fill=tk.X)

        self.main = tk.Frame(self)
        self.main.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True)

    def update_sidebar_stats(self):
        lvl, title = self.get_level()
        txt = (
            f"Profil: {self.profile['name']}\\n"
            f"Poziom {lvl}: {title}\\n"
            f"XP: {self.profile['xp']}  |  Seria: {self.profile['streak']} dni\\n"
            f"Odznaki: {len(self.profile['badges'])}/{len(BADGES)}"
        )
        self.stats_lbl.config(text=txt)

    def apply_theme(self):
        t = THEMES[self.theme_name]
        self.configure(bg=t["bg"])
        self.sidebar.configure(bg=t["panel"])
        self.logo_lbl.configure(bg=t["panel"], fg=t["accent"])
        self.sub_lbl.configure(bg=t["panel"], fg=t["muted"])
        self.stats_box.configure(bg=t["card"])
        self.stats_lbl.configure(bg=t["card"], fg=t["text"])
        self.main.configure(bg=t["bg"])

        for key, btn in self.nav_buttons.items():
            active = key == self.current_section
            btn.configure(
                bg=t["accent"] if active else t["panel"],
                fg=t["accent_fg"] if active else t["text"],
                activebackground=t["card"],
                activeforeground=t["text"],
            )
        self.update_sidebar_stats()

    def clear_main(self):
        for w in self.main.winfo_children():
            w.destroy()

    def show_dashboard(self):
        self.current_section = "dashboard"
        self.apply_theme()
        self.clear_main()
        t = THEMES[self.theme_name]

        header = tk.Label(self.main, text="Pulpit nauki CKZ", font=("Segoe UI", 20, "bold"), bg=t["bg"], fg=t["text"])
        header.pack(anchor="w", padx=28, pady=(24, 6))

        lvl, title = self.get_level()
        sub = tk.Label(
            self.main,
            text=f"Witaj, {self.profile['name']}! Poziom {lvl} ({title}) • {self.profile['xp']} XP • Seria: {self.profile['streak']} dni",
            font=("Segoe UI", 11),
            bg=t["bg"],
            fg=t["muted"],
        )
        sub.pack(anchor="w", padx=28, pady=(0, 18))

        btn_bar = tk.Frame(self.main, bg=t["bg"])
        btn_bar.pack(fill=tk.X, padx=28, pady=(0, 20))
        tk.Button(
            btn_bar,
            text="Uruchom Losowy Egzamin (64 pytania)",
            command=self.start_random_exam,
            bg=t["accent"],
            fg=t["accent_fg"],
            font=("Segoe UI", 11, "bold"),
            padx=18,
            pady=10,
            bd=0,
            cursor="hand2",
        ).pack(side=tk.LEFT, padx=(0, 12))
        tk.Button(
            btn_bar,
            text="Przejdź do Lekcji",
            command=self.show_lessons,
            bg=t["card"],
            fg=t["text"],
            font=("Segoe UI", 11),
            padx=16,
            pady=10,
            bd=0,
            cursor="hand2",
        ).pack(side=tk.LEFT)

        # Badges & History split
        cols = tk.Frame(self.main, bg=t["bg"])
        cols.pack(fill=tk.BOTH, expand=True, padx=28, pady=(0, 24))

        left = tk.Frame(cols, bg=t["panel"], padx=16, pady=16)
        left.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, padx=(0, 12))
        tk.Label(left, text="Odznaki (Gamifikacja)", font=("Segoe UI", 13, "bold"), bg=t["panel"], fg=t["text"]).pack(anchor="w", pady=(0, 10))
        for bid, btitle, bcond in BADGES:
            got = bid in self.profile["badges"]
            mark = "★" if got else "○"
            fg = t["accent"] if got else t["muted"]
            tk.Label(left, text=f"{mark} {btitle} — {bcond}", font=("Segoe UI", 10), bg=t["panel"], fg=fg, anchor="w").pack(fill=tk.X, pady=3)

        right = tk.Frame(cols, bg=t["panel"], padx=16, pady=16)
        right.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True)
        tk.Label(right, text="Historia wyników egzaminów", font=("Segoe UI", 13, "bold"), bg=t["panel"], fg=t["text"]).pack(anchor="w", pady=(0, 10))
        hist = self.profile.get("exam_history", [])
        if not hist:
            tk.Label(right, text="Brak zapisanych egzaminów. Rozwiąż pierwszy zestaw!", font=("Segoe UI", 10), bg=t["panel"], fg=t["muted"]).pack(anchor="w")
        else:
            for rec in reversed(hist[-10:]):
                status = "ZALICZONY" if rec["percentage"] >= 60 else "DO POPRAWY"
                fg = t["ok"] if rec["percentage"] >= 60 else t["err"]
                line = f"{rec['date']}  |  {rec['title']}: {rec['score']}/{rec['total']} ({rec['percentage']}%) — {status}"
                tk.Label(right, text=line, font=("Segoe UI", 10), bg=t["panel"], fg=fg, anchor="w").pack(fill=tk.X, pady=3)

    def show_lessons(self):
        self.current_section = "lessons"
        self.apply_theme()
        self.clear_main()
        t = THEMES[self.theme_name]

        tk.Label(self.main, text="Lekcje kursu CKZ", font=("Segoe UI", 18, "bold"), bg=t["bg"], fg=t["text"]).pack(anchor="w", padx=24, pady=(20, 12))
        paned = tk.Frame(self.main, bg=t["bg"])
        paned.pack(fill=tk.BOTH, expand=True, padx=24, pady=(0, 20))

        lst_frame = tk.Frame(paned, bg=t["panel"], width=280)
        lst_frame.pack(side=tk.LEFT, fill=tk.Y, padx=(0, 16))
        lst_frame.pack_propagate(False)

        content_frame = tk.Frame(paned, bg=t["panel"], padx=18, pady=16)
        content_frame.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True)

        title_lbl = tk.Label(content_frame, text="", font=("Segoe UI", 15, "bold"), bg=t["panel"], fg=t["text"], anchor="w")
        title_lbl.pack(fill=tk.X)

        text_box = tk.Text(content_frame, wrap=tk.WORD, font=("Segoe UI", 11), bg=t["input_bg"], fg=t["text"], bd=0, padx=14, pady=12)
        text_box.pack(fill=tk.BOTH, expand=True, pady=12)

        action_btn = tk.Button(content_frame, text="Oznacz dzień jako ukończony (+60 XP)", bg=t["accent"], fg=t["accent_fg"], font=("Segoe UI", 10, "bold"), padx=14, pady=8, bd=0, cursor="hand2")
        action_btn.pack(anchor="e")

        def open_lesson(day):
            title_lbl.config(text=f"{day['label']}: {day['title']}")
            text_box.config(state=tk.NORMAL)
            text_box.delete("1.0", tk.END)
            for part in day["parts"]:
                text_box.insert(tk.END, f"=== CZĘŚĆ {part['partNumber']}: {part['title']} ===\\n\\n{part['content']}\\n\\n\\n")
            text_box.config(state=tk.DISABLED)

            def mark_done():
                if day["id"] not in self.profile["completed_lessons"]:
                    self.profile["completed_lessons"].append(day["id"])
                    self.profile["xp"] += 60
                    self.touch_streak()
                    self.check_badges()
                    self.update_sidebar_stats()
                    messagebox.showinfo("Ukończono", f"Oznaczono {day['label']} jako ukończony (+60 XP)!")

            action_btn.config(command=mark_done)

        for day in self.db["lessons"]:
            done = "✓ " if day["id"] in self.profile["completed_lessons"] else ""
            tk.Button(
                lst_frame,
                text=f"{done}{day['label']} — {day['title'][:24]}",
                command=lambda d=day: open_lesson(d),
                bg=t["card"],
                fg=t["text"],
                anchor="w",
                padx=10,
                pady=8,
                bd=0,
                cursor="hand2",
            ).pack(fill=tk.X, padx=8, pady=3)

        if self.db["lessons"]:
            open_lesson(self.db["lessons"][0])

    def show_materials(self):
        self.current_section = "materials"
        self.apply_theme()
        self.clear_main()
        t = THEMES[self.theme_name]

        tk.Label(self.main, text="Pełne materiały CKZ (Kompendium)", font=("Segoe UI", 18, "bold"), bg=t["bg"], fg=t["text"]).pack(anchor="w", padx=24, pady=(20, 12))
        paned = tk.Frame(self.main, bg=t["bg"])
        paned.pack(fill=tk.BOTH, expand=True, padx=24, pady=(0, 20))

        lst_frame = tk.Frame(paned, bg=t["panel"], width=280)
        lst_frame.pack(side=tk.LEFT, fill=tk.Y, padx=(0, 16))
        lst_frame.pack_propagate(False)

        content_frame = tk.Frame(paned, bg=t["panel"], padx=18, pady=16)
        content_frame.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True)

        title_lbl = tk.Label(content_frame, text="", font=("Segoe UI", 15, "bold"), bg=t["panel"], fg=t["text"], anchor="w")
        title_lbl.pack(fill=tk.X)

        text_box = tk.Text(content_frame, wrap=tk.WORD, font=("Segoe UI", 11), bg=t["input_bg"], fg=t["text"], bd=0, padx=14, pady=12)
        text_box.pack(fill=tk.BOTH, expand=True, pady=(12, 0))

        def open_mat(mat):
            title_lbl.config(text=f"{mat['moduleCode']} — {mat['title']}")
            text_box.config(state=tk.NORMAL)
            text_box.delete("1.0", tk.END)
            for sec in mat["sections"]:
                text_box.insert(tk.END, f"--- {sec['title']} ---\\n\\n{sec['content']}\\n\\n\\n")
            text_box.config(state=tk.DISABLED)

        for mat in self.db["materials"]:
            tk.Button(
                lst_frame,
                text=f"{mat['title']}",
                command=lambda m=mat: open_mat(m),
                bg=t["card"],
                fg=t["text"],
                anchor="w",
                padx=10,
                pady=8,
                bd=0,
                cursor="hand2",
            ).pack(fill=tk.X, padx=8, pady=3)

        if self.db["materials"]:
            open_mat(self.db["materials"][0])

    def show_tasks(self):
        self.current_section = "tasks"
        self.apply_theme()
        self.clear_main()
        t = THEMES[self.theme_name]

        tk.Label(self.main, text="Zadania pisemne (ćwiczenia praktyczne)", font=("Segoe UI", 18, "bold"), bg=t["bg"], fg=t["text"]).pack(anchor="w", padx=24, pady=(20, 12))
        paned = tk.Frame(self.main, bg=t["bg"])
        paned.pack(fill=tk.BOTH, expand=True, padx=24, pady=(0, 20))

        lst_frame = tk.Frame(paned, bg=t["panel"], width=250)
        lst_frame.pack(side=tk.LEFT, fill=tk.Y, padx=(0, 14))
        lst_frame.pack_propagate(False)

        work_frame = tk.Frame(paned, bg=t["panel"], padx=16, pady=14)
        work_frame.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True)

        title_lbl = tk.Label(work_frame, text="", font=("Segoe UI", 14, "bold"), bg=t["panel"], fg=t["text"], anchor="w")
        title_lbl.pack(fill=tk.X)

        stmt_box = tk.Text(work_frame, height=9, wrap=tk.WORD, font=("Segoe UI", 10), bg=t["input_bg"], fg=t["text"], bd=0, padx=10, pady=8)
        stmt_box.pack(fill=tk.X, pady=(8, 8))

        tk.Label(work_frame, text="Twoje rozwiązanie / obliczenia:", font=("Segoe UI", 10, "bold"), bg=t["panel"], fg=t["muted"], anchor="w").pack(fill=tk.X)
        user_box = tk.Text(work_frame, height=6, wrap=tk.WORD, font=("Consolas", 10), bg=t["input_bg"], fg=t["text"], insertbackground=t["text"], bd=1, padx=10, pady=8)
        user_box.pack(fill=tk.X, pady=(4, 8))

        sol_box = tk.Text(work_frame, height=8, wrap=tk.WORD, font=("Segoe UI", 10), bg=t["card"], fg=t["ok"], bd=0, padx=10, pady=8)
        btn_row = tk.Frame(work_frame, bg=t["panel"])
        btn_row.pack(fill=tk.X, pady=6)

        reveal_btn = tk.Button(btn_row, text="Pokaż rozwiązanie wzorcowe", bg=t["card"], fg=t["text"], font=("Segoe UI", 10, "bold"), padx=12, pady=6, bd=0, cursor="hand2")
        reveal_btn.pack(side=tk.LEFT, padx=(0, 8))

        master_btn = tk.Button(btn_row, text="Oznacz jako opanowane (+80 XP)", bg=t["accent"], fg=t["accent_fg"], font=("Segoe UI", 10, "bold"), padx=12, pady=6, bd=0, cursor="hand2")
        master_btn.pack(side=tk.RIGHT)

        sol_box.pack(fill=tk.BOTH, expand=True, pady=(6, 0))
        current_task = {"obj": None}

        def open_task(task):
            current_task["obj"] = task
            title_lbl.config(text=f"{task['title']} — {task['category']}")
            stmt_box.config(state=tk.NORMAL)
            stmt_box.delete("1.0", tk.END)
            stmt_box.insert(tk.END, task["statement"])
            stmt_box.config(state=tk.DISABLED)

            user_box.delete("1.0", tk.END)
            user_box.insert(tk.END, self.profile["task_drafts"].get(task["id"], ""))

            sol_box.config(state=tk.NORMAL)
            sol_box.delete("1.0", tk.END)
            sol_box.insert(tk.END, "Rozwiązanie ukryte — wpisz swoje obliczenia powyżej i kliknij 'Pokaż rozwiązanie wzorcowe'.")
            sol_box.config(state=tk.DISABLED)

        def reveal():
            task = current_task["obj"]
            if not task:
                return
            self.profile["task_drafts"][task["id"]] = user_box.get("1.0", tk.END).strip()
            self.save_profile()
            sol_box.config(state=tk.NORMAL)
            sol_box.delete("1.0", tk.END)
            tables = task.get("scheduleTables") or []
            for tbl in tables:
                sol_box.insert(tk.END, f"=== {tbl['title']} ===\\n")
                if tbl.get("crewMode") == "double":
                    sol_box.insert(tk.END, f"{'Dzień':<20} | {'Godziny':<13} | {'Czas':<8} | {'Kierowca 1':<18} | {'Kierowca 2':<18} | Opis\\n")
                    sol_box.insert(tk.END, "-" * 105 + "\\n")
                    for r in tbl.get("rows", []):
                        sol_box.insert(tk.END, f"{r['day']:<20} | {r['start']}-{r['end']:<7} | {r['duration']:<8} | {r.get('driver1',''):<18} | {r.get('driver2',''):<18} | {r['note']}\\n")
                else:
                    sol_box.insert(tk.END, f"{'Dzień':<20} | {'Godziny':<13} | {'Czas':<8} | {'Czynność':<20} | Opis\\n")
                    sol_box.insert(tk.END, "-" * 95 + "\\n")
                    for r in tbl.get("rows", []):
                        sol_box.insert(tk.END, f"{r['day']:<20} | {r['start']}-{r['end']:<7} | {r['duration']:<8} | {r.get('activity',''):<20} | {r['note']}\\n")
                sol_box.insert(tk.END, "\\n")
            sol_box.insert(tk.END, task["solution"])
            sol_box.config(state=tk.DISABLED)

        def mark_mastered():
            task = current_task["obj"]
            if not task:
                return
            self.profile["task_drafts"][task["id"]] = user_box.get("1.0", tk.END).strip()
            if task["id"] not in self.profile["mastered_tasks"]:
                self.profile["mastered_tasks"].append(task["id"])
                self.profile["xp"] += 80
                self.touch_streak()
                self.check_badges()
                self.update_sidebar_stats()
                messagebox.showinfo("Brawo!", f"Opanowano {task['title']} (+80 XP)!")

        reveal_btn.config(command=reveal)
        master_btn.config(command=mark_mastered)

        for task in self.db["tasks"]:
            mark = "✓ " if task["id"] in self.profile["mastered_tasks"] else ""
            tk.Button(
                lst_frame,
                text=f"{mark}{task['title']}",
                command=lambda x=task: open_task(x),
                bg=t["card"],
                fg=t["text"],
                anchor="w",
                padx=8,
                pady=5,
                bd=0,
                cursor="hand2",
            ).pack(fill=tk.X, padx=6, pady=2)

        if self.db["tasks"]:
            open_task(self.db["tasks"][0])

    def show_exams(self):
        self.current_section = "exams"
        self.apply_theme()
        self.clear_main()
        t = THEMES[self.theme_name]

        tk.Label(self.main, text="Pełne egzaminy testowe CKZ", font=("Segoe UI", 18, "bold"), bg=t["bg"], fg=t["text"]).pack(anchor="w", padx=28, pady=(24, 6))
        tk.Label(self.main, text="Po każdym pytaniu zobaczysz natychmiast poprawną odpowiedź i szczegółowe wyjaśnienie.", font=("Segoe UI", 10), bg=t["bg"], fg=t["muted"]).pack(anchor="w", padx=28, pady=(0, 18))

        tk.Button(
            self.main,
            text="★ Losowy Egzamin (64 losowe pytania z całej bazy)",
            command=self.start_random_exam,
            bg=t["accent"],
            fg=t["accent_fg"],
            font=("Segoe UI", 12, "bold"),
            padx=20,
            pady=12,
            bd=0,
            cursor="hand2",
        ).pack(anchor="w", padx=28, pady=(0, 18))

        grid = tk.Frame(self.main, bg=t["bg"])
        grid.pack(fill=tk.BOTH, expand=True, padx=28)

        for idx, ex in enumerate(self.db["exams"]):
            card = tk.Frame(grid, bg=t["panel"], padx=16, pady=14)
            card.grid(row=idx // 2, column=idx % 2, sticky="nsew", padx=(0, 14), pady=(0, 14))
            grid.columnconfigure(idx % 2, weight=1)
            tk.Label(card, text=ex["title"], font=("Segoe UI", 13, "bold"), bg=t["panel"], fg=t["text"]).pack(anchor="w")
            tk.Label(card, text=f"{ex['questionCount']} pytań testowych • Wyjaśnienia na bieżąco", font=("Segoe UI", 9), bg=t["panel"], fg=t["muted"]).pack(anchor="w", pady=(2, 10))
            tk.Button(
                card,
                text="Rozpocznij egzamin",
                command=lambda e=ex: self.run_exam(e["title"], e["questions"], False),
                bg=t["card"],
                fg=t["text"],
                font=("Segoe UI", 10, "bold"),
                padx=14,
                pady=6,
                bd=0,
                cursor="hand2",
            ).pack(anchor="w")

    def start_random_exam(self):
        pool = []
        seen = set()
        for ex in self.db["exams"]:
            for q in ex["questions"]:
                k = q["prompt"].strip().lower()
                if k not in seen:
                    seen.add(k)
                    pool.append(q)
        random.shuffle(pool)
        picked = pool[:64]
        self.run_exam("Losowy Egzamin (64 pytania)", picked, True)

    def run_exam(self, title, questions, is_random):
        self.exam_state = {
            "title": title,
            "questions": questions,
            "is_random": is_random,
            "idx": 0,
            "score": 0,
            "checked": False,
        }
        self.render_exam_question()

    def render_exam_question(self):
        self.clear_main()
        t = THEMES[self.theme_name]
        st = self.exam_state
        q = st["questions"][st["idx"]]
        total = len(st["questions"])

        top = tk.Frame(self.main, bg=t["bg"])
        top.pack(fill=tk.X, padx=28, pady=(20, 10))
        tk.Label(top, text=f"{st['title']}  •  Pytanie {st['idx'] + 1} / {total}", font=("Segoe UI", 14, "bold"), bg=t["bg"], fg=t["text"]).pack(side=tk.LEFT)
        tk.Label(top, text=f"Wynik bieżący: {st['score']} pkt", font=("Segoe UI", 11, "bold"), bg=t["bg"], fg=t["accent"]).pack(side=tk.RIGHT)

        card = tk.Frame(self.main, bg=t["panel"], padx=22, pady=20)
        card.pack(fill=tk.BOTH, expand=True, padx=28, pady=(0, 20))

        tk.Label(card, text=f"Moduł: {q['module']}", font=("Segoe UI", 10, "bold"), bg=t["panel"], fg=t["accent"]).pack(anchor="w")
        tk.Label(card, text=q["prompt"], font=("Segoe UI", 13, "bold"), bg=t["panel"], fg=t["text"], wraplength=860, justify=tk.LEFT).pack(anchor="w", pady=(8, 16))

        vars_list = []
        checks = []
        for i, opt in enumerate(q["options"]):
            v = tk.BooleanVar(value=False)
            vars_list.append(v)
            cb = tk.Checkbutton(
                card,
                text=opt,
                variable=v,
                font=("Segoe UI", 11),
                bg=t["card"],
                fg=t["text"],
                selectcolor=t["panel"],
                activebackground=t["card"],
                activeforeground=t["text"],
                wraplength=820,
                justify=tk.LEFT,
                anchor="w",
                padx=12,
                pady=8,
            )
            cb.pack(fill=tk.X, pady=4)
            checks.append(cb)

        feedback_lbl = tk.Label(card, text="", font=("Segoe UI", 11, "bold"), bg=t["panel"], wraplength=860, justify=tk.LEFT)
        feedback_lbl.pack(anchor="w", pady=(14, 4))
        expl_lbl = tk.Label(card, text="", font=("Segoe UI", 10), bg=t["panel"], fg=t["muted"], wraplength=860, justify=tk.LEFT)
        expl_lbl.pack(anchor="w", pady=(0, 12))

        btns = tk.Frame(card, bg=t["panel"])
        btns.pack(fill=tk.X, side=tk.BOTTOM)

        def check_answer():
            if st["checked"]:
                return
            selected = [i for i, v in enumerate(vars_list) if v.get()]
            if not selected:
                messagebox.showwarning("Zaznacz odpowiedź", "Wybierz co najmniej jedną odpowiedź.")
                return
            st["checked"] = True
            correct = sorted(q["correctIndices"])
            ok = selected == correct
            if ok:
                st["score"] += 1
                feedback_lbl.config(text="✓ Poprawna odpowiedź!", fg=t["ok"])
            else:
                corr_texts = "; ".join(q["options"][i] for i in correct)
                feedback_lbl.config(text=f"✗ Błędna odpowiedź. Poprawne: {corr_texts}", fg=t["err"])
            expl_lbl.config(text=f"Wyjaśnienie: {q['explanation']}")
            for i, cb in enumerate(checks):
                cb.config(state=tk.DISABLED)
                if i in correct:
                    cb.config(fg=t["ok"])
            check_btn.config(state=tk.DISABLED)
            next_btn.config(state=tk.NORMAL)

        def next_q():
            if st["idx"] + 1 >= total:
                pct = round((st["score"] / total) * 100)
                xp = st["score"] * 5 + 100 + (120 if pct >= 60 else 0)
                self.profile["xp"] += xp
                self.profile["exam_history"].append({
                    "date": datetime.now().strftime("%Y-%m-%d %H:%M"),
                    "title": st["title"],
                    "score": st["score"],
                    "total": total,
                    "percentage": pct,
                    "is_random": st["is_random"],
                })
                self.touch_streak()
                self.check_badges()
                self.update_sidebar_stats()
                messagebox.showinfo(
                    "Egzamin zakończony!",
                    f"Wynik: {st['score']} / {total} ({pct}%)\\n"
                    f"Status: {'ZALICZONY' if pct >= 60 else 'DO POPRAWY'}\\n"
                    f"Zdobyte XP: +{xp} XP\\nWynik zapisano w profilu.",
                )
                self.show_dashboard()
            else:
                st["idx"] += 1
                st["checked"] = False
                self.render_exam_question()

        check_btn = tk.Button(btns, text="Sprawdź odpowiedź", command=check_answer, bg=t["accent"], fg=t["accent_fg"], font=("Segoe UI", 11, "bold"), padx=18, pady=8, bd=0, cursor="hand2")
        check_btn.pack(side=tk.LEFT)
        next_btn = tk.Button(btns, text="Następne pytanie →" if st["idx"] + 1 < total else "Zakończ i zapisz wynik", command=next_q, state=tk.DISABLED, bg=t["card"], fg=t["text"], font=("Segoe UI", 11, "bold"), padx=18, pady=8, bd=0, cursor="hand2")
        next_btn.pack(side=tk.RIGHT)

    def show_settings(self):
        self.current_section = "settings"
        self.apply_theme()
        self.clear_main()
        t = THEMES[self.theme_name]

        tk.Label(self.main, text="Ustawienia i wygląd", font=("Segoe UI", 18, "bold"), bg=t["bg"], fg=t["text"]).pack(anchor="w", padx=28, pady=(24, 16))
        box = tk.Frame(self.main, bg=t["panel"], padx=22, pady=20)
        box.pack(fill=tk.X, padx=28)

        tk.Label(box, text="Motyw aplikacji:", font=("Segoe UI", 12, "bold"), bg=t["panel"], fg=t["text"]).pack(anchor="w", pady=(0, 8))
        def toggle():
            self.theme_name = "light" if self.theme_name == "dark" else "dark"
            self.save_profile()
            self.show_settings()

        tk.Button(
            box,
            text=f"Przełącz na motyw {'jasny' if self.theme_name == 'dark' else 'ciemny'}",
            command=toggle,
            bg=t["accent"],
            fg=t["accent_fg"],
            font=("Segoe UI", 11, "bold"),
            padx=16,
            pady=8,
            bd=0,
            cursor="hand2",
        ).pack(anchor="w", pady=(0, 18))

        tk.Label(box, text="Nazwa profilu:", font=("Segoe UI", 12, "bold"), bg=t["panel"], fg=t["text"]).pack(anchor="w", pady=(0, 6))
        name_var = tk.StringVar(value=self.profile["name"])
        entry = tk.Entry(box, textvariable=name_var, font=("Segoe UI", 11), bg=t["input_bg"], fg=t["text"], insertbackground=t["text"], width=32)
        entry.pack(anchor="w", pady=(0, 10))

        def save_name():
            val = name_var.get().strip()
            if val:
                self.profile["name"] = val
                self.save_profile()
                self.update_sidebar_stats()
                messagebox.showinfo("Zapisano", "Zaktualizowano nazwę profilu.")

        tk.Button(box, text="Zapisz nazwę profilu", command=save_name, bg=t["card"], fg=t["text"], font=("Segoe UI", 10, "bold"), padx=14, pady=6, bd=0, cursor="hand2").pack(anchor="w")


if __name__ == "__main__":
    app = CkzDesktopApp()
    app.mainloop()
`;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
