// Solve: tries every way through a room, shortest first.

import { begin, keyOf, turn } from './world.js';

/** Plays a list of moves. Gives back the last state and how it ended. */
export function playThrough(room, moves) {
  let state = begin(room);
  let used = 0;
  for (const dir of moves) {
    if (state.over) break;
    state = turn(room, state, dir).state;
    used++;
  }
  return { state, used, won: state.over === 'won' };
}

/**
 * Looks for the shortest way out.
 * Gives back { moves, seen, sure }: moves is null when no way was found, and
 * sure is false when the search stopped early because the room is too big to try.
 */
export function solve(room, { most = 150000, milliseconds = 20000 } = {}) {
  const first = begin(room);
  const seen = new Map([[keyOf(room, first), null]]);
  const until = Date.now() + milliseconds;
  let line = [first];
  let keys = [keyOf(room, first)];
  while (line.length) {
    const nextLine = [];
    const nextKeys = [];
    for (let i = 0; i < line.length; i++) {
      for (const dir of 'UDLR') {
        const { state, same } = turn(room, line[i], dir);
        if (same) continue;
        const key = keyOf(room, state);
        if (seen.has(key)) continue;
        if (state.over && state.over !== 'won') continue;
        seen.set(key, { from: keys[i], dir });
        if (state.over === 'won') return { moves: trail(seen, key), seen: seen.size, sure: true };
        nextLine.push(state);
        nextKeys.push(key);
      }
      if (seen.size > most || ((i & 255) === 0 && Date.now() > until)) return { moves: null, seen: seen.size, sure: false };
    }
    line = nextLine;
    keys = nextKeys;
  }
  return { moves: null, seen: seen.size, sure: true };
}

function trail(seen, key) {
  let moves = '';
  for (let step = seen.get(key); step; step = seen.get(step.from)) moves = step.dir + moves;
  return moves;
}
