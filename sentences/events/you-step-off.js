export default {
  say: 'you step off {thing}',
  hears: 'step off',
  example: 'When you step off a cracked tile, it turns into a hole.',
  means: 'You leave a square with one of these on it.',
  shows: { things: ['c = cracked tile', 'h = hole'], map: ['@c.>'], moves: 'RR', after: ['.h@>'] },

  fits: (moment, { thing }) => moment.it.kind === thing,
};
