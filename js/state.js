// Progress data and the pure operations on it. Nothing here touches the DOM,
// localStorage or the network, so it runs unchanged in Node for the tests.
//
// Shape:
//   {
//     v: 1,
//     problems: { [leetcodeNumber]: { solves: ['YYYY-MM-DD'], help, note, revisitOn, u } },
//     extras:   { [id]: { title, url, diff, date, deleted, u } },
//   }
//
// Every record carries `u`, the time it was last changed. Two copies of the
// data (this browser and the cloud) are merged record by record, newest wins.

import { isKey } from './dates.js';

export const VERSION = 1;
export const REVISIT_AFTER_DAYS = 7;
const NOTE_LIMIT = 5000;
const TITLE_LIMIT = 200;
const DIFFS = ['Easy', 'Medium', 'Hard'];

export function emptyState() {
  return { v: VERSION, problems: {}, extras: {} };
}

const blankProblem = () => ({ solves: [], help: false, note: '', revisitOn: null, u: 0 });

export function problemRecord(state, id) {
  return state.problems[id] ?? blankProblem();
}

function withProblem(state, id, change, now) {
  const next = { ...problemRecord(state, id), ...change, u: now };
  return { ...state, problems: { ...state.problems, [id]: next } };
}

// Logs a solve on `date`. `revisitOn` is left alone unless one is passed:
// a date schedules a second look, null clears it.
export function addSolve(state, id, date, { help = false, revisitOn, now = Date.now() } = {}) {
  const rec = problemRecord(state, id);
  const solves = [...new Set([...rec.solves, date])].sort();
  const change = { solves, help };
  if (revisitOn !== undefined) change.revisitOn = revisitOn;
  return withProblem(state, id, change, now);
}

export function removeSolve(state, id, date, now = Date.now()) {
  const rec = problemRecord(state, id);
  const solves = rec.solves.filter((d) => d !== date);
  const change = { solves };
  if (solves.length === 0) Object.assign(change, { help: false, revisitOn: null });
  return withProblem(state, id, change, now);
}

export function setNote(state, id, note, now = Date.now()) {
  return withProblem(state, id, { note: String(note).slice(0, NOTE_LIMIT) }, now);
}

export function setRevisit(state, id, revisitOn, now = Date.now()) {
  return withProblem(state, id, { revisitOn }, now);
}

export function addExtra(state, { id, title, url = '', diff = 'Easy', date }, now = Date.now()) {
  const extra = cleanExtra({ title, url, diff, date, deleted: false, u: now });
  if (!extra) return state;
  return { ...state, extras: { ...state.extras, [id]: extra } };
}

// Deleted extras stay behind as tombstones so the deletion reaches other devices.
export function removeExtra(state, id, now = Date.now()) {
  const extra = state.extras[id];
  if (!extra) return state;
  return { ...state, extras: { ...state.extras, [id]: { ...extra, deleted: true, u: now } } };
}

// Clears everything. Records are blanked rather than removed so that the
// reset also wins when merged with an older copy on another device.
export function resetAll(state, now = Date.now()) {
  const problems = {};
  for (const id of Object.keys(state.problems)) problems[id] = { ...blankProblem(), u: now };
  const extras = {};
  for (const [id, extra] of Object.entries(state.extras)) extras[id] = { ...extra, deleted: true, u: now };
  return { v: VERSION, problems, extras };
}

function mergeRecords(a = {}, b = {}) {
  const out = { ...a };
  for (const [key, rec] of Object.entries(b)) {
    if (!out[key] || rec.u > out[key].u) out[key] = rec;
  }
  return out;
}

// Combines two copies of the data. On a tie the first argument wins.
export function merge(a, b) {
  return {
    v: VERSION,
    problems: mergeRecords(a.problems, b.problems),
    extras: mergeRecords(a.extras, b.extras),
  };
}

function newerRecords(local = {}, remote = {}) {
  const out = {};
  for (const [key, rec] of Object.entries(local)) {
    if (!remote[key] || rec.u > remote[key].u) out[key] = rec;
  }
  return out;
}

// The records in `local` that `remote` is missing or has an older copy of.
// Returns null when there is nothing to send.
export function newerThan(local, remote) {
  const problems = newerRecords(local.problems, remote.problems);
  const extras = newerRecords(local.extras, remote.extras);
  const out = {};
  if (Object.keys(problems).length) out.problems = problems;
  if (Object.keys(extras).length) out.extras = extras;
  return Object.keys(out).length ? out : null;
}

export function sameState(a, b) {
  return !newerThan(a, b) && !newerThan(b, a);
}

const cleanTime = (u) => (Number.isFinite(u) && u > 0 ? u : 0);

function cleanProblem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const solves = Array.isArray(raw.solves) ? [...new Set(raw.solves.filter(isKey))].sort() : [];
  return {
    solves,
    help: raw.help === true,
    note: typeof raw.note === 'string' ? raw.note.slice(0, NOTE_LIMIT) : '',
    revisitOn: isKey(raw.revisitOn) ? raw.revisitOn : null,
    u: cleanTime(raw.u),
  };
}

export function cleanUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function cleanExtra(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, TITLE_LIMIT) : '';
  if (!title || !isKey(raw.date)) return null;
  return {
    title,
    url: cleanUrl(raw.url),
    diff: DIFFS.includes(raw.diff) ? raw.diff : 'Easy',
    date: raw.date,
    deleted: raw.deleted === true,
    u: cleanTime(raw.u),
  };
}

// Turns anything (an imported backup, a cloud document, old localStorage) into
// a well-formed state, dropping whatever does not fit.
export function sanitize(raw) {
  const state = emptyState();
  if (!raw || typeof raw !== 'object') return state;
  for (const [key, value] of Object.entries(raw.problems ?? {})) {
    const rec = cleanProblem(value);
    if (rec && /^\d+$/.test(key)) state.problems[key] = rec;
  }
  for (const [key, value] of Object.entries(raw.extras ?? {})) {
    const rec = cleanExtra(value);
    if (rec && /^[\w-]{1,64}$/.test(key)) state.extras[key] = rec;
  }
  return state;
}
