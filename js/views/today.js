// The Today screen: the problem to solve, what is already done, and where the
// user stands against the plan.

import { addDays, formatFull, formatLong, formatShort, formatWeekday, startOfWeek } from '../dates.js';
import { html, plural } from '../html.js';
import { heatLevel, isSolved } from '../logic.js';
import { CORE_COUNT, PROBLEMS, topicById } from '../plan.js';
import { REVISIT_AFTER_DAYS } from '../state.js';
import { briefing, diffChip, entryRow, icon, meter, planPosition, topicChip } from './parts.js';

function problemCard(problem, label) {
  return html`
    <section class="card hero" aria-labelledby="hero-title">
      <p class="eyebrow">${label} · ${planPosition(problem)}</p>
      <h2 id="hero-title" class="hero-title"><span class="num">${problem.id}.</span> ${problem.title}</h2>
      <div class="chips">${diffChip(problem.diff)}${topicChip(problem.topic)}</div>
      <p class="focus"><span class="focus-label">What it teaches</span>${problem.focus}</p>
      <div class="actions">
        <a class="btn btn-primary" href="${problem.url}" target="_blank" rel="noopener">Open on LeetCode ${icon('external')}</a>
        <button class="btn btn-good" data-action="solve" data-id="${problem.id}">${icon('check')} Solved it</button>
        <button class="btn" data-action="solve-help" data-id="${problem.id}">Solved with help</button>
      </div>
      <p class="hint">“Solved with help” counts for today and brings the problem back in ${REVISIT_AFTER_DAYS} days for a second try.</p>
    </section>`;
}

function doneCard(c, entries) {
  const { streak, today } = c;
  return html`
    <section class="card done" aria-labelledby="done-title">
      <div class="done-head">
        <span class="done-badge">${icon('check', 22)}</span>
        <div>
          <h2 id="done-title" class="done-title">Done for today</h2>
          <p class="muted">${plural(entries.length, 'problem')} solved. Your streak is ${plural(streak.current, 'day')}.</p>
        </div>
      </div>
      <ul class="entry-list">${entries.map((entry) => entryRow(entry, { date: today, undo: true }))}</ul>
    </section>`;
}

function anotherCard(next) {
  return html`
    <section class="card another">
      <div>
        <h2 class="card-title">Have more time?</h2>
        <p class="muted">Next in your plan: ${topicById.get(next.topic).name}, ${next.diff.toLowerCase()}.</p>
      </div>
      <button class="btn btn-primary" data-action="another" data-fk="another">Give me another</button>
    </section>`;
}

function finishedCard() {
  return html`
    <section class="card hero">
      <p class="eyebrow">Plan complete</p>
      <h2 class="hero-title">You have solved all ${PROBLEMS.length} problems.</h2>
      <p class="focus">Keep the habit going: re-solve anything you flagged from the Roadmap, and log new problems below so they count on your calendar.</p>
    </section>`;
}

const PACE_VALUE = {
  'not-started': () => 'Not started',
  'on-track': () => 'On track',
  ahead: (p) => `${p.delta} ahead`,
  behind: (p) => `${-p.delta} behind`,
  complete: () => 'Complete',
};

function paceNote(pace) {
  if (pace.status === 'complete') return `All ${CORE_COUNT} core problems solved.`;
  const finish = `One a day finishes on ${formatFull(pace.finishOn)}.`;
  return pace.status === 'not-started' ? finish : `Day ${pace.dayNumber}. ${finish}`;
}

function statTiles(c) {
  const { streak, pace } = c;
  let streakNote = `Longest so far: ${plural(streak.longest, 'day')}.`;
  if (streak.longest === 0) streakNote = 'Starts with your first solve.';
  else if (streak.current > 0 && !streak.solvedToday) streakNote = 'Solve one today to keep it.';
  return html`
    <section class="tiles" aria-label="Where you stand">
      <div class="card tile">
        <p class="tile-label">Current streak</p>
        <p class="tile-value">${streak.current}<span class="tile-unit">${streak.current === 1 ? 'day' : 'days'}</span></p>
        <p class="tile-note">${streakNote}</p>
      </div>
      <div class="card tile">
        <p class="tile-label">Core plan</p>
        <p class="tile-value">${pace.coreSolved}<span class="tile-unit">of ${pace.coreTotal}</span></p>
        ${meter(pace.coreSolved, pace.coreTotal, 'Core plan progress')}
      </div>
      <div class="card tile">
        <p class="tile-label">Pace</p>
        <p class="tile-value tile-value-text">${PACE_VALUE[pace.status](pace)}</p>
        <p class="tile-note">${paceNote(pace)}</p>
      </div>
    </section>`;
}

