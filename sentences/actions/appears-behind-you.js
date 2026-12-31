export default {
  say: '{thing} (appear|appears) behind you',
  example: 'After every step, a vine appears behind you.',
  means: 'On the square where you stood before this step.',
  shows: { things: ['v = vine'], map: ['@..>'], moves: 'RR', after: ['vv@>'] },

  act(world, { thing }) {
    if (world.cameFrom !== null && world.cameFrom !== world.you) world.put(world.cameFrom, thing);
  },
};
