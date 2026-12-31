export default {
  say: 'you lose',
  example: 'When a crate hits a vase, you lose.',
  means: 'You can still undo your last step.',
  shows: { things: ['c = crate', 'v = vase'], extra: ['Crates can be pushed.', 'Vases block the way.'], map: ['@cv>'], moves: 'R', after: 'lost' },

  act(world, blanks, { it, other }) {
    world.lose(it ? `The ${other ? `${it.kind} met the ${other.kind}` : `${it.kind} was the end of you`}.` : 'That was one step too many.');
  },
};
