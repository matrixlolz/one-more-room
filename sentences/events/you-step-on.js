export default {
  say: 'you step (on|onto) {thing}',
  hears: 'step on',
  example: 'When you step on a button, every gate disappears.',
  means: 'You come to a square with one of these on it.',
  shows: { things: ['b = button', 'g = gate'], extra: ['Gates block the way.'], map: ['@bg.>'], moves: 'RR', after: ['.b@.>'] },

  fits: (moment, { thing }) => moment.it.kind === thing,
};
