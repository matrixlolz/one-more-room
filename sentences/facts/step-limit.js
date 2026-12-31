export default {
  say: 'you only have {number} steps',
  example: 'You only have 30 steps.',
  means: 'You lose when they run out before you reach the exit.',
  shows: { map: ['@..>'], rule: 'You only have 2 steps.', moves: 'RR', after: 'lost' },

  set(room, { number }) {
    room.stepLimit = number;
  },
};
