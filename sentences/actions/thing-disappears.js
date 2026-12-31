export default {
  say: '{thing} (disappear|disappears)',
  example: 'When you step on a button, every gate disappears.',
  means: 'The one the rule speaks of. If the rule speaks of none, then all of them.',
  shows: { things: ['b = button', 'g = gate'], map: ['@bgg>'], moves: 'R', after: ['.@..>'] },

  act(world, { thing }, { it, other }) {
    const meant = [it, other].find((one) => one?.kind === thing);
    if (meant) world.remove(meant);
    else for (const found of world.every(thing)) world.remove(found.thing);
  },
};
