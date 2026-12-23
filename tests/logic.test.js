import test from 'node:test';
import assert from 'node:assert/strict';
import { addExtra, addSolve, emptyState, removeExtra, setRevisit } from '../js/state.js';
import {
  countsByDate, dayLog, difficultyProgress, dueRevisits, heatmapWeeks, monthGrid,
  nextProblem, pace, streaks, topicProgress,
} from '../js/logic.js';

const P = (id, extra = {}) => ({ id, title: `P${id}`, diff: 'Easy', topic: 'a', stretch: false, ...extra });
const PLAN = [P(10), P(20), P(30, { diff: 'Medium', topic: 'b' }), P(40, { diff: 'Hard', topic: 'b', stretch: true })];
const solve = (state, id, date) => addSolve(state, id, date, { now: 1 });
const counts = (state) => countsByDate(dayLog(state, PLAN));

test('nextProblem is the first unsolved problem in plan order', () => {
  let s = emptyState();
  assert.equal(nextProblem(s, PLAN).id, 10);
  s = solve(s, 20, '2026-12-23'); // solving out of order does not skip 10
  assert.equal(nextProblem(s, PLAN).id, 10);
  s = solve(s, 10, '2026-12-23');
  assert.equal(nextProblem(s, PLAN).id, 30);
  s = solve(solve(s, 30, '2026-12-24'), 40, '2026-12-24');
  assert.equal(nextProblem(s, PLAN), null);
});

test('dayLog counts re-solves and extras, and ignores deleted extras', () => {
  let s = solve(emptyState(), 10, '2026-12-23');
  s = solve(s, 10, '2026-12-30');
  s = solve(s, 20, '2026-12-23');
  s = addExtra(s, { id: 'x', title: 'Contest', date: '2026-12-23' }, 1);
  s = addExtra(s, { id: 'y', title: 'Gone', date: '2026-12-23' }, 1);
  s = removeExtra(s, 'y', 2);
  const c = counts(s);
  assert.equal(c.get('2026-12-23'), 3);
  assert.equal(c.get('2026-12-30'), 1);
  assert.equal(c.size, 2);
});

test('streak stays alive until the end of today', () => {
  let s = emptyState();
  for (const d of ['2026-12-20', '2026-12-21', '2026-12-22']) s = solve(s, 10, d);
  assert.deepEqual(streaks(counts(s), '2026-12-23'), { current: 3, longest: 3, solvedToday: false });
  assert.deepEqual(streaks(counts(solve(s, 20, '2026-12-23')), '2026-12-23'), { current: 4, longest: 4, solvedToday: true });
});

test('a missed day resets the current streak but not the longest', () => {
  let s = emptyState();
  for (const d of ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-20']) s = solve(s, 10, d);
  assert.deepEqual(streaks(counts(s), '2026-12-23'), { current: 0, longest: 3, solvedToday: false });
  assert.deepEqual(streaks(counts(emptyState()), '2026-12-23'), { current: 0, longest: 0, solvedToday: false });
});

test('streak runs across month and year boundaries', () => {
  let s = emptyState();
  for (const d of ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']) s = solve(s, 10, d);
  assert.equal(streaks(counts(s), '2027-01-02').current, 4);
});

test('pace before the first solve', () => {
  const p = pace(emptyState(), PLAN, counts(emptyState()), '2026-12-23');
  assert.equal(p.status, 'not-started');
  assert.equal(p.coreTotal, 3);
  assert.equal(p.finishOn, '2026-12-25'); // three core problems, one a day starting today
});

test('pace: on track, ahead and behind', () => {
  let s = solve(emptyState(), 10, '2026-12-23');
  let p = pace(s, PLAN, counts(s), '2026-12-23');
  assert.deepEqual([p.status, p.dayNumber, p.delta, p.finishOn], ['on-track', 1, 0, '2026-12-25']);

  // Next morning, nothing solved yet today: still on track.
  p = pace(s, PLAN, counts(s), '2026-12-24');
  assert.deepEqual([p.status, p.dayNumber, p.delta, p.finishOn], ['on-track', 2, 0, '2026-12-25']);

  // Two days later with nothing new: one behind.
  p = pace(s, PLAN, counts(s), '2026-12-25');
  assert.deepEqual([p.status, p.delta], ['behind', -1]);

  // Two solved on day one: one ahead.
  s = solve(s, 20, '2026-12-23');
  p = pace(s, PLAN, counts(s), '2026-12-23');
  assert.deepEqual([p.status, p.delta, p.finishOn], ['ahead', 1, '2026-12-24']);
});

test('pace ignores stretch problems and reports completion', () => {
  let s = solve(emptyState(), 40, '2026-12-23');
  assert.equal(pace(s, PLAN, counts(s), '2026-12-23').coreSolved, 0);
  for (const id of [10, 20, 30]) s = solve(s, id, '2026-12-23');
  assert.equal(pace(s, PLAN, counts(s), '2026-12-23').status, 'complete');
});

test('dueRevisits lists what is due, oldest first', () => {
  let s = setRevisit(emptyState(), 20, '2026-12-23', 1);
  s = setRevisit(s, 10, '2026-12-25', 1);
  s = setRevisit(s, 30, '2026-12-20', 1);
  assert.deepEqual(dueRevisits(s, PLAN, '2026-12-23').map((p) => p.id), [30, 20]);
  assert.deepEqual(dueRevisits(s, PLAN, '2026-12-19'), []);
});

test('topic and difficulty progress', () => {
  const s = solve(solve(emptyState(), 10, '2026-12-23'), 40, '2026-12-23');
  const topics = topicProgress(s, [{ id: 'a' }, { id: 'b' }], PLAN);
  assert.deepEqual(topics.map((t) => [t.topic.id, t.solved, t.total]), [['a', 1, 2], ['b', 0, 1]]);
  const diffs = difficultyProgress(s, PLAN, ['Easy', 'Medium', 'Hard']);
  assert.deepEqual(diffs.map((d) => [d.diff, d.solved, d.total]), [['Easy', 1, 2], ['Medium', 0, 1], ['Hard', 1, 1]]);
});

test('heatmap starts at the first solve week, then trails today', () => {
  let weeks = heatmapWeeks(null, '2026-12-23');
  assert.equal(weeks.length, 53);
  assert.equal(weeks[0][0], '2026-12-21');
  assert.equal(weeks[52][6], '2027-12-26');

  weeks = heatmapWeeks('2026-12-23', '2027-03-01');
  assert.equal(weeks[0][0], '2026-12-21');

  weeks = heatmapWeeks('2026-12-23', '2028-06-14'); // more than a year in
  assert.equal(weeks[52][0], '2028-06-12');
  assert.ok(weeks[52].includes('2028-06-14'));
});

test('monthGrid lays a month out Monday first', () => {
  const dec = monthGrid(2026, 11);
  assert.deepEqual(dec[0], [null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  assert.equal(dec.at(-1)[3], '2026-12-31');
  assert.equal(dec.flat().filter(Boolean).length, 31);
  assert.equal(monthGrid(2027, 1).flat().filter(Boolean).length, 28);
});
