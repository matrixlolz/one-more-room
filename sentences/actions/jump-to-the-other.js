export default {
  say: '(?<who>you|it) (jump|jumps) to the other {thing}',
  example: 'When you step on a mirror, you jump to the other mirror.',
  means: 'With more than two, you go to the next one, the way you read a page.',
  shows: { things: ['m = mirror'], map: ['@m#', '..#', 'm.>'], moves: 'R', after: ['.m#', '..#', '@.>'] },

  act(world, { thing, who }, { it }) {
    if (who === 'it' && !it) return;
    const from = who === 'you' ? world.you : world.where(it);
    const all = world.every(thing);
    const here = all.findIndex(({ square }) => square === from);
    if (here < 0 || all.length < 2) return;
    const to = all[(here + 1) % all.length].square;
    if (who === 'you') world.jump(to);
    else if (!world.blockers(to, it).length) world.carry(it, to);
  },
};
