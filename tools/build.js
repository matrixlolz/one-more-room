// Build: puts the finished website into dist/. GitHub runs this after every merge.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { HOME, loadSentences, sentenceIndex } from './load.js';
import { gather } from './house.js';
import { Paper } from './png.js';
import { readRoom } from '../src/read.js';
import { begin } from '../src/world.js';
import { drawRoom } from '../src/draw.js';

const DIST = new URL('dist/', HOME);
await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
for (const part of ['index.html', 'icon.svg', 'src', 'sentences']) await cp(new URL(part, HOME), new URL(part, DIST), { recursive: true });

const { data, svg, broken } = await gather();
if (broken.length) {
  for (const { file, mistakes } of broken) console.log(`${file}: ${mistakes[0].message}`);
  process.exit(1);
}
await writeFile(new URL('house.json', DIST), JSON.stringify(data));
await writeFile(new URL('house.svg', DIST), svg);
await writeFile(new URL('sentences/index.js', DIST), await sentenceIndex());

// The picture that shows when somebody shares a link: the newest-looking corner of the house.
const sentences = await loadSentences();
const paper = new Paper(1200, 630);
const spots = [[30, 30], [612, 30], [30, 324], [612, 324]];
for (const [i, id] of ['the-front-hall', 'the-piano-movers', 'the-tilting-tea-room', 'wet-feet'].entries()) {
  const found = data.rooms.find((room) => room.id === id) ?? data.rooms[i];
  const { room } = readRoom(found.text, sentences, found.id);
  const size = Math.floor(Math.min(558 / room.wide, 276 / room.high));
  const part = new Paper(room.wide * size, room.high * size);
  drawRoom(part, room, begin(room), data.pictures, { size });
  const left = spots[i][0] + Math.floor((558 - part.width) / 2);
  const top = spots[i][1] + Math.floor((276 - part.height) / 2);
  for (let y = 0; y < part.height; y++) part.dots.copy(paper.dots, ((top + y) * paper.width + left) * 3, y * part.width * 3, (y + 1) * part.width * 3);
}
await writeFile(new URL('preview.png', DIST), paper.png());
console.log(`Built dist/ with ${data.rooms.length} rooms and ${Object.keys(data.pictures).length} pictures.`);
