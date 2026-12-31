export default {
  say: 'the exit is only open while {condition}',
  example: 'The exit is only open while a crate is on a plate.',
  means: 'It opens and shuts as this becomes true or stops being true.',
  shows: { things: ['c = crate', 'p = plate'], extra: ['Crates can be pushed.'], map: ['@cp.', '...>'], moves: 'RRDR', after: ['..pc', '..@>'] },

  set(room, { condition }, reader) {
    room.exitOnlyWhile.push(reader.condition(condition));
  },
};
