// The two dialogs: one problem's details, and settings.

import { formatFull } from '../dates.js';
import { html, raw } from '../html.js';
import { REVISIT_AFTER_DAYS, problemRecord } from '../state.js';
import { diffChip, icon, planPosition, topicChip } from './parts.js';

const closeButton = html`<button class="icon-btn dialog-close" data-action="close-dialog" aria-label="Close">${icon('close', 18)}</button>`;

export function problemDialog(problem, c) {
  const rec = problemRecord(c.state, problem.id);
  return html`
    <div class="dialog-body">
      ${closeButton}
      <p class="eyebrow">${planPosition(problem)}</p>
      <h2 id="problem-title" class="dialog-title"><span class="num">${problem.id}.</span> ${problem.title}</h2>
      <div class="chips">${diffChip(problem.diff)}${topicChip(problem.topic)}</div>
      <p class="focus"><span class="focus-label">What it teaches</span>${problem.focus}</p>
      <a class="btn btn-primary" href="${problem.url}" target="_blank" rel="noopener">Open on LeetCode ${icon('external')}</a>

      <section class="dialog-section" aria-labelledby="solves-title">
        <h3 id="solves-title">Solved on</h3>
        ${rec.solves.length
          ? html`<ul class="date-list">${rec.solves.map((date) => html`
              <li><span>${formatFull(date)}</span>
                <button class="btn btn-sm btn-quiet" data-action="remove-solve" data-id="${problem.id}" data-date="${date}"
                  aria-label="Remove the solve on ${formatFull(date)}">Remove</button></li>`)}</ul>`
          : html`<p class="muted">Not solved yet.</p>`}
        <form class="inline-form" data-form="add-solve" data-id="${problem.id}">
          <label class="field">Add a solve on
            <input type="date" name="date" value="${c.today}" max="${c.today}" required>
          </label>
          <button class="btn" type="submit" data-fk="add-solve">Add</button>
        </form>
      </section>

      <section class="dialog-section" aria-labelledby="revisit-h">
        <h3 id="revisit-h">Second look</h3>
        ${rec.revisitOn
          ? html`<p>Comes back on your Today page on ${formatFull(rec.revisitOn)}.</p>
              <button class="btn btn-sm" data-action="revisit-clear" data-id="${problem.id}" data-fk="revisit">Cancel the second look</button>`
          : html`<p class="muted">Flag this problem to try it again from scratch later.</p>
              <button class="btn btn-sm" data-action="revisit-set" data-id="${problem.id}" data-fk="revisit">Bring it back in ${REVISIT_AFTER_DAYS} days</button>`}
      </section>

      <section class="dialog-section" aria-labelledby="note-h">
        <h3 id="note-h">Notes</h3>
        <textarea class="note" data-note="${problem.id}" rows="5" maxlength="5000" aria-labelledby="note-h"
          placeholder="The idea in your own words, the mistake you made, the complexity…">${rec.note}</textarea>
        <p class="hint">Saved as you type.</p>
      </section>
    </div>`;
}

const THEMES = [['system', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']];

function syncSection(sync) {
  if (!sync.available) {
    return html`
      <p>Progress is saved in this browser only.</p>
      <p class="muted">Sync is built in but needs a free Firebase project to store your data.
        The setup steps are in the README under “Sync across devices”.</p>`;
  }
  if (sync.status === 'loading') return html`<p class="muted">Connecting…</p>`;
  if (!sync.user) {
    return html`
      <p>Sign in to keep your progress in step on every device.</p>
      ${sync.status === 'error' ? html`<p class="error">Sync problem: ${sync.error}</p>` : ''}
      <button class="btn btn-primary" data-action="sign-in" data-fk="sign">Sign in with Google</button>`;
  }
  const status = { syncing: 'Syncing…', synced: 'Everything is synced.', error: `Sync problem: ${sync.error}` }[sync.status] ?? '';
  return html`
    <p>Signed in as <strong>${sync.user.email || sync.user.name}</strong>.</p>
    <p class="${sync.status === 'error' ? 'error' : 'muted'}">${status}</p>
    <button class="btn btn-sm" data-action="sign-out" data-fk="sign">Sign out</button>`;
}

export function settingsDialog(c) {
  return html`
    <div class="dialog-body">
      ${closeButton}
      <h2 id="settings-title" class="dialog-title">Settings</h2>

      <section class="dialog-section" aria-labelledby="theme-h">
        <h3 id="theme-h">Appearance</h3>
        <div class="segmented" role="radiogroup" aria-labelledby="theme-h">
          ${THEMES.map(([value, label]) => html`
            <label><input type="radio" name="theme" value="${value}"${c.theme === value ? raw(' checked') : ''}><span>${label}</span></label>`)}
        </div>
      </section>

      <section class="dialog-section" aria-labelledby="sync-h">
        <h3 id="sync-h">Sync across devices</h3>
        ${syncSection(c.sync)}
      </section>

      <section class="dialog-section" aria-labelledby="backup-h">
        <h3 id="backup-h">Backup</h3>
        <p class="muted">Download your progress as a file, or load one back in. Loading merges with what is already here.</p>
        <div class="actions">
          <button class="btn btn-sm" data-action="export">Download backup</button>
          <label class="btn btn-sm">Load a backup<input class="visually-hidden" type="file" accept="application/json,.json" data-import></label>
        </div>
        <p class="hint" role="status">${c.ui.settingsMessage}</p>
      </section>

      <section class="dialog-section" aria-labelledby="reset-h">
        <h3 id="reset-h">Start over</h3>
        <p class="muted">Clears every solve, note and flag${c.sync.user ? ' on all your devices' : ''}. This cannot be undone.</p>
        <button class="btn btn-sm btn-danger" data-action="reset">Reset all progress</button>
      </section>
    </div>`;
}
