// Player: lets a person play a room on a canvas, with undo and moving pictures.
import { begin, turn, World } from './world.js';
import { drawPicture, drawRoom } from './draw.js';
import { play } from './sound.js';

const KEYS = {
  ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R',
  w: 'U', s: 'D', a: 'L', d: 'R', W: 'U', S: 'D', A: 'L', D: 'R',
};
const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export class Player {
  /** onChange(player, moments) runs after every turn, undo and restart. */
  constructor(canvas, pictures, onChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pictures = pictures;
    this.onChange = onChange;
    this.stamps = new Map();
    this.room = null;
    this.frame = 0;
    this.listenToFingers();
  }

  load(room, keepSize = false) {
    this.room = room;
    this.past = [];
    this.moves = '';
    this.state = begin(room);
    this.motion = null;
    if (!keepSize || !this.size) this.fit();
    this.draw();
    this.onChange(this, []);
  }

  get open() { return !new World(this.room, this.state).exitIsShut(); }

  /** Makes the room as large as its place on the page allows. */
  fit() {
    if (!this.room) return;
    const place = this.canvas.parentElement;
    const wide = place.clientWidth || 640;
    const high = Math.max(260, Math.min(globalThis.innerHeight * 0.68, 680));
    const size = Math.max(16, Math.min(64, Math.floor(Math.min(wide / this.room.wide, high / this.room.high))));
    const sharp = Math.min(3, globalThis.devicePixelRatio || 1);
    this.size = Math.round(size * sharp);
    this.canvas.width = this.room.wide * this.size;
    this.canvas.height = this.room.high * this.size;
    this.canvas.style.width = `${this.room.wide * size}px`;
    this.canvas.style.height = `${this.room.high * size}px`;
    this.stamps.clear();
  }

  move(dir) {
    if (!this.room || this.state.over) return;
    const before = this.state;
    const { state, moments, same } = turn(this.room, before, dir);
    this.state = state;
    if (!same) {
      this.past.push(before);
      this.moves += dir;
    }
    this.start(before, state, moments);
    const names = moments.map(({ type }) => type);
    if (state.over) names.push(state.over === 'won' ? 'won' : 'lost');
    play(names);
    this.onChange(this, moments);
  }

  undo() {
    if (!this.past?.length) return;
    this.state = this.past.pop();
    this.moves = this.moves.slice(0, -1);
    this.motion = null;
    this.draw();
    this.onChange(this, []);
  }

  restart() {
    if (!this.past?.length) return;
    [this.state] = this.past;
    this.past = [];
    this.moves = '';
    this.motion = null;
    this.draw();
    this.onChange(this, []);
  }

  /** Arrow keys and WASD move, Z takes a step back, R starts again. */
  key(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    if (KEYS[event.key]) this.move(KEYS[event.key]);
    else if (event.key === 'z' || event.key === 'Z' || event.key === 'Backspace') this.undo();
    else if (event.key === 'r' || event.key === 'R') this.restart();
    else return false;
    event.preventDefault();
    return true;
  }

  listenToFingers() {
    let from = null;
    this.canvas.addEventListener('pointerdown', (event) => {
      from = { x: event.clientX, y: event.clientY };
      this.canvas.setPointerCapture?.(event.pointerId);
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!from) return;
      const dx = event.clientX - from.x;
      const dy = event.clientY - from.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
      from = { x: event.clientX, y: event.clientY };
      this.move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    });
    for (const end of ['pointerup', 'pointercancel']) this.canvas.addEventListener(end, () => { from = null; });
  }

  // ---- moving pictures ---------------------------------------------------

  places(state) {
    const places = new Map();
    const spot = (square) => ({ x: square % this.room.wide, y: Math.floor(square / this.room.wide) });
    state.cells.forEach((things, square) => { for (const thing of things) if (thing.kind !== 'wall') places.set(thing.id, { ...spot(square), kind: thing.kind }); });
    places.set('you', spot(state.you));
    return places;
  }

  start(before, after, moments) {
    const from = this.places(before);
    const to = this.places(after);
    const jumped = moments.some(({ type }) => type === 'jump');
    let far = 0;
    for (const [id, place] of to) {
      const was = from.get(id);
      if (!was || (id === 'you' && jumped)) { from.set(id, place); continue; }
      far = Math.max(far, Math.abs(was.x - place.x) + Math.abs(was.y - place.y));
    }
    const leaving = [];
    for (const [id, place] of from) if (!to.has(id)) leaving.push(place);
    this.motion = { from, to, leaving, began: performance.now(), length: calm() ? 1 : Math.min(300, 85 + far * 28) };
    cancelAnimationFrame(this.frame);
    const tick = (now) => {
      const done = this.motion ? (now - this.motion.began) / this.motion.length : 1;
      if (done >= 1) this.motion = null;
      this.draw(Math.max(0, Math.min(1, done)));
      if (this.motion) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  draw(done = 1) {
    if (!this.room) return;
    const { motion } = this;
    const ease = 1 - (1 - done) * (1 - done);
    const at = motion && ((id) => {
      const a = motion.from.get(id);
      const b = motion.to.get(id);
      if (!a || !b) return null;
      const moving = a.x !== b.x || a.y !== b.y;
      return { x: a.x + (b.x - a.x) * ease, y: a.y + (b.y - a.y) * ease, lift: moving && id === 'you' ? Math.sin(done * Math.PI) * 0.1 : 0 };
    });
    const extras = motion ? motion.leaving.map((place) => ({ ...place, dir: 'R', fade: 1 - done })) : [];
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    drawRoom(this.ctx, this.room, this.state, this.pictures, { size: this.size, at, extras, open: this.open, stamp: (...args) => this.stamp(...args) });
  }

  /** Keeps every picture ready at the size of this room, which is much faster. */
  stamp(ctx, picture, x, y, size, { flip = false, fade = 1 } = {}) {
    const whole = Math.round(size);
    const key = `${picture.rows.join('')}${picture.main ?? ''}${whole}${flip}`;
    let ready = this.stamps.get(key);
    if (!ready) {
      ready = document.createElement('canvas');
      ready.width = ready.height = whole;
      drawPicture(ready.getContext('2d'), picture, 0, 0, whole, { flip });
      this.stamps.set(key, ready);
    }
    ctx.globalAlpha = fade;
    ctx.drawImage(ready, Math.round(x), Math.round(y));
    ctx.globalAlpha = 1;
  }

  leave() { cancelAnimationFrame(this.frame); }
}
