export default {
  say: 'you carry {thing}',
  example: 'The exit is only open while you carry a candle.',
  means: 'One is enough.',
  shows: { things: ['c = candle'], extra: ['You can carry candles.'], map: ['@c>'], moves: 'RR', after: 'won' },

  holds: (world, { thing }) => (world.state.bag[thing] ?? 0) > 0,
};
