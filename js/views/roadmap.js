// The Roadmap screen: the whole plan in order, topic by topic.

import { formatShort } from '../dates.js';
import { html, plural } from '../html.js';
import { isSolved } from '../logic.js';
import { CORE_COUNT, PROBLEMS, TOPICS } from '../plan.js';
import { briefing, diffChip, icon, meter, topicChip } from './parts.js';

function problemRow(problem, c, { showTopic = false } = {}) {
  const rec = c.state.problems[problem.id];
  const solved = isSolved(c.state, problem.id);
  const isNext = c.next?.id === problem.id;
  const status = solved ? 'Solved' : isNext ? 'Up next' : 'Not solved yet';
  return html`
    <li class="row${solved ? ' is-solved' : ''}${isNext ? ' is-next' : ''}">
      <button class="row-main" data-action="open-problem" data-id="${problem.id}" data-fk="row-${problem.id}">
        <span class="row-status" aria-hidden="true">${solved ? icon('check', 14) : ''}</span>
        <span class="row-title"><span class="num">${problem.id}.</span> ${problem.title}</span>
        <span class="visually-hidden">${status}.</span>
        ${isNext ? html`<span class="tag tag-next" aria-hidden="true">Up next</span>` : ''}
        ${rec?.revisitOn ? html`<span class="tag">Second look ${formatShort(rec.revisitOn)}</span>` : ''}
        ${rec?.note ? html`<span class="tag">Note</span>` : ''}
        <span class="row-chips">${showTopic ? topicChip(problem.topic) : ''}${diffChip(problem.diff)}</span>
      </button>
      <a class="icon-btn row-link" href="${problem.url}" target="_blank" rel="noopener"
        aria-label="Open ${problem.title} on LeetCode">${icon('external')}</a>
    </li>`;
}

function topicSection(topic, index, c) {
  const problems = PROBLEMS.filter((p) => p.topic === topic.id && !p.stretch);
  const solved = problems.filter((p) => isSolved(c.state, p.id)).length;
  return html`
    <section class="card topic" aria-labelledby="topic-${topic.id}">
      <header class="topic-head">
        <div>
          <p class="eyebrow">Topic ${index + 1} of ${TOPICS.length}</p>
          <h2 id="topic-${topic.id}" class="topic-title">${topic.name}</h2>
        </div>
        <div class="topic-count">
          <span class="meter-figure">${solved}<span class="muted"> / ${problems.length}</span></span>
          ${meter(solved, problems.length, `${topic.name} progress`)}
        </div>
      </header>
      <p class="goal">${topic.goal}</p>
      ${briefing(topic, c.ui.briefings.get(topic.id) ?? false, { card: false })}
      <ol class="rows">${problems.map((p) => problemRow(p, c))}</ol>
    </section>`;
}

export function roadmapView(c) {
  const stretch = PROBLEMS.filter((p) => p.stretch);
  const stretchSolved = stretch.filter((p) => isSolved(c.state, p.id)).length;
  return html`
    <header class="page-head">
      <h1 tabindex="-1">Roadmap</h1>
      <p class="page-sub">${CORE_COUNT} core problems across ${plural(TOPICS.length, 'topic')}, one a day for three months,
        then ${stretch.length} harder ones. The plan runs top to bottom. Select any problem to log a solve, add notes or flag it for a second look.</p>
    </header>
    ${TOPICS.map((topic, i) => topicSection(topic, i, c))}
    <section class="card topic" aria-labelledby="topic-stretch">
      <header class="topic-head">
        <div>
          <p class="eyebrow">After the core plan</p>
          <h2 id="topic-stretch" class="topic-title">Level up</h2>
        </div>
        <div class="topic-count">
          <span class="meter-figure">${stretchSolved}<span class="muted"> / ${stretch.length}</span></span>
          ${meter(stretchSolved, stretch.length, 'Level up progress')}
        </div>
      </header>
      <p class="goal">Harder problems that revisit every pattern, including the classic hards. They follow the core plan
        automatically, so finishing early never leaves you without a problem for the day.</p>
      <ol class="rows">${stretch.map((p) => problemRow(p, c, { showTopic: true }))}</ol>
    </section>`;
}
