// Wires everything together: routing, rendering, and every button on the page.

import { addDays, fromKey, isKey, todayKey } from './dates.js';
import { mount } from './html.js';
import * as logic from './logic.js';
import { PROBLEMS, problemById } from './plan.js';
import * as ops from './state.js';
import { prefs, store } from './store.js';
import { sync } from './sync.js';
import { problemDialog, settingsDialog } from './views/dialogs.js';
import { progressView } from './views/progress.js';
import { roadmapView } from './views/roadmap.js';
import { todayView } from './views/today.js';

const ROUTES = {
  today: { view: todayView, title: 'Today' },
  progress: { view: progressView, title: 'Progress' },
  roadmap: { view: roadmapView, title: 'Roadmap' },
};

const view = document.getElementById('view');
const foot = document.getElementById('foot');
const tip = document.getElementById('tip');
const problemEl = document.getElementById('problem-dialog');
const settingsEl = document.getElementById('settings-dialog');

const monthOf = (key) => ({ year: fromKey(key).getFullYear(), month: fromKey(key).getMonth() });
const readRoute = () => {
  const name = location.hash.replace(/^#\/?/, '');
  return ROUTES[name] ? name : 'today';
};

let today = todayKey();

// What is on screen right now. None of this is saved.
const ui = {
  route: readRoute(),
  month: monthOf(today),
  selectedDay: today,
  briefings: new Map(),   // topic id -> open?, once the user has toggled it
  extraOpen: false,
  another: prefs.get('anotherOn') === today,
  problemId: null,
  returnFocus: null,
  settingsMessage: '',
};

function context() {
  const state = store.state;
  const log = logic.dayLog(state, PROBLEMS);
  const counts = logic.countsByDate(log);
  return {
    state, today, log, counts, ui, sync,
    theme: prefs.get('theme'),
    streak: logic.streaks(counts, today),
    pace: logic.pace(state, PROBLEMS, counts, today),
    next: logic.nextProblem(state, PROBLEMS),
    revisits: logic.dueRevisits(state, PROBLEMS, today),
  };
}

// ---- Rendering -----------------------------------------------------------

// Re-rendering replaces the markup, so put keyboard focus back where it was:
// on the same control if it still exists, otherwise on the heading.
function renderInto(container, template) {
  const active = document.activeElement;
  const hadFocus = container.contains(active);
  const key = hadFocus ? active.dataset.fk : null;
  mount(container, template);
  if (!hadFocus) return;
  const target = (key && container.querySelector(`[data-fk="${CSS.escape(key)}"]`))
    || container.querySelector('h1, .dialog-title');
  target?.focus({ preventScroll: true });
}

function renderView() {
  renderInto(view, ROUTES[ui.route].view(context()));
  document.title = `${ROUTES[ui.route].title} · LanCode`;
  for (const link of document.querySelectorAll('.nav a')) {
    if (link.dataset.route === ui.route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  // On narrow screens the heatmap scrolls sideways; start it at today.
  const scroller = view.querySelector('.heat-scroll');
  const cell = scroller?.querySelector('.heat-cell.is-today');
  if (cell) scroller.scrollLeft = cell.offsetLeft - scroller.clientWidth / 2;
}

function renderProblem() {
  const problem = problemById.get(ui.problemId);
  if (problem) renderInto(problemEl, problemDialog(problem, context()));
}

function renderSettings() {
  renderInto(settingsEl, settingsDialog(context()));
}

function renderFoot() {
  let text = 'Progress is saved in this browser only.';
  if (sync.available && sync.status === 'loading') text = '';
  else if (sync.user) {
    text = {
      synced: `Synced as ${sync.user.email || sync.user.name}.`,
      syncing: 'Syncing…',
      error: 'Sync problem. Open Settings for details.',
    }[sync.status] ?? '';
  } else if (sync.available) text = 'Not signed in. Progress is saved in this browser only.';
  foot.textContent = text;
}

const isField = (el) => Boolean(el?.matches?.('input, select, textarea'));
let stale = false;

// origin 'local' is something the user just did here. Anything else (sync,
// another tab, the date rolling over) is background news and must not wipe a
// form the user is typing in.
function refresh(origin = 'local') {
  const active = document.activeElement;
  const typing = isField(active);
  const background = origin !== 'local';

  if (background && typing && view.contains(active)) stale = true;
  else renderView();

  // The note box saves while the user is still typing, so never redraw it
  // underneath them.
  const inNote = Boolean(active?.matches?.('[data-note]'));
  const inDialogField = typing && problemEl.contains(active);
  if (problemEl.open && !inNote && !(background && inDialogField)) renderProblem();
  if (settingsEl.open) renderSettings();
}

view.addEventListener('focusout', () => {
  setTimeout(() => {
    if (stale && !(isField(document.activeElement) && view.contains(document.activeElement))) {
      stale = false;
      renderView();
    }
  });
});

// ---- Actions -------------------------------------------------------------

const revisitDate = () => addDays(today, ops.REVISIT_AFTER_DAYS);
const solveClean = ({ id }) => store.update((s) => ops.addSolve(s, id, today, { revisitOn: null }));
const solveWithHelp = ({ id }) => store.update((s) => ops.addSolve(s, id, today, { help: true, revisitOn: revisitDate() }));
const unsolve = ({ id, date }) => store.update((s) => ops.removeSolve(s, id, date));

function shiftMonth(by) {
  const d = new Date(ui.month.year, ui.month.month + by, 1);
  ui.month = { year: d.getFullYear(), month: d.getMonth() };
  renderView();
}

function selectDay(date, { reveal = false } = {}) {
  ui.selectedDay = date;
  ui.month = monthOf(date);
  renderView();
  if (reveal) view.querySelector('.calendar')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function openProblem(id, opener) {
  ui.problemId = id;
  ui.returnFocus = opener?.dataset.fk ?? null;
  renderProblem();
  if (!problemEl.open) problemEl.showModal();
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(store.state, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `lancode-backup-${today}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  ui.settingsMessage = 'Backup downloaded.';
  renderSettings();
}

async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data || typeof data !== 'object' || typeof data.problems !== 'object') throw new Error('wrong shape');
    const changed = store.absorb(data, 'import');
    ui.settingsMessage = changed ? 'Backup loaded.' : 'Nothing new in that backup.';
  } catch {
    ui.settingsMessage = 'That file is not a LanCode backup.';
  }
  renderSettings();
}

function resetProgress() {
  if (!confirm('Reset all progress? Every solve, note and flag will be cleared. This cannot be undone.')) return;
  ui.another = false;
  prefs.set('anotherOn', null);
  ui.settingsMessage = '';
  store.update((s) => ops.resetAll(s));
}

const actions = {
  solve: solveClean,
  'solve-help': solveWithHelp,
  'undo-solve': unsolve,
  'remove-solve': unsolve,
  'revisit-done': solveClean,
  'revisit-again': solveWithHelp,
  'revisit-set': ({ id }) => store.update((s) => ops.setRevisit(s, id, revisitDate())),
  'revisit-clear': ({ id }) => store.update((s) => ops.setRevisit(s, id, null)),
  'remove-extra': ({ id }) => store.update((s) => ops.removeExtra(s, id)),
  another() {
    ui.another = true;
    prefs.set('anotherOn', today);
    renderView();
  },
  'open-problem': ({ id }, el) => openProblem(Number(id), el),
  'close-dialog': (_, el) => el.closest('dialog').close(),
  'open-settings'() {
    ui.settingsMessage = '';
    renderSettings();
    settingsEl.showModal();
  },
  'month-prev': () => shiftMonth(-1),
  'month-next': () => shiftMonth(1),
  'month-today': () => selectDay(today),
  'select-day': ({ date }, el) => selectDay(date, { reveal: el.classList.contains('heat-cell') }),
  'sign-in': () => sync.signIn(),
  'sign-out': () => sync.signOut(),
  export: exportBackup,
  reset: resetProgress,
};

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  actions[el.dataset.action]?.(el.dataset, el);
});

const newId = () => crypto.randomUUID?.() ?? `x${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

const forms = {
  extra(data) {
    ui.extraOpen = false;
    store.update((s) => ops.addExtra(s, {
      id: newId(), title: data.get('title'), url: data.get('url'), diff: data.get('diff'), date: today,
    }));
  },
  'add-solve'(data, form) {
    const date = data.get('date');
    if (isKey(date) && date <= today) store.update((s) => ops.addSolve(s, form.dataset.id, date));
  },
};

document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  forms[form.dataset.form]?.(new FormData(form), form);
});

document.addEventListener('change', (event) => {
  const el = event.target;
  if (el.name === 'theme') {
    prefs.set('theme', el.value);
    applyTheme();
  } else if (el.matches('[data-import]') && el.files[0]) {
    importBackup(el.files[0]);
  }
});

// <details> remember whether the user opened or closed them across re-renders.
document.addEventListener('toggle', (event) => {
  const el = event.target;
  if (el.dataset?.briefing) ui.briefings.set(el.dataset.briefing, el.open);
  else if (el.dataset && 'extra' in el.dataset) ui.extraOpen = el.open;
}, true);

function applyTheme() {
  const theme = prefs.get('theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
}

// ---- Notes: saved shortly after typing stops -----------------------------

let noteTimer = null;
let pendingNote = null;

function flushNote() {
  clearTimeout(noteTimer);
  if (!pendingNote) return;
  const { id, text } = pendingNote;
  pendingNote = null;
  if (ops.problemRecord(store.state, id).note !== text) store.update((s) => ops.setNote(s, id, text));
}

document.addEventListener('input', (event) => {
  const el = event.target.closest?.('[data-note]');
  if (!el) return;
  pendingNote = { id: el.dataset.note, text: el.value };
  clearTimeout(noteTimer);
  noteTimer = setTimeout(flushNote, 500);
});
document.addEventListener('focusout', (event) => {
  if (event.target.matches?.('[data-note]')) flushNote();
});
window.addEventListener('pagehide', flushNote);

// ---- Dialogs -------------------------------------------------------------

for (const dialog of [problemEl, settingsEl]) {
  // A click on the dimmed backdrop lands on the dialog element itself.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

problemEl.addEventListener('close', () => {
  flushNote();
  ui.problemId = null;
  if (ui.returnFocus) view.querySelector(`[data-fk="${CSS.escape(ui.returnFocus)}"]`)?.focus();
});

// ---- Heatmap tooltip -----------------------------------------------------

function showTip(el) {
  tip.textContent = el.dataset.tip;
  tip.hidden = false;
  const box = el.getBoundingClientRect();
  const size = tip.getBoundingClientRect();
  const left = Math.max(8, Math.min(box.left + box.width / 2 - size.width / 2, innerWidth - size.width - 8));
  const top = box.top - size.height - 8 < 8 ? box.bottom + 8 : box.top - size.height - 8;
  tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

document.addEventListener('pointerover', (event) => {
  const el = event.target.closest?.('[data-tip]');
  if (el) showTip(el);
  else tip.hidden = true;
});
document.addEventListener('scroll', () => { tip.hidden = true; }, true);

// ---- Start ---------------------------------------------------------------

window.addEventListener('hashchange', () => {
  ui.route = readRoute();
  renderView();
  scrollTo(0, 0);
  view.querySelector('h1')?.focus({ preventScroll: true });
});

// A page left open overnight should move on to the new day.
function checkDay() {
  const now = todayKey();
  if (now === today) return;
  if (ui.selectedDay === today) {
    ui.selectedDay = now;
    ui.month = monthOf(now);
  }
  today = now;
  ui.another = prefs.get('anotherOn') === today;
  refresh('clock');
}
setInterval(checkDay, 60_000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) checkDay();
});

store.subscribe(refresh);
sync.subscribe(() => {
  renderFoot();
  if (settingsEl.open) renderSettings();
});

applyTheme();
renderView();
renderFoot();
sync.start();
