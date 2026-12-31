export default {
  say: 'the exit opens',
  example: 'When you step on a doorbell, the exit opens.',
  means: 'For a room with the rule "The exit is shut."',
  shows: { things: ['d = doorbell'], extra: ['The exit is shut.'], map: ['@d>'], moves: 'RR', after: 'won' },

  act(world) {
    world.openExit();
  },
};
