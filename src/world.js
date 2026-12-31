// World: one room while it is being played, and what a single turn does to it.
//
// A state is never changed after it is made. Every turn makes a new one, which is
// what lets the game undo, and lets the solver try every way through a room.
//
//   state.cells   one list of things per square, lowest first
//   state.you     the square you stand on
//   state.bag     what you carry, such as { key: 2 }
//   state.steps   how many steps you have taken
//   state.shut    true while the exit is shut for good reason
//   state.truth   which "When <condition>" rules were true after the last turn
//   state.over    null, 'won', or a sentence that says why you lost

import { ARROWS, OPPOSITE } from './words.js';

const TOO_LONG = 200; // no slide is longer than this
const MOST_DEEDS = 200; // rules that set each other off for ever are stopped here

export class World {
  constructor(room, state, dir = null) {
    this.room = room;
    this.state = {
      ...state,
      cells: state.cells.slice(),
      bag: { ...state.bag },
      truth: { ...state.truth },
    };
    this.dir = dir;
    this.cameFrom = null; // where you stood before this turn, once you have moved
    this.moments = []; // what happened, for sounds and small effects
    this.nextId = state.nextId;
    this.deeds = 0; // how often a rule has acted in this turn
  }

  // ---- looking ---------------------------------------------------------

  get you() { return this.state.you; }

  /** The things on a square, lowest first. */
  at(square) { return this.state.cells[square]; }

  /** Is there a thing of this kind on this square? */
  has(square, kind) { return this.at(square).some((thing) => thing.kind === kind); }

  /** The square next to this one, or -1 where the room ends. */
  next(square, dir) {
    const { wide, high } = this.room;
    const [dx, dy] = ARROWS[dir];
    const x = (square % wide) + dx;
    const y = Math.floor(square / wide) + dy;
    if (x < 0 || y < 0 || x >= wide || y >= high) return -1;
    const there = y * wide + x;
    return this.room.void.has(there) ? -1 : there;
  }

  /** Every thing of a kind, in reading order: [{ square, thing }]. */
  every(kind) {
    const found = [];
    this.state.cells.forEach((things, square) => {
      for (const thing of things) if (thing.kind === kind) found.push({ square, thing });
    });
    return found;
  }

  /** Where a thing is now, or -1 when it is gone. */
  where(thing) {
    return this.state.cells.findIndex((things) => things.some((one) => one.id === thing.id));
  }

  /** Does the rule book give this kind this trait? */
  is(kind, trait) { return this.room.traits.get(kind)?.has(trait) ?? false; }

  /** Is the exit shut right now? */
  exitIsShut() {
    if (this.state.shut) return true;
    return this.room.exitOnlyWhile.some((holds) => !holds(this));
  }

  /** What stops a mover from entering a square: a list, empty when nothing does. */
  blockers(square, mover = 'you') {
    if (square < 0) return [{ kind: 'wall' }];
    const stops = this.at(square).filter((thing) => {
      if (thing.kind === 'exit') return mover !== 'you' || this.exitIsShut();
      if (mover === 'you' && this.is(thing.kind, 'stops you')) return true;
      if (mover === 'you' && this.is(thing.kind, 'deadly')) return false;
      return this.is(thing.kind, 'solid') || this.is(thing.kind, 'pushable') || this.is(thing.kind, 'walks');
    });
    if (mover !== 'you' && square === this.you && !this.is(mover.kind, 'deadly')) stops.push({ kind: 'you' });
    return stops;
  }

  // ---- changing --------------------------------------------------------

  tell(type, detail = {}) { this.moments.push({ type, ...detail }); }

  /** Puts a new thing on a square, unless one just like it is there already. */
  put(square, kind) {
    if (this.has(square, kind)) return;
    const thing = { id: this.nextId++, kind, dir: 'R' };
    this.state.cells[square] = [...this.at(square), thing];
  }

  remove(thing) {
    const square = this.where(thing);
    if (square < 0) return;
    this.state.cells[square] = this.at(square).filter((one) => one.id !== thing.id);
    this.tell('gone', { kind: thing.kind, square });
  }

  /** Turns a thing into another kind of thing, on the same square. */
  change(thing, kind) {
    const square = this.where(thing);
    if (square < 0 || thing.kind === kind) return;
    this.state.cells[square] = this.at(square).map((one) => (one.id === thing.id ? { ...one, kind } : one));
    this.tell('changed', { kind, square });
  }

  /** Gives a walking thing a new direction to look in. */
  turn(thing, dir) {
    const square = this.where(thing);
    if (square < 0) return;
    this.state.cells[square] = this.at(square).map((one) => (one.id === thing.id ? { ...one, dir } : one));
  }

  /** Puts a thing on another square, on top of what is there. No questions asked. */
  carry(thing, to) {
    const from = this.where(thing);
    const now = this.at(from).find((one) => one.id === thing.id);
    this.state.cells[from] = this.at(from).filter((one) => one.id !== thing.id);
    this.state.cells[to] = [...this.at(to), now];
  }

  lose(why) { this.state.over ??= why; }

  // ---- rules that listen -----------------------------------------------

