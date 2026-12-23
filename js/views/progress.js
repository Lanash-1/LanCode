// The Progress screen: streak figures, a month calendar, a year heatmap and
// how much of each topic is done.

import { formatFull, formatLong, formatMonth, formatMonthShort, formatWeekday, fromKey } from '../dates.js';
import { html, plural } from '../html.js';
import {
  difficultyProgress, firstSolveDate, heatLevel, heatmapWeeks, isSolved, monthGrid, topicProgress,
} from '../logic.js';
import { DIFFICULTIES, PROBLEMS, TOPICS } from '../plan.js';
import { entryRow, icon, meter } from './parts.js';

function tiles(c) {
  const { streak, state, counts } = c;
  const planSolved = PROBLEMS.filter((p) => isSolved(state, p.id)).length;
  const extras = Object.values(state.extras).filter((e) => !e.deleted).length;
  const tile = (label, value, unit, note) => html`
    <div class="card tile">
      <p class="tile-label">${label}</p>
      <p class="tile-value">${value}<span class="tile-unit">${unit}</span></p>
      <p class="tile-note">${note}</p>
    </div>`;
  return html`
    <section class="tiles tiles-4" aria-label="Summary">
      ${tile('Current streak', streak.current, streak.current === 1 ? 'day' : 'days',
        streak.solvedToday ? 'Including today.' : streak.current ? 'Today is still open.' : 'Starts with your next solve.')}
      ${tile('Longest streak', streak.longest, streak.longest === 1 ? 'day' : 'days', 'Your best run so far.')}
      ${tile('Problems solved', planSolved + extras, '',
        extras ? `${planSolved} from the plan, ${extras} outside it.` : `Out of ${PROBLEMS.length} in the plan.`)}
      ${tile('Days practised', counts.size, '', 'Days with at least one solve.')}
    </section>`;
}

const dayLabel = (date, count) => `${formatLong(date)}: ${count ? `${plural(count, 'problem')} solved` : 'nothing logged'}`;

function calendar(c) {
  const { year, month } = c.ui.month;
  const rows = monthGrid(year, month);
  const weekdays = rows.find((row) => row.every(Boolean)) ?? rows[1];
  return html`
    <section class="card calendar" aria-labelledby="cal-title">
      <header class="cal-head">
        <h2 id="cal-title" class="card-title" aria-live="polite">${formatMonth(year, month)}</h2>
        <div class="cal-nav">
          <button class="icon-btn" data-action="month-prev" data-fk="month-prev" aria-label="Previous month">${icon('left', 18)}</button>
          <button class="btn btn-sm" data-action="month-today" data-fk="month-today">Today</button>
          <button class="icon-btn" data-action="month-next" data-fk="month-next" aria-label="Next month">${icon('right', 18)}</button>
        </div>
      </header>
      <div class="cal-grid">
        ${weekdays.map((day) => html`<span class="cal-weekday" aria-hidden="true">${formatWeekday(day)}</span>`)}
        ${rows.flat().map((date) => {
          if (!date) return html`<span class="day day-blank"></span>`;
          const count = c.counts.get(date) ?? 0;
          const future = date > c.today;
          const classes = `day heat-${heatLevel(count)}${date === c.today ? ' is-today' : ''}${date === c.ui.selectedDay ? ' is-selected' : ''}`;
          return html`
            <button class="${classes}" data-action="select-day" data-date="${date}" data-fk="day-${date}"
              aria-label="${dayLabel(date, count)}" aria-pressed="${date === c.ui.selectedDay}"${future ? html` disabled` : ''}>
              <span class="day-num">${fromKey(date).getDate()}</span>
              ${count ? html`<span class="day-count">${icon('check', 11)}${count}</span>` : ''}
            </button>`;
        })}
      </div>
    </section>`;
}

function dayDetail(c) {
  const date = c.ui.selectedDay;
  const entries = c.log.get(date) ?? [];
  const empty = date === c.today
    ? 'Nothing yet. Today is still open.'
    : 'Nothing logged. If you solved something that day, open the problem from the Roadmap and add the date.';
  return html`
    <section class="card day-detail" aria-labelledby="day-title" aria-live="polite">
      <p class="eyebrow">${formatLong(date)}</p>
      <h2 id="day-title" class="card-title">${entries.length ? `${plural(entries.length, 'problem')} solved` : 'No problems solved'}</h2>
      ${entries.length
        ? html`<ul class="entry-list">${entries.map((entry) => entryRow(entry))}</ul>`
        : html`<p class="muted">${empty}</p>`}
    </section>`;
}

