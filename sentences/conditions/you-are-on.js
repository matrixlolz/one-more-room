export default {
  say: 'you are on {thing}',
  example: 'When you are on a rug, every lamp turns into a ghost.',
  means: 'True for as long as you share its square.',
  shows: { things: ['r = rug', 'l = lamp', 'g = ghost'], map: ['@r.l>'], moves: 'R', after: ['.@.g>'] },

  holds: (world, { thing }) => world.has(world.you, thing),
};
