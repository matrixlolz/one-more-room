export default {
  say: 'the exit stays shut until {condition}',
  example: 'The exit stays shut until every plate has a crate on it.',
  means: 'The exit opens the first time this is true, and then it stays open.',
  shows: { things: ['c = crate', 'p = plate'], extra: ['Crates can be pushed.'], map: ['@cp.', '...>'], moves: 'RDRR', after: 'won' },

  set(room, { condition }, reader) {
    room.exitShut = true;
    room.exitOpensWhen.push(reader.condition(condition));
  },
};
