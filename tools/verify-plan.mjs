// Checks every problem in js/plan.js against LeetCode: number, title,
// difficulty, and that it is free to open. Run with `npm run verify-plan`.

import { PROBLEMS } from '../js/plan.js';

const QUERY = `query q($s: String!) {
  question(titleSlug: $s) { questionFrontendId title difficulty isPaidOnly }
}`;

async function lookup(slug) {
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com/problemset/' },
    body: JSON.stringify({ query: QUERY, variables: { s: slug } }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).data?.question ?? null;
}

const problems = [];
for (const p of PROBLEMS) {
  try {
    const q = await lookup(p.slug);
    const issues = [];
    if (!q) issues.push('slug not found');
    else {
      if (Number(q.questionFrontendId) !== p.id) issues.push(`number is ${q.questionFrontendId}`);
      if (q.title !== p.title) issues.push(`title is "${q.title}"`);
      if (q.difficulty !== p.diff) issues.push(`difficulty is ${q.difficulty}`);
      if (q.isPaidOnly) issues.push('premium only');
    }
    if (issues.length) problems.push(`${p.id} ${p.slug}: ${issues.join('; ')}`);
  } catch (err) {
    problems.push(`${p.id} ${p.slug}: lookup failed (${err.message})`);
  }
  await new Promise((r) => setTimeout(r, 120));
}

const ids = PROBLEMS.map((p) => p.id);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) problems.push(`duplicate ids: ${dupes.join(', ')}`);

if (problems.length) {
  console.log(`${problems.length} issue(s) in ${PROBLEMS.length} problems:`);
  for (const line of problems) console.log(`  ${line}`);
  process.exit(1);
}
console.log(`All ${PROBLEMS.length} problems match LeetCode.`);
