// Small pieces shared by every screen.

import { esc, html, inlineCode, raw } from '../html.js';
import { CORE_COUNT, PROBLEMS, topicById } from '../plan.js';

const ICONS = {
  external: '<path d="M7 17 17 7M9 7h8v8"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>',
  right: '<path d="m9.5 6 6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  again: '<path d="M4 12a8 8 0 1 1 2.6 5.9"/><path d="M4 18.5v-5h5"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};

export const icon = (name, size = 16) => raw(
  `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" `
  + `stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`,
);

// The coloured dot carries the difficulty at a glance; the word carries it for
// everyone, so colour is never the only signal.
export const diffChip = (diff) => html`<span class="chip"><i class="dot dot-${diff.toLowerCase()}"></i>${diff}</span>`;

export const topicChip = (topicId) => html`<span class="chip">${topicById.get(topicId).name}</span>`;

export function meter(value, total, label) {
  const width = total ? Math.round((value / total) * 1000) / 10 : 0;
  return html`<div class="meter" role="progressbar" aria-label="${label}" aria-valuemin="0"
    aria-valuemax="${total}" aria-valuenow="${value}"><div class="meter-fill" style="width:${width}%"></div></div>`;
}

// Escapes a Python snippet and dims its comments. The cheat sheets never put
// a # inside a string, so "from # to the end of the line" is enough.
function pythonCode(source) {
  return raw(source.split('\n').map((line) => {
    const at = line.search(/(^|\s)#/);
    if (at < 0) return esc(line);
    const start = line[at] === '#' ? at : at + 1;
    return `${esc(line.slice(0, start))}<span class="c">${esc(line.slice(start))}</span>`;
  }).join('\n'));
}

// "Problem 12 of 90" for the core plan, "Level up 3 of 30" after it.
export function planPosition(problem) {
  const index = PROBLEMS.indexOf(problem);
  return problem.stretch
    ? `Level up ${index - CORE_COUNT + 1} of ${PROBLEMS.length - CORE_COUNT}`
    : `Problem ${index + 1} of ${CORE_COUNT}`;
}

export function briefing(topic, open, { card = true } = {}) {
  return html`
    <details class="${card ? 'card ' : ''}briefing" data-briefing="${topic.id}"${open ? raw(' open') : ''}>
      <summary>
        <span class="summary-title">${card ? `Topic briefing: ${topic.name}` : 'Key ideas and Python toolkit'}</span>
        ${card ? html`<span class="summary-hint">Key ideas and Python toolkit</span>` : ''}
      </summary>
      <div class="briefing-body">
        ${card ? html`<p class="goal">${topic.goal}</p>` : ''}
        <ul class="ideas">${topic.ideas.map((idea) => html`<li>${inlineCode(idea)}</li>`)}</ul>
        <pre class="code" tabindex="0" aria-label="Python cheat sheet for ${topic.name}"><code>${pythonCode(topic.python)}</code></pre>
      </div>
    </details>`;
}

// One line in a "what was solved" list: a plan problem or a logged extra.
export function entryRow(entry, { date, undo = false } = {}) {
  if (entry.kind === 'plan') {
    const p = entry.problem;
    return html`
      <li class="entry">
        <span class="entry-check">${icon('check', 14)}</span>
        <button class="entry-title link-btn" data-action="open-problem" data-id="${p.id}">
          <span class="num">${p.id}.</span> ${p.title}
        </button>
        ${diffChip(p.diff)}
        ${undo ? html`<button class="btn btn-sm btn-quiet" data-action="undo-solve" data-id="${p.id}" data-date="${date}">Undo</button>` : ''}
      </li>`;
  }
  const { extra, id } = entry;
  return html`
    <li class="entry">
      <span class="entry-check">${icon('check', 14)}</span>
      ${extra.url
        ? html`<a class="entry-title" href="${extra.url}" target="_blank" rel="noopener noreferrer">${extra.title}</a>`
        : html`<span class="entry-title">${extra.title}</span>`}
      ${diffChip(extra.diff)}
      <span class="chip chip-quiet">Outside the plan</span>
      <button class="btn btn-sm btn-quiet" data-action="remove-extra" data-id="${id}">Remove</button>
    </li>`;
}
