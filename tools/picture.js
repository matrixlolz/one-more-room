// Picture: saves a room as a PNG, without a browser.
//
//   node tools/picture.js rooms/wet-feet.txt          after no moves
//   node tools/picture.js rooms/wet-feet.txt DRD      after these moves
import { mkdir, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { loadSentences, loadTexts } from './load.js';
import { Paper } from './png.js';
import { readRoom } from '../src/read.js';
import { playThrough } from '../src/solve.js';
import { World } from '../src/world.js';
import { readPicture } from '../src/pictures.js';
import { drawRoom } from '../src/draw.js';

const [file, moves = ''] = process.argv.slice(2);
if (!file) {
  console.log('Which room? For example: node tools/picture.js rooms/wet-feet.txt');
  process.exit(1);
}
const id = basename(file, '.txt');
const found = (await loadTexts('rooms/')).find((room) => room.id === id);
const { room, mistakes } = found ? readRoom(found.text, await loadSentences(), id) : { mistakes: [{ line: 0, message: `There is no rooms/${id}.txt.` }] };
if (!room) {
  for (const { line, message } of mistakes) console.log(line ? `line ${line}: ${message}` : message);
  process.exit(1);
}
const pictures = Object.fromEntries((await loadTexts('pictures/')).map((one) => [one.id, readPicture(one.text).picture]));
const { state } = playThrough(room, moves.toUpperCase());
const size = 48;
const paper = new Paper(room.wide * size, room.high * size);
drawRoom(paper, room, state, pictures, { size, open: !new World(room, state).exitIsShut() });
await mkdir('dist', { recursive: true });
await writeFile(`dist/${id}.png`, paper.png());
console.log(`Saved dist/${id}.png`);
