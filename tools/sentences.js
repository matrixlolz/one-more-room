// Sentences: prints everything a rule can say.
import { loadSentences } from './load.js';

const TITLES = { facts: 'ALWAYS TRUE', events: 'WHEN SOMETHING HAPPENS ("When ..., ...")', conditions: 'WHEN SOMETHING IS TRUE (after "When", "until" and "while")', actions: 'THEN THIS HAPPENS (after a comma; "and" joins two)' };
for (const [part, list] of Object.entries(await loadSentences())) {
  console.log(`\n${TITLES[part]}\n`);
  for (const { example, means } of list) console.log(`  ${example}\n      ${means}`);
}
console.log('\nTimers: "Every 3 steps, ..." and "After every step, ..." take any of the last list.');
