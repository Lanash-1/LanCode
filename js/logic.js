// Everything the screens need to know, derived from the progress data.
// Pure functions: state in, answers out.

import { addDays, diffDays, startOfWeek } from './dates.js';

export function isSolved(state, id) {
  return (state.problems[id]?.solves.length ?? 0) > 0;
}

// The suggestion: the first problem in plan order that has never been solved.
export function nextProblem(state, problems) {
  return problems.find((p) => !isSolved(state, p.id)) ?? null;
}

// Map of day -> everything solved that day, plan problems first.
// Entries are { kind: 'plan', problem } or { kind: 'extra', id, extra }.
export function dayLog(state, problems) {
  const log = new Map();
  const push = (date, entry) => {
    if (!log.has(date)) log.set(date, []);
    log.get(date).push(entry);
  };
  for (const problem of problems) {
    for (const date of state.problems[problem.id]?.solves ?? []) {
      push(date, { kind: 'plan', problem });
    }
  }
  for (const [id, extra] of Object.entries(state.extras)) {
    if (!extra.deleted) push(extra.date, { kind: 'extra', id, extra });
  }
  return log;
}

export function countsByDate(log) {
  const counts = new Map();
  for (const [date, entries] of log) counts.set(date, entries.length);
  return counts;
}

export function firstSolveDate(counts) {
  let first = null;
  for (const date of counts.keys()) if (!first || date < first) first = date;
  return first;
}

// current: the run of consecutive days ending today, or ending yesterday if
// nothing is solved yet today (the streak is still alive until midnight).
export function streaks(counts, today) {
  const has = (date) => (counts.get(date) ?? 0) > 0;

  let current = 0;
  let cursor = has(today) ? today : addDays(today, -1);
  while (has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let previous = null;
  for (const date of [...counts.keys()].filter(has).sort()) {
    run = previous && diffDays(previous, date) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  }

  return { current, longest, solvedToday: has(today) };
}

// Where the user stands against one core problem a day, counted from the day
// of their first solve.
export function pace(state, problems, counts, today) {
  const core = problems.filter((p) => !p.stretch);
  const coreSolved = core.filter((p) => isSolved(state, p.id)).length;
  const remaining = core.length - coreSolved;
  const start = firstSolveDate(counts);
  const solvedToday = (counts.get(today) ?? 0) > 0;

  const base = { coreSolved, coreTotal: core.length, remaining, start };
  if (remaining === 0) return { ...base, status: 'complete', dayNumber: null, delta: 0, finishOn: null };

  // Solving one a day from here: today if it is still open, otherwise tomorrow.
  const finishOn = addDays(today, remaining - (solvedToday ? 0 : 1));
  if (!start || start > today) {
    return { ...base, status: 'not-started', dayNumber: 1, delta: 0, finishOn };
  }

  const dayNumber = diffDays(start, today) + 1;
  // Today's problem only counts against you once the day is over.
  const expected = Math.min(solvedToday ? dayNumber : dayNumber - 1, core.length);
  const delta = coreSolved - expected;
  const status = delta > 0 ? 'ahead' : delta < 0 ? 'behind' : 'on-track';
  return { ...base, status, dayNumber, delta, finishOn };
}

export function dueRevisits(state, problems, today) {
  return problems
    .filter((p) => {
      const due = state.problems[p.id]?.revisitOn;
      return due && due <= today;
    })
    .sort((a, b) => state.problems[a.id].revisitOn.localeCompare(state.problems[b.id].revisitOn));
}

export function topicProgress(state, topics, problems) {
  return topics.map((topic) => {
    const own = problems.filter((p) => p.topic === topic.id && !p.stretch);
    return { topic, total: own.length, solved: own.filter((p) => isSolved(state, p.id)).length };
  });
}

export function difficultyProgress(state, problems, difficulties) {
  return difficulties
    .map((diff) => {
      const own = problems.filter((p) => p.diff === diff);
      return { diff, total: own.length, solved: own.filter((p) => isSolved(state, p.id)).length };
    })
    .filter((row) => row.total > 0);
}

// Heatmap shade for a day's count: 0 (nothing) to 4 (four or more).
export function heatLevel(count) {
  return Math.max(0, Math.min(4, count));
}

// The heatmap shows `weeks` whole weeks. It starts at the week of the first
// solve so a new plan fills in from the left, and once that window is used up
// it becomes the trailing `weeks` weeks ending this week.
export function heatmapWeeks(firstSolve, today, weeks = 53) {
  let start = startOfWeek(firstSolve && firstSolve < today ? firstSolve : today);
  if (diffDays(start, today) >= weeks * 7) {
    start = addDays(startOfWeek(today), -(weeks - 1) * 7);
  }
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
}

// Weeks (Monday first) covering a calendar month; days outside it are null.
export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const pad = (n) => String(n).padStart(2, '0');
  const cells = [
    ...Array(lead).fill(null),
    ...Array.from({ length: days }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`),
  ];
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}
