import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkUserSchedule,
  computeSpanMinutes,
  normalizeActivity,
  normalizeDayToken,
  normalizeTime,
} from './scheduleChecker.ts';
import type { ScheduleTableSpec, UserScheduleRow } from '../types.ts';

const sampleSingleSpec: ScheduleTableSpec = {
  id: 'test-single',
  title: 'Testowy plan',
  crewMode: 'single',
  expectedDriveHours: 6.0,
  summaryNote: 'Test',
  rows: [
    { day: 'Poniedziałek', start: '06:00', end: '07:00', duration: '1h', activity: 'Inna praca', note: 'Formalności' },
    { day: 'Poniedziałek', start: '07:00', end: '11:30', duration: '4h 30m', activity: 'Jazda', note: 'Jazda 1' },
    { day: 'Poniedziałek', start: '11:30', end: '12:15', duration: '45 min', activity: 'Przerwa', note: 'Przerwa' },
    { day: 'Poniedziałek', start: '12:15', end: '13:45', duration: '1h 30m', activity: 'Jazda', note: 'Dojazd' },
  ],
};

test('normalizers parse flexible Polish times, days, and activities', () => {
  assert.equal(normalizeTime('6:00'), '06:00');
  assert.equal(normalizeTime('18.45'), '18:45');
  assert.equal(normalizeTime('24:00'), '00:00');
  assert.equal(normalizeTime('25:99'), null);

  assert.equal(computeSpanMinutes('21:00', '06:00'), 540);
  assert.equal(normalizeDayToken('Poniedziałek / Wtorek'), 'poniedzialek');
  assert.equal(normalizeDayToken('śr.'), 'sroda');

  assert.equal(normalizeActivity('Formalności przed wyjazdem'), 'inna_praca');
  assert.equal(normalizeActivity('Odpoczynek na promie'), 'odpoczynek');
  assert.equal(normalizeActivity('Jazda'), 'jazda');
});

test('checkUserSchedule accepts exact matching schedule with 100% score', () => {
  const userRows: UserScheduleRow[] = [
    { id: '1', day: 'Poniedziałek', start: '6:00', end: '7:00', activity: 'Inna praca', driver1: '', driver2: '', note: '' },
    { id: '2', day: 'Poniedziałek', start: '07:00', end: '11:30', activity: 'Jazda', driver1: '', driver2: '', note: '' },
    { id: '3', day: 'Poniedziałek', start: '11:30', end: '12:15', activity: 'Przerwa', driver1: '', driver2: '', note: '' },
    { id: '4', day: 'Poniedziałek', start: '12:15', end: '13:45', activity: 'Jazda', driver1: '', driver2: '', note: '' },
  ];

  const res = checkUserSchedule(userRows, sampleSingleSpec);
  assert.equal(res.overallPassed, true);
  assert.equal(res.scorePercent, 100);
  assert.equal(res.driveHoursMatch, true);
  assert.equal(res.continuityErrors, 0);
  assert.equal(res.continuousDriveViolations, 0);
});

test('checkUserSchedule catches 4h30 violation and continuity gaps cleanly', () => {
  const badRows: UserScheduleRow[] = [
    { id: '1', day: 'Poniedziałek', start: '06:00', end: '11:00', activity: 'Jazda', driver1: '', driver2: '', note: '' },
    { id: '2', day: 'Poniedziałek', start: '12:00', end: '13:00', activity: 'Jazda', driver1: '', driver2: '', note: '' },
  ];

  const res = checkUserSchedule(badRows, sampleSingleSpec);
  assert.equal(res.overallPassed, false);
  assert.equal(res.continuousDriveViolations, 2);
  assert.equal(res.continuityErrors, 1);
  assert.ok(res.rowCountNote !== null);
});
