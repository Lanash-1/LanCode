import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addExtra, addSolve, emptyState, merge, newerThan, removeExtra, removeSolve,
  resetAll, sameState, sanitize, setNote, setRevisit,
} from '../js/state.js';

test('addSolve records a day once and keeps days sorted', () => {
  let s = emptyState();
  s = addSolve(s, 1, '2026-12-25', { now: 10 });
  s = addSolve(s, 1, '2026-12-23', { now: 20 });
  s = addSolve(s, 1, '2026-12-25', { now: 30 });
  assert.deepEqual(s.problems[1].solves, ['2026-12-23', '2026-12-25']);
  assert.equal(s.problems[1].u, 30);
});

test('addSolve does not mutate the state it was given', () => {
  const before = emptyState();
  addSolve(before, 1, '2026-12-23');
  assert.deepEqual(before, emptyState());
});

test('a solve with help schedules a revisit and a clean solve clears it', () => {
  let s = addSolve(emptyState(), 1, '2026-12-23', { help: true, revisitOn: '2026-12-30', now: 1 });
  assert.equal(s.problems[1].help, true);
  assert.equal(s.problems[1].revisitOn, '2026-12-30');
  s = addSolve(s, 1, '2026-12-30', { revisitOn: null, now: 2 });
  assert.equal(s.problems[1].help, false);
  assert.equal(s.problems[1].revisitOn, null);
});

test('adding a solve without a revisit option leaves the revisit alone', () => {
  let s = setRevisit(emptyState(), 1, '2027-01-05', 1);
  s = addSolve(s, 1, '2026-12-20', { now: 2 });
  assert.equal(s.problems[1].revisitOn, '2027-01-05');
});

test('removing the last solve also clears help and revisit, but keeps the note', () => {
  let s = addSolve(emptyState(), 1, '2026-12-23', { help: true, revisitOn: '2026-12-30', now: 1 });
  s = setNote(s, 1, 'use a dict', 2);
  s = removeSolve(s, 1, '2026-12-23', 3);
  assert.deepEqual(s.problems[1], { solves: [], help: false, note: 'use a dict', revisitOn: null, u: 3 });
});

test('merge keeps the newer copy of each record', () => {
  const phone = addSolve(addSolve(emptyState(), 1, '2026-12-23', { now: 100 }), 2, '2026-12-23', { now: 100 });
  const laptop = addSolve(addSolve(emptyState(), 1, '2026-12-24', { now: 200 }), 3, '2026-12-24', { now: 50 });
  const merged = merge(phone, laptop);
  assert.deepEqual(merged.problems[1].solves, ['2026-12-24']);
  assert.deepEqual(Object.keys(merged.problems).sort(), ['1', '2', '3']);
  assert.ok(sameState(merged, merge(laptop, phone)), 'merge order does not matter');
});

test('an undo on one device survives merging with the older solve', () => {
  const solved = addSolve(emptyState(), 1, '2026-12-23', { now: 100 });
  const undone = removeSolve(solved, 1, '2026-12-23', 200);
  assert.deepEqual(merge(solved, undone).problems[1].solves, []);
  assert.deepEqual(merge(undone, solved).problems[1].solves, []);
});

test('newerThan returns only what the other side lacks', () => {
  const remote = addSolve(emptyState(), 1, '2026-12-23', { now: 100 });
  let local = addSolve(remote, 2, '2026-12-24', { now: 150 });
  local = addExtra(local, { id: 'x1', title: 'Contest Q1', date: '2026-12-24' }, 160);
  assert.deepEqual(Object.keys(newerThan(local, remote).problems), ['2']);
  assert.deepEqual(Object.keys(newerThan(local, remote).extras), ['x1']);
  assert.equal(newerThan(remote, local), null);
  assert.equal(newerThan(local, local), null);
});

test('deleting an extra leaves a tombstone that wins a merge', () => {
  const added = addExtra(emptyState(), { id: 'x1', title: 'Contest Q1', date: '2026-12-24' }, 100);
  const removed = removeExtra(added, 'x1', 200);
  assert.equal(merge(added, removed).extras.x1.deleted, true);
});

test('addExtra rejects blank titles and unsafe links', () => {
  assert.deepEqual(addExtra(emptyState(), { id: 'a', title: '   ', date: '2026-12-24' }).extras, {});
  const s = addExtra(emptyState(), { id: 'a', title: 'T', url: 'javascript:alert(1)', date: '2026-12-24' });
  assert.equal(s.extras.a.url, '');
  const ok = addExtra(emptyState(), { id: 'a', title: 'T', url: 'https://leetcode.com/problems/x/', date: '2026-12-24' });
  assert.equal(ok.extras.a.url, 'https://leetcode.com/problems/x/');
});

test('sanitize drops anything malformed', () => {
  const s = sanitize({
    problems: {
      1: { solves: ['2026-12-23', 'nope', '2026-12-23', 5], help: 'yes', note: 7, revisitOn: '2026-13-01', u: 'x' },
      '<b>': { solves: ['2026-12-23'] },
      2: 'junk',
    },
    extras: {
      ok: { title: ' Extra ', url: 'ftp://x', diff: 'Brutal', date: '2026-12-23', u: 5 },
      bad: { title: 'No date' },
    },
  });
  assert.deepEqual(s.problems, { 1: { solves: ['2026-12-23'], help: false, note: '', revisitOn: null, u: 0 } });
  assert.deepEqual(s.extras, { ok: { title: 'Extra', url: '', diff: 'Easy', date: '2026-12-23', deleted: false, u: 5 } });
  assert.deepEqual(sanitize(null), emptyState());
  assert.deepEqual(sanitize('garbage'), emptyState());
});

test('a reset empties the data and wins over older copies', () => {
  let s = addSolve(emptyState(), 1, '2026-12-23', { now: 100 });
  s = setNote(s, 1, 'note', 110);
  s = addExtra(s, { id: 'x1', title: 'Contest Q1', date: '2026-12-24' }, 120);
  const reset = resetAll(s, 200);
  assert.deepEqual(reset.problems[1], { solves: [], help: false, note: '', revisitOn: null, u: 200 });
  assert.equal(reset.extras.x1.deleted, true);
  assert.ok(sameState(merge(s, reset), reset));
});
