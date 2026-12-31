// Every sentence brings its own example. This plays all of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSentences, PARTS } from '../tools/load.js';
import { readRoom } from '../src/read.js';
import { playThrough } from '../src/solve.js';
import { picture, exampleRoom } from '../src/example.js';

const sentences = await loadSentences();

for (const part of PARTS) {
  for (const sentence of sentences[part]) {
    test(`${part}: ${sentence.example}`, () => {
      for (const needed of ['say', 'example', 'means', 'shows']) assert.ok(sentence[needed], `${sentence.file} needs "${needed}"`);
      const text = exampleRoom(sentence);
      const { room, mistakes } = readRoom(text, sentences);
      assert.deepEqual(mistakes, [], text);
      const { state } = playThrough(room, sentence.shows.moves);
      const { after } = sentence.shows;
      if (after === 'won') assert.equal(state.over, 'won');
      else if (after === 'lost') assert.ok(state.over && state.over !== 'won', 'this should lose');
      else assert.deepEqual(picture(room, state), after, `after ${sentence.shows.moves}`);
    });
  }
}

test('no two sentences are the same', () => {
  const all = PARTS.flatMap((part) => sentences[part].map(({ say }) => `${part} ${say}`));
  assert.equal(new Set(all).size, all.length);
});