function heatmap(c) {
  const weeks = heatmapWeeks(firstSolveDate(c.counts), c.today);
  const monthOf = (week) => week[0].slice(0, 7);
  const labels = weeks.map((week, i) => {
    const changes = i === 0 || monthOf(week) !== monthOf(weeks[i - 1]);
    // Skip a first label that would collide with the next month's.
    const crowded = i === 0 && weeks.slice(1, 3).some((next) => monthOf(next) !== monthOf(week));
    return changes && !crowded ? formatMonthShort(week[0]) : '';
  });
  const total = weeks.flat().reduce((sum, date) => sum + (c.counts.get(date) ?? 0), 0);
  const days = Array.from({ length: 7 }, (_, d) => weeks[0][d]);

  return html`
    <section class="card" aria-labelledby="heat-title">
      <div class="heat-head">
        <h2 id="heat-title" class="card-title">The year at a glance</h2>
        <p class="muted">${plural(total, 'solve')} from ${formatFull(weeks[0][0])} to ${formatFull(weeks.at(-1)[6])}</p>
      </div>
      <div class="heat-scroll" tabindex="0" role="group" aria-label="Solves per day, one column per week. The month calendar above has the same numbers.">
        <div class="heat">
          <div class="heat-months" aria-hidden="true">
            ${labels.map((label) => html`<span>${label}</span>`)}
          </div>
          <div class="heat-days" aria-hidden="true">
            ${days.map((day, i) => html`<span>${i % 2 === 0 ? formatWeekday(day) : ''}</span>`)}
          </div>
          <div class="heat-grid">
            ${weeks.flat().map((date) => {
              const count = c.counts.get(date) ?? 0;
              const future = date > c.today;
              const tip = future ? formatFull(date) : `${count ? plural(count, 'problem') : 'Nothing'} on ${formatFull(date)}`;
              return html`<span class="heat-cell heat-${heatLevel(count)}${future ? ' is-future' : ''}${date === c.today ? ' is-today' : ''}"
                data-tip="${tip}"${future ? '' : html` data-action="select-day" data-date="${date}"`}></span>`;
            })}
          </div>
        </div>
      </div>
      <div class="heat-legend" aria-label="Colour scale: problems solved in a day">
        <span class="muted">Solved in a day</span>
        ${[0, 1, 2, 3, 4].map((level) => html`
          <span class="legend-step"><i class="heat-cell heat-${level}"></i>${level === 4 ? '4+' : level}</span>`)}
      </div>
    </section>`;
}

const meterRow = (name, solved, total) => html`
  <li class="meter-row">
    <span class="meter-name">${name}</span>
    ${meter(solved, total, name)}
    <span class="meter-figure">${solved}<span class="muted"> / ${total}</span></span>
  </li>`;

function breakdowns(c) {
  const topics = topicProgress(c.state, TOPICS, PROBLEMS);
  const diffs = difficultyProgress(c.state, PROBLEMS, DIFFICULTIES);
  return html`
    <div class="split">
      <section class="card" aria-labelledby="topics-title">
        <h2 id="topics-title" class="card-title">Core plan by topic</h2>
        <ul class="meter-list">${topics.map((row) => meterRow(row.topic.name, row.solved, row.total))}</ul>
      </section>
      <section class="card" aria-labelledby="diffs-title">
        <h2 id="diffs-title" class="card-title">By difficulty</h2>
        <p class="muted card-sub">All ${PROBLEMS.length} problems, core and level up.</p>
        <ul class="meter-list">${diffs.map((row) => meterRow(row.diff, row.solved, row.total))}</ul>
      </section>
    </div>`;
}

export function progressView(c) {
  return html`
    <header class="page-head">
      <h1 tabindex="-1">Progress</h1>
      <p class="page-sub">Every day you solved something, and how far through the plan you are.</p>
    </header>
    ${tiles(c)}
    <div class="split split-cal">
      ${calendar(c)}
      ${dayDetail(c)}
    </div>
    ${heatmap(c)}
    ${breakdowns(c)}`;
}