function weekStrip(c) {
  const monday = startOfWeek(c.today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const total = days.reduce((sum, day) => sum + (c.counts.get(day) ?? 0), 0);
  return html`
    <section class="card week" aria-labelledby="week-title">
      <div class="week-head">
        <h2 id="week-title" class="card-title">This week</h2>
        <p class="muted">${plural(total, 'problem')} solved</p>
      </div>
      <ol class="week-days">
        ${days.map((day) => {
          const count = c.counts.get(day) ?? 0;
          const state = day === c.today ? ' is-today' : day > c.today ? ' is-future' : '';
          return html`
            <li class="week-day${state}" aria-label="${formatLong(day)}: ${plural(count, 'problem')}">
              <span class="week-name" aria-hidden="true">${formatWeekday(day)}</span>
              <span class="week-box heat-${heatLevel(count)}" aria-hidden="true">${count || ''}</span>
            </li>`;
        })}
      </ol>
    </section>`;
}

function revisitCard(c) {
  if (!c.revisits.length) return '';
  return html`
    <section class="card" aria-labelledby="revisit-title">
      <h2 id="revisit-title" class="card-title">${icon('again')} Second look</h2>
      <p class="muted card-sub">You flagged these to try again. Start from a blank editor, without looking at your old solution.</p>
      <ul class="entry-list">
        ${c.revisits.map((p) => html`
          <li class="entry entry-stack">
            <div class="entry-main">
              <button class="entry-title link-btn" data-action="open-problem" data-id="${p.id}"><span class="num">${p.id}.</span> ${p.title}</button>
              ${diffChip(p.diff)}
              <span class="chip chip-quiet">Due ${formatShort(c.state.problems[p.id].revisitOn)}</span>
            </div>
            <div class="entry-actions">
              <a class="btn btn-sm" href="${p.url}" target="_blank" rel="noopener">Open ${icon('external', 14)}</a>
              <button class="btn btn-sm btn-good" data-action="revisit-done" data-id="${p.id}">Solved it</button>
              <button class="btn btn-sm" data-action="revisit-again" data-id="${p.id}">Needed help again</button>
            </div>
          </li>`)}
      </ul>
    </section>`;
}

function extraForm(c) {
  return html`
    <details class="card extra" data-extra${c.ui.extraOpen ? html` open` : ''}>
      <summary>
        <span class="summary-title">Solved something outside the plan?</span>
        <span class="summary-hint">Log it so it counts on your calendar</span>
      </summary>
      <form class="extra-form" data-form="extra">
        <label class="field field-wide">Problem name
          <input name="title" required maxlength="200" autocomplete="off" placeholder="Weekly contest Q2">
        </label>
        <label class="field field-wide">Link (optional)
          <input name="url" type="url" autocomplete="off" placeholder="https://leetcode.com/problems/…">
        </label>
        <label class="field">Difficulty
          <select name="diff"><option>Easy</option><option>Medium</option><option>Hard</option></select>
        </label>
        <button class="btn btn-primary" type="submit">Log it for today</button>
      </form>
    </details>`;
}

export function todayView(c) {
  const { today, next, log, ui, state } = c;
  const entries = log.get(today) ?? [];
  const done = entries.length > 0;

  let main;
  if (!next) main = done ? [doneCard(c, entries), finishedCard()] : finishedCard();
  else if (!done) main = problemCard(next, 'Today\'s problem');
  else main = [doneCard(c, entries), ui.another ? problemCard(next, 'Next up') : anotherCard(next)];

  // The briefing opens by itself while a topic is new to the user.
  let topicCard = '';
  if (next) {
    const topic = topicById.get(next.topic);
    const started = PROBLEMS.some((p) => p.topic === topic.id && isSolved(state, p.id));
    topicCard = briefing(topic, ui.briefings.get(topic.id) ?? !started);
  }

  return html`
    <header class="page-head">
      <h1 tabindex="-1">Today</h1>
      <p class="page-sub">${formatLong(today)}</p>
    </header>
    ${main}
    ${statTiles(c)}
    ${revisitCard(c)}
    ${weekStrip(c)}
    ${topicCard}
    ${extraForm(c)}`;
}
