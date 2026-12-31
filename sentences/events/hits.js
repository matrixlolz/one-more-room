export default {
  say: '{thing} (hits|hit) {other}',
  hears: 'hits',
  example: 'When a barrel hits a wall, it disappears.',
  means: 'Something moves, or is pushed, against a thing that does not let it in.',
  shows: { things: ['b = barrel'], extra: ['Barrels slide until something stops them.'], map: ['@b..#>'], moves: 'R', after: ['.@..#>'] },

  fits: (moment, { thing, other }) => moment.it.kind === thing && moment.other.kind === other,
};
