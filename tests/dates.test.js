import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, diffDays, isKey, startOfWeek, toKey, todayKey } from '../js/dates.js';

test('keys are local calendar days', () => {
  assert.equal(toKey(new Date(2026, 11, 3, 23, 59)), '2026-12-03');
  assert.equal(todayKey(new Date(2027, 0, 1, 0, 0, 1)), '2027-01-01');
});

test('addDays crosses months, years and leap days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-23', 89), '2027-03-22');
});

test('diffDays counts whole days in either direction', () => {
  assert.equal(diffDays('2026-12-23', '2026-12-23'), 0);
  assert.equal(diffDays('2026-12-23', '2027-01-01'), 9);
  assert.equal(diffDays('2027-01-01', '2026-12-23'), -9);
  assert.equal(diffDays('2026-03-01', '2026-11-30'), 274);
});

test('startOfWeek returns the Monday', () => {
  assert.equal(startOfWeek('2026-12-23'), '2026-12-21'); // Wednesday
  assert.equal(startOfWeek('2026-12-21'), '2026-12-21'); // Monday
  assert.equal(startOfWeek('2026-12-27'), '2026-12-21'); // Sunday
});

test('isKey rejects malformed and impossible dates', () => {
  assert.ok(isKey('2026-12-23'));
  assert.ok(!isKey('2026-02-30'));
  assert.ok(!isKey('2026-1-5'));
  assert.ok(!isKey(20261223));
  assert.ok(!isKey(null));
});
