// Judge: decides whether a room is ready for the house. The checks on GitHub, the
// checks on your computer and the workshop page all use this one file.

import { readRoom } from './read.js';
import { playThrough, solve } from './solve.js';

export const SHORTEST = 8; // a room that takes fewer moves than this is over too soon

/**
 * Gives back { room, problems, notes, moves, shortest, seen }.
 * problems have to be fixed; notes are friendly advice.
 */
export function judge(text, sentences, { id = 'room', effort = {}, rules = true } = {}) {
  const { room, draft, mistakes } = readRoom(text, sentences, id);
  const problems = mistakes.map(({ line, message }) => ({ line, message }));
  const notes = [];
  const verdict = { room, draft, problems, notes, moves: '', shortest: null, seen: 0 };
  if (!room) return verdict;

  const found = solve(room, effort);
  verdict.shortest = found.moves;
  verdict.seen = found.seen;
  verdict.sure = found.sure;
  verdict.moves = room.solution;

  if (!found.moves && found.sure) {
    problems.push({ line: 0, message: 'This room cannot be finished. I tried every way through it.' });
    return verdict;
  }
  if (room.solution) {
    const { won, used, state } = playThrough(room, room.solution);
    if (!won) problems.push({ line: lineOf(text, 'solution'), message: state.over ? `The solution loses after ${used} moves: ${state.over}` : 'The solution does not reach the exit.' });
    else if (used < room.solution.length) notes.push(`The solution is over after ${used} moves. The rest of the line can go.`);
  } else {
    problems.push({ line: 0, message: found.moves ? 'The room needs a "solution:" line. Finish it once yourself and write down your moves, such as "solution: RRUUL".' : 'The room needs a "solution:" line. It is too big for me to solve, so your moves are the proof that it can be done.' });
  }
  if (found.moves && found.moves.length < SHORTEST) {
    problems.push({ line: 0, message: `This room can be finished in ${found.moves.length} moves (${found.moves}). ${SHORTEST} is the least, so that there is something to think about.` });
  }
  if (found.moves && room.solution && room.solution.length >= found.moves.length * 1.4 && room.solution.length > found.moves.length + 5) {
    notes.push(`There is a much shorter way than yours: ${found.moves}. Is that a shortcut you want to close?`);
  }
  if (!room.hint) notes.push('A "hint:" line is kind to people who get stuck.');
  if (rules && found.moves) notes.push(...idleRules(text, room, sentences, found, effort));
  return verdict;
}

/** Finds rules that make no difference to the shortest way out. */
function idleRules(text, room, sentences, found, effort) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const from = lines.findIndex((line) => /^rules:/i.test(line));
  const idle = [];
  for (const rule of room.rules) {
    const at = lines.findIndex((line, i) => i > from && line.trim().replace(/^[-*]\s+/, '') === rule);
    if (at < 0 || /see|dark/i.test(rule)) continue;
    const without = readRoom(lines.filter((_, i) => i !== at).join('\n'), sentences, room.id).room;
    if (!without) continue;
    const { won } = playThrough(without, found.moves);
    if (!won) continue;
    const again = solve(without, { most: Math.min(effort.most ?? 60000, 60000), milliseconds: 4000 });
    if (again.moves && again.moves.length === found.moves.length) idle.push(`"${rule}" makes no difference to the shortest way out. Can the room do without it, or can the puzzle use it more?`);
  }
  return idle;
}

/** The map without its letters, so that a copied room is found again. */
export function shapeOf(room) {
  const names = new Map();
  const nameOf = (kind) => {
    if (kind === 'wall' || kind === 'exit') return kind;
    if (!names.has(kind)) names.set(kind, names.size);
    return names.get(kind);
  };
  return `${room.wide}|${room.door}|${room.start.map((kinds) => kinds.map(nameOf).join('+')).join(',')}`;
}

function lineOf(text, name) {
  return text.split('\n').findIndex((line) => line.toLowerCase().startsWith(`${name}:`)) + 1;
}
