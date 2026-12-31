export default {
  say: '{thing} (turn|turns) into {other}',
  example: 'When you step on a switch, every flame turns into a flower.',
  means: 'The one the rule speaks of. If the rule speaks of none, then all of them.',
  shows: { things: ['s = switch', 'f = flame', 'o = flower'], map: ['@sff>'], moves: 'R', after: ['.@oo>'] },

  act(world, { thing, other }, moment) {
    const meant = [moment.it, moment.other].find((one) => one?.kind === thing);
    if (meant) world.change(meant, other);
    else for (const found of world.every(thing)) world.change(found.thing, other);
  },
};
