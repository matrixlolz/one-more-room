export default {
  say: 'it disappears',
  example: 'When you step on a cookie, it disappears.',
  means: '"It" is the first thing the rule speaks of.',
  shows: { things: ['c = cookie'], map: ['@c.>'], moves: 'RR', after: ['..@>'] },

  act(world, blanks, { it }) {
    if (it) world.remove(it);
  },
};
