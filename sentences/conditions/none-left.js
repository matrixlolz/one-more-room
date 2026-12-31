export default {
  say: 'there are no {thing} left',
  example: 'The exit stays shut until there are no crumbs left.',
  means: 'Every one of them has been picked up, or has disappeared or changed.',
  shows: { things: ['c = crumb'], extra: ['You can carry crumbs.'], map: ['@c>.'], moves: 'RR', after: 'won' },

  holds: (world, { thing }) => world.every(thing).length === 0,
};