  /**
   * Tells the "When ..." rules that something happened.
   * it: the thing it happened to. other: the second thing, if there is one.
   */
  happen(type, { it = null, other = null } = {}) {
    for (const rule of this.room.whens) {
      if (this.state.over) return;
      if (rule.hears !== type) continue;
      const moment = { type, it, other };
      if (rule.fits(moment)) this.obey(rule, moment);
    }
  }

  /** Does what a rule says. The page lets that rule light up. */
  obey(rule, moment) {
    if (++this.deeds > MOST_DEEDS) { this.lose('The rules went round in circles.'); return; }
    this.tell('rule', { rule: rule.rule });
    rule.act(this, moment);
  }

  // ---- moving ----------------------------------------------------------

  /** Pushes a thing one square, or further when it slides. True if it moved. */
  push(thing, dir) {
    const kind = thing.kind;
    let moved = false;
    for (let i = 0; i < TOO_LONG; i++) {
      const from = this.where(thing);
      if (from < 0 || this.at(from).find((one) => one.id === thing.id).kind !== kind) return true;
      const to = this.next(from, dir);
      const stops = this.blockers(to, thing);
      if (stops.length) {
        for (const other of stops) this.happen('hits', { it: thing, other });
        return moved;
      }
      const under = this.at(to);
      this.carry(thing, to);
      if (!moved) this.happen('pushed', { it: thing });
      moved = true;
      for (const other of under) this.happen('lands on', { it: thing, other });
      if (!this.is(kind, 'slides')) return true;
    }
    return moved;
  }

  /** Slides a thing by itself until something stops it. */
  slide(thing, dir) {
    for (let i = 0; i < TOO_LONG; i++) {
      const from = this.where(thing);
      if (from < 0) return;
      const to = this.next(from, dir);
      if (this.blockers(to, thing).length) return;
      const under = this.at(to);
      this.carry(thing, to);
      for (const other of under) this.happen('lands on', { it: thing, other });
    }
  }

  /** Walks a thing one square; it pushes what can be pushed. True if it moved. */
  walk(thing, dir) {
    const from = this.where(thing);
    if (from < 0) return false;
    const to = this.next(from, dir);
    let stops = this.blockers(to, thing);
    if (stops.length === 1 && this.is(stops[0].kind, 'pushable')) {
      this.push(stops[0], dir);
      stops = this.blockers(to, thing);
    }
    if (stops.length || this.where(thing) !== from) {
      for (const other of stops) this.happen('hits', { it: thing, other });
      return false;
    }
    const under = this.at(to);
    this.carry(thing, to);
    this.turn(thing, dir);
    for (const other of under) this.happen('lands on', { it: thing, other });
    this.touch();
    return true;
  }

  /** You lose when you share a square with something deadly. */
  touch() {
    const danger = this.at(this.you).find((thing) => this.is(thing.kind, 'deadly'));
    if (danger) this.lose(`The ${danger.kind} got you.`);
  }

  /** You try to take one step. */
  step(dir) {
    const { room, state } = this;
    state.face = dir;
    if (room.banned.has(dir)) return;
    const from = this.you;
    for (let i = 0; i < TOO_LONG; i++) {
      const here = this.you;
      const to = this.next(here, dir);
      let stops = this.blockers(to, 'you');

      if (stops.length && i === 0) {
        const pushing = stops.length === 1 && this.is(stops[0].kind, 'pushable') && !this.is(stops[0].kind, 'stops you');
        if (pushing) this.push(stops[0], dir);
        else for (const other of stops) this.happen('bump', { it: other });
        if (state.over) return;
        if (pushing) stops = this.blockers(to, 'you');
        else stops = this.unlocked(to, stops);
        if (this.you !== here) return; // a rule carried you off
      }
      if (stops.length) return;

      state.you = to;
      this.cameFrom = from;
      if (i === 0) {
        state.steps++;
        this.tell('step', { square: to });
      }
      for (const thing of this.at(here)) this.happen('step off', { it: thing });
      if (state.over || this.you !== to) return;
      this.arrive();
      if (state.over || this.you !== to) return;
      if (!this.at(to).some((thing) => this.is(thing.kind, 'slippery'))) return;
    }
  }

  /** After a bump: a door that a carried key has just opened no longer stops you. */
  unlocked(square, stops) {
    const locked = stops.filter((thing) => this.where(thing) === square);
    for (const thing of locked) {
      const key = this.room.keys.find((one) => one.opens === thing.kind && this.state.bag[one.key] > 0);
      if (!key) continue;
      this.state.bag[key.key]--;
      this.remove(thing);
      this.tell('opened', { square });
    }
    return this.blockers(square, 'you');
  }

  /** You have just come to a square: pick up, trigger, and see if it is the exit. */
  arrive() {
    const square = this.you;
    this.touch();
    if (this.state.over) return;
    for (const thing of this.at(square)) {
      if (this.is(thing.kind, 'carried')) {
        this.state.cells[square] = this.at(square).filter((one) => one.id !== thing.id);
        this.state.bag[thing.kind] = (this.state.bag[thing.kind] ?? 0) + 1;
        this.tell('picked up', { kind: thing.kind, square });
        this.happen('pick up', { it: thing });
      } else {
        this.happen('step on', { it: thing });
      }
      if (this.state.over || this.you !== square) return;
    }
    if (this.has(square, 'exit') && !this.exitIsShut()) this.state.over = 'won';
  }

