// Holds the progress data for this browser: loads it from localStorage, saves
// every change, and tells the screens (and the sync layer) when it changes.

import { emptyState, merge, sameState, sanitize } from './state.js';

const DATA_KEY = 'lancode.progress.v1';
const PREFS_KEY = 'lancode.ui.v1';

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: keep working in memory for this visit.
  }
}

let state = sanitize(read(DATA_KEY)) ?? emptyState();
const listeners = new Set();

function commit(next, origin) {
  state = next;
  write(DATA_KEY, state);
  for (const listener of listeners) listener(origin);
}

export const store = {
  get state() {
    return state;
  },

  // A change made by the user here. `change` is a pure function from state.js.
  update(change) {
    const next = change(state);
    if (next !== state) commit(next, 'local');
  },

  // Folds in a copy from elsewhere (the cloud, a backup file). Newest wins.
  absorb(incoming, origin = 'remote') {
    const merged = merge(state, sanitize(incoming));
    if (sameState(merged, state)) return false;
    commit(merged, origin);
    return true;
  },

  // Called with 'local', 'remote' or 'import' after every change.
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

// Another tab of this site changed the data.
window.addEventListener('storage', (event) => {
  if (event.key !== DATA_KEY) return;
  state = sanitize(read(DATA_KEY));
  for (const listener of listeners) listener('remote');
});

// Preferences that belong to this browser only and are never synced.
const prefState = { theme: 'system', anotherOn: null, ...(read(PREFS_KEY) ?? {}) };

export const prefs = {
  get: (key) => prefState[key],
  set(key, value) {
    prefState[key] = value;
    write(PREFS_KEY, prefState);
  },
};
