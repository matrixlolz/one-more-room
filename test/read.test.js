// What the reader says when a room file has a mistake.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSentences } from '../tools/load.js';
import { readRoom } from '../src/read.js';
import { judge, shapeOf } from '../src/judge.js';

const sentences = await loadSentences();
const GOOD = `title: Test Room
by: some-one
paint: teal
story: A room for the tests.

map:
########
#@.c..>#
#......#
########

things:
c = chair

rules:
Chairs can be pushed.
`;
const mistakesIn = (text) => readRoom(text, sentences).mistakes;
const only = (text, line, pattern) => {
  const mistakes = mistakesIn(text);
  assert.equal(mistakes.length, 1, JSON.stringify(mistakes));
  assert.equal(mistakes[0].line, line);
  assert.match(mistakes[0].message, pattern);
};

test('a good room has no mistakes', () => {
  const { room, mistakes } = readRoom(GOOD, sentences);
  assert.deepEqual(mistakes, []);
  assert.equal(room.title, 'Test Room');
  assert.equal(room.wide, 8);
  assert.equal(room.rules.length, 1);
});

test('Windows line ends and an indented map are fine', () => {
  assert.deepEqual(mistakesIn(GOOD.replace(/\n/g, '\r\n')), []);
  assert.deepEqual(mistakesIn(GOOD.replace(/^#/gm, '  #')), []);
});

test('a typo in a thing is explained', () => only(GOOD.replace('Chairs can', 'Chiars can'), 16, /"chiars".*Did you mean "chairs"/));
test('a typo in a sentence is explained', () => only(GOOD.replace('pushed', 'pushd'), 16, /"pushd".*Did you mean "pushed"/));
test('an unknown sentence gets examples', () => only(GOOD.replace('Chairs can be pushed.', 'When you step on a chair, the exit walks.'), 16, /Sentences like this that I know/));
test('a When rule needs a comma', () => only(GOOD.replace('Chairs can be pushed.', 'When you step on a chair it disappears.'), 16, /comma/));
test('an unknown character on the map', () => only(GOOD.replace('#......#', '#..z...#'), 9, /"z" is on the map/));
test('two starting places', () => only(GOOD.replace('#......#', '#..@...#'), 7, /"@" is on the map 2 times/));
test('no exit', () => only(GOOD.replace('>', '.'), 7, /needs one ">"/));
test('a symbol that is used twice', () => only(GOOD.replace('c = chair', 'c = chair\nc = crate'), 14, /used twice/));
test('two things that cannot be told apart', () => only(GOOD.replace('c = chair', 'c = chair\nd = chairs'), 14, /two things called/));
test('an unknown paint', () => only(GOOD.replace('teal', 'glitter'), 3, /Pick one of/));
test('a name that is not a GitHub name', () => only(GOOD.replace('some-one', 'some one!'), 2, /GitHub user name/));
test('a link in the story', () => only(GOOD.replace('A room for the tests.', 'Visit www.example.com now.'), 4, /leave links out/));
test('a heading with a typo', () => assert.match(mistakesIn(GOOD.replace('rules:', 'ruels:')).map(({ message }) => message).join(' '), /Did you mean "rules:"/));
test('a file that is far too long', () => assert.match(mistakesIn(GOOD + ' '.repeat(9000))[0].message, /8000 is the most/));
test('a tab', () => only(GOOD.replace('c = chair', 'c =\tchair'), 13, /not a tab/));

test('HTML in a title stays text', () => {
  const { room } = readRoom(GOOD.replace('Test Room', '<img src=x>'), sentences);
  assert.equal(room.title, '<img src=x>');
});

test('a judge wants a solution, and a room that is not over at once', () => {
  const { problems } = judge(GOOD, sentences);
  assert.equal(problems.length, 2);
  assert.match(problems[0].message, /"solution:" line/);
  assert.match(problems[1].message, /finished in 7 moves/);
});

test('a judge finds a room that has no way out', () => {
  const { problems } = judge(GOOD.replace('#@.c..>#', '#@#c..>#').replace('#......#', '###....#'), sentences);
  assert.match(problems[0].message, /cannot be finished/);
});

test('a judge plays the solution', () => {
  const { problems } = judge(`${GOOD}\nsolution: RRR\n`, sentences);
  assert.match(problems[0].message, /does not reach the exit/);
});

test('a copied map is found, whatever its things are called', () => {
  const one = readRoom(GOOD, sentences).room;
  const two = readRoom(GOOD.replace('c = chair', 'k = crate').replace('Chairs', 'Crates').replace('#@.c', '#@.k'), sentences).room;
  assert.equal(shapeOf(one), shapeOf(two));
});
