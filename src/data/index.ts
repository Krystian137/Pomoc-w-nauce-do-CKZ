import examsRaw from './exams.json';
import lessonsRaw from './lessons.json';
import materialsRaw from './materials.json';
import tasksRaw from './tasks.json';
import type {
  ExamSet,
  LessonDay,
  MaterialGuide,
  PdfAttachment,
  WrittenTask,
} from '../types';

export const EXAMS: ExamSet[] = examsRaw as ExamSet[];
export const LESSONS: LessonDay[] = lessonsRaw as LessonDay[];
export const MATERIALS: MaterialGuide[] = materialsRaw as MaterialGuide[];
export const WRITTEN_TASKS: WrittenTask[] = tasksRaw as WrittenTask[];

export const PDF_ATTACHMENTS: PdfAttachment[] = [
  {
    id: 'pdf-infografika-cp',
    title: 'Czas pracy kierowcy — Infografika',
    subtitle: 'Najważniejsze limity jazdy, przerw, odpoczynków, promów i pory nocnej na jednej planszy',
    category: 'Infografika',
    url: '/assets/aistudio/czas-pracy-kierowcy-najwazniejsze-informacje-infografika_a2f04934.pdf',
  },
  {
    id: 'pdf-egzamin-rzeczy',
    title: 'Egzamin Próbny — Transport Rzeczy (PDF)',
    subtitle: 'Pełny arkusz egzaminacyjny (64 pytania + klucz + 2 zadania praktyczne z rozwiązaniami)',
    category: 'Arkusz próbny',
    url: '/assets/aistudio/EGZAMIN-PROBNY-RZECZY-CERTYFIKAT-KOMPETENCJI-ZAWODOWYCH-2_0e453bd9.pdf',
  },
  {
    id: 'pdf-egzamin-osob',
    title: 'Egzamin Próbny — Transport Osób (PDF)',
    subtitle: 'Pełny arkusz egzaminacyjny (64 pytania + klucz + 2 zadania praktyczne z rozwiązaniami)',
    category: 'Arkusz próbny',
    url: '/assets/aistudio/EGZAMIN-PROBNY-OSOB-CERTYFIKAT-KOMPETENCJI-ZAWODOWYCH-2_19fb0fe1.pdf',
  },
];

export const ALL_QUESTIONS = EXAMS.flatMap((exam) => exam.questions);
