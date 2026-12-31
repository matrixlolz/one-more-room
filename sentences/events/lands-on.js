export default {
  say: '{thing} (lands|land|falls|fall) (on|in|into) {other}',
  hears: 'lands on',
  example: 'When a crate lands on water, both disappear.',
  means: 'A pushed, sliding or walking thing comes to a square with the other thing on it.',
  shows: { things: ['c = crate', 'w = water'], extra: ['Crates can be pushed.', 'You cannot walk on water.'], map: ['@cw.>'], moves: 'RR', after: ['..@.>'] },

  fits: (moment, { thing, other }) => moment.it.kind === thing && moment.other.kind === other,
};
