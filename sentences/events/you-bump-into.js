export default {
  say: 'you (bump|walk) into {thing}',
  hears: 'bump',
  example: 'When you bump into a statue, it disappears.',
  means: 'You try to walk into it, and it does not let you in.',
  shows: { things: ['s = statue'], extra: ['Statues block the way.'], map: ['@s.>'], moves: 'RR', after: ['..@>'] },

  fits: (moment, { thing }) => moment.it.kind === thing,
};
