export default {
  say: 'it turns into {thing}',
  example: 'When you step off a cracked tile, it turns into a hole.',
  means: 'The thing the rule speaks of becomes another thing.',
  shows: { things: ['c = cracked tile', 'h = hole'], map: ['@c.>'], moves: 'RR', after: ['.h@>'] },

  act(world, { thing }, { it }) {
    if (it) world.change(it, thing);
  },
};
