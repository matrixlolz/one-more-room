export default {
  say: 'you push {thing}',
  hears: 'pushed',
  example: 'When you push a chair, every light turns into a shadow.',
  means: 'It has to move. Leaning on a stuck chair does nothing.',
  shows: { things: ['c = chair', 'l = light', 's = shadow'], extra: ['Chairs can be pushed.'], map: ['@c.l>'], moves: 'R', after: ['.@cs>'] },

  fits: (moment, { thing }) => moment.it.kind === thing,
};
