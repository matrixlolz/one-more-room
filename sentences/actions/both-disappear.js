export default {
  say: 'both disappear',
  example: 'When a crate lands on water, both disappear.',
  means: 'For rules that speak of two things.',
  shows: { things: ['c = crate', 'w = water'], extra: ['Crates can be pushed.'], map: ['@cw.>'], moves: 'R', after: ['.@..>'] },

  act(world, blanks, { it, other }) {
    if (it) world.remove(it);
    if (other) world.remove(other);
  },
};
