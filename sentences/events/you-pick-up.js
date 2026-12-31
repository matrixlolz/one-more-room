export default {
  say: 'you pick up {thing}',
  hears: 'pick up',
  example: 'When you pick up a bell, every guard disappears.',
  means: 'You need a rule that says you can carry it.',
  shows: { things: ['b = bell', 'g = guard'], extra: ['You can carry bells.', 'Guards block the way.'], map: ['@bg>'], moves: 'RR', after: ['..@>'] },

  fits: (moment, { thing }) => moment.it.kind === thing,
};
