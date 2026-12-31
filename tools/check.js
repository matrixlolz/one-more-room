// Check: plays every room and says what is wrong or could be nicer.
//
//   node tools/check.js                    all rooms and pictures
//   node tools/check.js rooms/my-room.txt  only this one
//   node tools/check.js --solve ...        also shows the shortest way out
//   node tools/check.js --since main       a close look at what changed since then,
//                                          and a quick one at everything else
import { execFileSync } from 'node:child_process';
import { appendFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { loadSentences, loadTexts } from './load.js';
import { judge, shapeOf } from '../src/judge.js';
import { readPicture } from '../src/pictures.js';
import { packRoom, SITE_URL } from '../src/settings.js';

const args = process.argv.slice(2);
const showWay = args.includes('--solve');
const since = args.includes('--since') ? args[args.indexOf('--since') + 1] : null;
const wanted = args.filter((arg) => !arg.startsWith('--') && arg !== since).map((arg) => basename(arg, '.txt'));
const changed = since && new Set(execFileSync('git', ['diff', '--name-only', `${since}...HEAD`], { encoding: 'utf8' }).split('\n'));
const onGitHub = Boolean(process.env.GITHUB_ACTIONS);
const report = [];
let bad = 0;

const say = (text) => { console.log(text); report.push(text); };
function problem(file, line, message) {
  bad++;
  say(`  ✗ ${line ? `line ${line}: ` : ''}${message}`);
  if (onGitHub) console.log(`::error file=${file}${line ? `,line=${line}` : ''}::${message.replace(/%/g, '%25').replace(/\n/g, ' ')}`);
}

const sentences = await loadSentences();
const pictures = new Map();
for (const { id, file, text } of await loadTexts('pictures/')) {
  const { picture, mistakes } = readPicture(text);
  pictures.set(id, picture);
  if (wanted.length && !wanted.includes(id)) continue;
  if (mistakes.length) {
    say(`${file}`);
    for (const { line, message } of mistakes) problem(file, line, message);
  }
}

const rooms = await loadTexts('rooms/');
const titles = new Map();
const shapes = new Map();
let played = 0;
for (const { id, file, text } of rooms) {
  const asked = changed ? changed.has(file) : !wanted.length || wanted.includes(id);
  const verdict = judge(text, sentences, { id, rules: asked, effort: asked ? {} : { most: 1 } });
  const { draft, room, problems, notes, shortest, seen } = verdict;
  const title = draft.title.toLowerCase();
  const shape = room && shapeOf(room);
  if (asked) {
    played++;
    say(`${file}  "${draft.title}" by ${draft.by}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) problem(file, 0, 'Name the file with small letters, numbers and hyphens, such as "wet-feet.txt".');
    if (titles.has(title)) problem(file, 0, `${titles.get(title)} already has this title.`);
    if (shape && shapes.has(shape)) problem(file, 0, `The map is the same as in ${shapes.get(shape)}.`);
    for (const { line, message } of problems) problem(file, line, message);
    if (room && !problems.length) say(`  ✓ can be finished${shortest ? ` in ${shortest.length} moves` : ''} (${seen} positions tried)`);
    if (showWay && shortest) say(`    shortest: ${shortest}`);
    for (const note of notes) say(`  · ${note}`);
    const plain = [...draft.things.keys()].filter((kind) => !pictures.has(pictureName(kind)));
    if (changed && room) say(`  ▶ Play it: ${SITE_URL}#/try/${packRoom(text)}`);
    if (plain.length) say(`  · No picture yet for: ${plain.join(', ')}. It will be drawn as a plain tile. You can draw one in pictures/.`);
  }
  if (changed && !asked && problems.length) {
    say(file);
    for (const { line, message } of problems) problem(file, line, message);
  }
  titles.set(title, file);
  if (shape) shapes.set(shape, file);
}

for (const name of wanted) if (!rooms.some(({ id }) => id === name) && !pictures.has(name)) problem(name, 0, `There is no rooms/${name}.txt and no pictures/${name}.txt.`);
say(bad ? `\n${bad} thing${bad === 1 ? '' : 's'} to fix.` : `\nAll good: ${changed ? rooms.length : played} room${(changed ? rooms.length : played) === 1 ? '' : 's'} can be finished${changed ? `, ${played} new or changed` : ''}.`);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `\`\`\`\n${report.join('\n')}\n\`\`\`\n`);
process.exit(bad ? 1 : 0);

function pictureName(kind) { return kind.replace(/ /g, '-'); }
