// The corners of a turn that a single sentence does not show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSentences } from '../tools/load.js';
import { readRoom } from '../src/read.js';
import { begin, turn } from '../src/world.js';
import { playThrough, solve } from '../src/solve.js';
import { picture } from '../src/example.js';

const sentences = await loadSentences();
function room(map, things, rules) {
  const { room: made, mistakes } = readRoom(`title: T\nby: t\nstory: t\nmap:\n${map.join('\n')}\nthings:\n${things.join('\n')}\nrules:\n${rules.join('\n')}\n`, sentences);
  assert.deepEqual(mistakes, []);
  return made;
}
const after = (made, moves) => picture(made, playThrough(made, moves).state);

test('walking into a wall costs nothing', () => {
  const made = room(['@#.>'], [], ['The exit is shut.']);
  const { same, state } = turn(made, begin(made), 'R');
  assert.equal(same, true);
  assert.equal(state.steps, 0);
});

test('walking into a wall still lets others move', () => {
  const made = room(['@#..', 'g..>'], ['g = guard'], ['Guards walk right and back.']);
  assert.deepEqual(after(made, 'R'), ['@#..', '.g.>']);
});

test('a state is never changed after it is made', () => {
  const made = room(['@c..>'], ['c = chair'], ['Chairs can be pushed.']);
  const first = begin(made);
  const copy = JSON.stringify(first);
  turn(made, first, 'R');
  assert.equal(JSON.stringify(first), copy);
});

test('only one thing can be pushed at a time', () => {
  const made = room(['@cc.>'], ['c = chair'], ['Chairs can be pushed.']);
  assert.deepEqual(after(made, 'R'), ['@cc.>']);
});

test('nothing can be pushed onto the exit', () => {
  const made = room(['@c>', '...'], ['c = chair'], ['Chairs can be pushed.']);
  assert.deepEqual(after(made, 'R'), ['@c>', '...']);
});

test('a shadow right in front of you steps out of your way', () => {
  const made = room(['@s..>'], ['s = shadow'], ['The shadow copies your steps.']);
  assert.deepEqual(after(made, 'R'), ['.@s.>']);
});

test('a twin and you cannot pass through each other', () => {
  const made = room(['@.t', '..>'], ['t = twin'], ['The twin mirrors your steps.']);
  assert.deepEqual(after(made, 'RR'), ['.@t', '..>']);
});

test('a goose that catches you ends the game', () => {
  const made = room(['g.@#', '...>'], ['g = goose'], ['Geese chase you.', 'Geese are deadly.']);
  assert.match(playThrough(made, 'RR').state.over, /goose got you/);
});

test('two actions happen in the order they are written', () => {
  const made = room(['@b.g>'], ['b = button', 'g = gate', 'f = flower'], ['When you step on a button, it turns into a flower and every gate disappears.']);
  assert.deepEqual(after(made, 'R'), ['.@..>']);
  assert.deepEqual(after(made, 'RR'), ['.f@.>']);
});

test('a rule about a condition acts once, when it becomes true', () => {
  const made = room(['@r..>', '.....'], ['r = rug', 'c = cat'], ['When you are on a rug, a cat appears behind you.']);
  assert.deepEqual(after(made, 'RR'), ['cr@.>', '.....']);
});

test('a timer counts steps, not bumps', () => {
  const made = room(['@..s>', '#####'], ['s = spike', 'f = flower'], ['Every 2 steps, spikes and flowers trade places.']);
  assert.deepEqual(after(made, 'RDDD'), ['.@.s>', '#####']);
  assert.deepEqual(after(made, 'RDDR'), ['..@f>', '#####']);
});

test('a jump does not start another jump', () => {
  const made = room(['@m.', '.m>'], ['m = mirror'], ['When you step on a mirror, you jump to the other mirror.']);
  assert.equal(playThrough(made, 'R').state.you, 4);
});

test('rules that set each other off for ever are stopped', () => {
  const made = room(['@lc.p', '....>'], ['l = lever', 'c = crate', 'p = plate'], ['Crates can be pushed.', 'When you step on a lever, every crate slides right.', 'When a crate lands on a plate, every crate slides left.', 'When a crate hits a wall, every crate slides right.']);
  const { state } = playThrough(made, 'RRRR');
  assert.ok(state);
  const round = room(['@l.c.p', '.p...>'], ['l = lever', 'c = crate', 'p = plate'], ['When you step on a lever, every crate slides right.', 'When a crate lands on a plate, every crate slides left and every crate slides right.']);
  assert.equal(playThrough(round, 'R').state.over, 'The rules went round in circles.');
});

test('the solver finds the shortest way', () => {
  const made = room(['@...', '.##.', '...>'], [], ['The exit stays shut until you are on the exit.'].slice(1).concat('You cannot walk up.'));
  const { moves, sure } = solve(made);
  assert.equal(moves.length, 5);
  assert.equal(sure, true);
});

test('the solver is sure when there is no way', () => {
  const made = room(['@#>'], [], ['You cannot walk up.']);
  const { moves, sure } = solve(made);
  assert.equal(moves, null);
  assert.equal(sure, true);
});