  /** Moves you to a square at once, without a step. */
  jump(square) {
    if (square === this.you || this.blockers(square, 'you').length) return;
    this.state.you = square;
    this.tell('jump', { square });
    this.touch();
  }

  /** "When <condition>, ..." rules act at the moment their condition becomes true. */
  settle() {
    for (const [i, rule] of this.room.edges.entries()) {
      if (this.state.over) return;
      const now = rule.holds(this);
      const before = this.state.truth[i] ?? false;
      this.state.truth[i] = now;
      if (now && !before) this.obey(rule, { type: 'becomes true', it: null, other: null });
    }
    if (this.state.shut && this.room.exitOpensWhen.length && this.room.exitOpensWhen.every((holds) => holds(this))) {
      this.openExit();
    }
  }

  openExit() {
    if (!this.state.shut) return;
    this.state.shut = false;
    this.tell('exit opens');
  }

  // ---- one whole turn ----------------------------------------------------

  turnOver() {
    const { room, dir, state } = this;
    const wasShut = this.exitIsShut();

    // Things that copy your steps go first when they stand in front of you.
    const done = new Set();
    const goFirst = (square) => {
      const ahead = square < 0 ? null : this.at(square).find((thing) => this.is(thing.kind, 'copies you') && !done.has(thing.id));
      if (!ahead) return;
      done.add(ahead.id);
      goFirst(this.next(square, dir));
      this.walk(ahead, dir);
    };
    if (!room.banned.has(dir)) goFirst(this.next(this.you, dir));
    if (!state.over) this.step(dir);

    // Then everything else that moves, in reading order.
    if (!room.banned.has(dir)) {
      for (const { kind, move } of room.movers) {
        const crowd = this.every(kind).filter(({ thing }) => !done.has(thing.id));
        if (dir === 'R' || dir === 'D') crowd.reverse();
        for (const { thing } of crowd) {
          if (state.over) break;
          done.add(thing.id);
          if (this.where(thing) >= 0) move(this, this.at(this.where(thing)).find((one) => one.id === thing.id), dir);
        }
      }
    }

    if (this.cameFrom !== null) {
      for (const timer of room.timers) {
        if (!state.over && state.steps % timer.every === 0) this.obey(timer, { type: 'time', it: null, other: null });
      }
    }
    if (!state.over) this.settle();
    if (!state.over) this.touch();
    if (!state.over && this.has(this.you, 'exit') && !this.exitIsShut()) state.over = 'won';
    if (!state.over && room.stepLimit && state.steps >= room.stepLimit) this.lose(`That was your last step.`);
    if (wasShut && !this.exitIsShut() && !this.moments.some((one) => one.type === 'exit opens')) this.tell('exit opens');
    state.nextId = this.nextId;
  }
}

/** The state in which a room begins. */
export function begin(room) {
  let nextId = 1;
  const cells = room.start.map((kinds) => kinds.map((kind) => ({ id: nextId++, kind, dir: room.facing.get(kind) ?? 'R' })));
  const state = {
    cells, you: room.door, face: 'R', bag: {}, steps: 0,
    shut: room.exitShut, truth: {}, over: null, nextId,
  };
  const world = new World(room, state);
  for (const [i, rule] of room.edges.entries()) world.state.truth[i] = rule.holds(world);
  return world.state;
}

/**
 * Plays one turn. Gives back the new state and what happened, or the same state
 * when nothing at all has changed, so that walking into a wall costs nothing.
 */
export function turn(room, state, dir) {
  if (state.over) return { state, moments: [] };
  const world = new World(room, state, dir);
  world.turnOver();
  if (keyOf(room, world.state) === keyOf(room, state)) {
    return { state: { ...state, face: dir }, moments: [{ type: 'bump' }], same: true };
  }
  return { state: world.state, moments: world.moments, same: false };
}

const cellKeys = new WeakMap();
function cellKey(things) {
  let key = cellKeys.get(things);
  if (key === undefined) {
    key = things.map((thing) => thing.kind + (thing.dir === 'R' ? '' : thing.dir)).join('+');
    cellKeys.set(things, key);
  }
  return key;
}

/** A short text that is the same for two states only when they play the same. */
export function keyOf(room, state) {
  let key = `${state.you}|${state.shut ? 1 : 0}|${state.over ?? ''}|`;
  for (const kind of Object.keys(state.bag).sort()) if (state.bag[kind]) key += `${kind}${state.bag[kind]},`;
  if (room.stepLimit) key += `|${state.steps}`;
  else if (room.rhythm > 1) key += `|${state.steps % room.rhythm}`;
  for (const i in state.truth) key += state.truth[i] ? 't' : 'f';
  for (const things of state.cells) key += things.length ? '|' + cellKey(things) : '|';
  return key;
}

export { ARROWS, OPPOSITE };
