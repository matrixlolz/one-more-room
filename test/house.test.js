// The house as a whole: every room, every picture, and what the pages get.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSentences, loadTexts, sentenceIndex } from '../tools/load.js';
import { gather } from '../tools/house.js';
import { Paper } from '../tools/png.js';
import { readPicture } from '../src/pictures.js';
import { drawHouse } from '../src/house.js';
import { drawRoom, plainPicture } from '../src/draw.js';
import { readRoom } from '../src/read.js';
import { begin } from '../src/world.js';

const sentences = await loadSentences();

test('every room can be read and drawn', async () => {
  const { data, broken } = await gather();
  assert.deepEqual(broken.map(({ file }) => file), []);
  for (const { id, text } of data.rooms) {
    const { room } = readRoom(text, sentences, id);
    const paper = new Paper(room.wide * 8, room.high * 8);
    drawRoom(paper, room, begin(room), data.pictures, { size: 8 });
    assert.ok(paper.png().length > 100, id);
  }
});

test('every picture is 12 by 12 and uses the paint box', async () => {
  for (const { file, text } of await loadTexts('pictures/')) assert.deepEqual(readPicture(text).mistakes, [], file);
});

test('a bad picture is explained', () => {
  const { mistakes } = readPicture(`by: some-one\n${'kkkkkkkkkkkk\n'.repeat(11)}kkkkkkkkkkZ\n`);
  assert.deepEqual(mistakes.map(({ line }) => line), [13, 13]);
});

test('a thing without a picture gets a tile of its own', () => {
  assert.equal(plainPicture('moustache').rows.length, 12);
  assert.notDeepEqual(plainPicture('moustache'), plainPicture('umbrella'));
});

test('the house escapes what people write', () => {
  const { room } = readRoom('title: <b>"Hi" & \'bye\'</b>\nby: t\nstory: t\nmap:\n@.>\nrules:\nThe exit is shut.\n', sentences, 'hi');
  const svg = drawHouse([room], { lit: new Set(), linkTo: () => '#/room/hi', buildLink: '#/workshop' });
  assert.ok(!svg.includes('<b>'));
  assert.match(svg, /&#60;b&#62;/);
});

test('the house holds two hundred rooms', async () => {
  const { room } = readRoom('title: One\nby: t\nstory: t\nmap:\n@.>\nrules:\nThe exit is shut.\n', sentences, 'one');
  assert.match(drawHouse(Array(200).fill(room)), /200 lit windows/);
});

test('the browser gets a list of every sentence', async () => {
  const code = await sentenceIndex();
  for (const part of Object.values(sentences)) for (const { file } of part) assert.ok(code.includes(file.replace('sentences/', './')), file);
});
