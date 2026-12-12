import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRandomExam,
  evaluateExamAttempt,
  isQuestionAnswerCorrect,
} from './examEngine.ts';
import type { ExamQuestion } from '../types.ts';

const sampleQuestions: ExamQuestion[] = [
  {
    id: 'q1',
    number: 1,
    originalNumber: 1,
    prompt: 'Pytanie z jedną odpowiedzią',
    options: ['A', 'B', 'C', 'D'],
    correctIndices: [1],
    module: 'Prawo cywilne',
    explanation: 'Wyjaśnienie 1',
  },
  {
    id: 'q2',
    number: 2,
    originalNumber: 2,
    prompt: 'Pytanie z dwiema odpowiedziami',
    options: ['A', 'B', 'C', 'D'],
    correctIndices: [0, 2],
    module: 'Prawo handlowe',
    explanation: 'Wyjaśnienie 2',
  },
  {
    id: 'q3',
    number: 3,
    originalNumber: 3,
    prompt: 'Pytanie z trzema odpowiedziami',
    options: ['A', 'B', 'C', 'D'],
    correctIndices: [0, 1, 3],
    module: 'Prawo cywilne',
    explanation: 'Wyjaśnienie 3',
  },
];

test('isQuestionAnswerCorrect enforces exact multi-select match regardless of order', () => {
  assert.equal(isQuestionAnswerCorrect([1], [1]), true);
  assert.equal(isQuestionAnswerCorrect([2, 0], [0, 2]), true);
  assert.equal(isQuestionAnswerCorrect([0], [0, 2]), false);
  assert.equal(isQuestionAnswerCorrect([0, 1, 2], [0, 2]), false);
  assert.equal(isQuestionAnswerCorrect([], [1]), false);
});

test('evaluateExamAttempt computes score, percentage, pass status, and module breakdown', () => {
  const result = evaluateExamAttempt(sampleQuestions, {
    q1: [1], // correct
    q2: [0], // incomplete -> wrong
    q3: [3, 1, 0], // correct
  });

  assert.equal(result.score, 2);
  assert.equal(result.totalQuestions, 3);
  assert.equal(result.percentage, 67);
  assert.equal(result.passed, true);

  const civil = result.moduleBreakdown.find((m) => m.module === 'Prawo cywilne');
  const commercial = result.moduleBreakdown.find((m) => m.module === 'Prawo handlowe');
  assert.deepEqual(civil, { module: 'Prawo cywilne', correct: 2, total: 2, percentage: 100 });
  assert.deepEqual(commercial, { module: 'Prawo handlowe', correct: 0, total: 1, percentage: 0 });
});

test('buildRandomExam deduplicates prompts and samples exact count', () => {
  const pool: ExamQuestion[] = [];
  for (let i = 1; i <= 80; i += 1) {
    pool.push({
      id: `p-${i}`,
      number: i,
      originalNumber: i,
      prompt: `Unikalne pytanie nr ${i}`,
      options: ['Tak', 'Nie'],
      correctIndices: [0],
      module: i % 2 === 0 ? 'Prawo cywilne' : 'Dostęp do rynku',
      explanation: 'Opis',
    });
  }
  // Add duplicate prompt that must be filtered out
  pool.push({ ...pool[0], id: 'dup-1' });

  let seed = 42;
  const deterministicRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const randomExam = buildRandomExam(pool, 64, deterministicRng);
  assert.equal(randomExam.questionCount, 64);
  assert.equal(randomExam.questions.length, 64);
  assert.equal(randomExam.isRandom, true);

  const prompts = new Set(randomExam.questions.map((q) => q.prompt));
  assert.equal(prompts.size, 64);
  assert.equal(randomExam.questions[0].number, 1);
  assert.equal(randomExam.questions[63].number, 64);
});
