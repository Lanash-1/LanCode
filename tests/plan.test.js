import test from 'node:test';
import assert from 'node:assert/strict';
import { CORE_COUNT, DIFFICULTIES, PROBLEMS, TOPICS, topicById } from '../js/plan.js';

test('the core plan is 90 problems, one a day for three months', () => {
  assert.equal(CORE_COUNT, 90);
  assert.equal(PROBLEMS.filter((p) => !p.stretch).length, 90);
  assert.ok(PROBLEMS.slice(0, 90).every((p) => !p.stretch), 'core problems come first');
});

test('every problem is well formed and unique', () => {
  const ids = new Set();
  const slugs = new Set();
  for (const p of PROBLEMS) {
    assert.ok(Number.isInteger(p.id) && p.id > 0, `id of ${p.title}`);
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`);
    assert.ok(!slugs.has(p.slug), `duplicate slug ${p.slug}`);
    ids.add(p.id);
    slugs.add(p.slug);
    assert.match(p.slug, /^[a-z0-9-]+$/);
    assert.equal(p.url, `https://leetcode.com/problems/${p.slug}/`);
    assert.ok(DIFFICULTIES.includes(p.diff), `difficulty of ${p.title}`);
    assert.ok(topicById.has(p.topic), `topic of ${p.title}`);
    assert.ok(p.focus.length > 5, `focus of ${p.title}`);
  }
});

test('core topics stay together and follow the topic order', () => {
  const order = [];
  for (const p of PROBLEMS.filter((q) => !q.stretch)) {
    if (order.at(-1) !== p.topic) order.push(p.topic);
  }
  assert.deepEqual(order, TOPICS.map((t) => t.id));
});

test('each core topic opens with its easiest material', () => {
  const rank = { Easy: 0, Medium: 1, Hard: 2 };
  for (const topic of TOPICS) {
    const diffs = PROBLEMS.filter((p) => !p.stretch && p.topic === topic.id).map((p) => rank[p.diff]);
    assert.deepEqual(diffs, [...diffs].sort((a, b) => a - b), `${topic.name} ramps up`);
  }
  assert.ok(PROBLEMS.filter((p) => !p.stretch).every((p) => p.diff !== 'Hard'), 'no hard problems in core');
});

test('every topic has a briefing', () => {
  for (const t of TOPICS) {
    assert.ok(t.goal && t.ideas.length >= 3 && t.python.includes('\n'), t.name);
  }
});
