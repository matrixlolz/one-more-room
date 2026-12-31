# How it works

Plain JavaScript modules, no packages, no build step while you work. The same files run in the browser and in Node.

```text
rooms/*.txt      one room each
pictures/*.txt   one picture each, 12 by 12
sentences/       one sentence each, in facts, events, conditions and actions
src/             the game
tools/           the local server, the checks, the build
test/            node --test
```

## From a text file to a puzzle

1. **`src/read.js`** cuts a room file into its parts and reads every rule. A rule has to fit one of the sentences in `sentences/`. If it doesn't, the reader says what it did understand and what it would accept. Nothing in a room file ever runs as code, and its words only reach the page as text. That is why rooms from strangers are safe to show.
2. **`src/world.js`** plays one turn. `turn(room, state, 'R')` gives back a new state and never changes the old one, which makes undo and solving simple.
3. **`src/solve.js`** tries every way through a room, shortest first.
4. **`src/judge.js`** puts it together: can the room be finished, does the solution work, does every rule matter? The checks on GitHub, `npm run check` and the workshop all use it.

## The order of a turn

1. Things that copy your steps and stand right in front of you move first.
2. You move. If something that can be pushed is in the way, it is pushed. Then come "step off", "pick up" and "step on" for the squares you leave and reach. On something slippery you go on.
3. Everything else that moves does so, one kind after the other.
4. "Every 3 steps, ..." rules act.
5. "When <condition>, ..." rules act if their condition has just become true.
6. Are you on something deadly? On an open exit? Out of steps?

If nothing at all has changed, the turn didn't happen. So walking into a wall costs nothing, unless something in the room is moving, in which case it is a way to wait.

## What a sentence can use

A fact changes the `room` before the game starts:

- `room.traits.get(kind).add(...)`: `solid`, `pushable`, `slides`, `slippery`, `carried`, `deadly`, `stops you`, `walks`, `copies you`
- `room.movers.push({ kind, move(world, thing, dir) })` for things that move by themselves
- `room.banned`, `room.keys`, `room.stepLimit`, `room.sight`, `room.exitShut`, `room.exitOpensWhen`, `room.exitOnlyWhile`

Conditions and actions get the `world` of this turn:

- Looking: `world.you`, `world.cameFrom`, `world.dir`, `world.at(square)`, `world.has(square, kind)`, `world.every(kind)`, `world.where(thing)`, `world.next(square, dir)`, `world.blockers(square, mover)`, `world.state.bag`, `world.state.steps`
- Changing: `world.put(square, kind)`, `world.remove(thing)`, `world.change(thing, kind)`, `world.carry(thing, square)`, `world.slide(thing, dir)`, `world.walk(thing, dir)`, `world.push(thing, dir)`, `world.jump(square)`, `world.openExit()`, `world.lose(why)`

A square is a number, counted like the letters on a page: `y * room.wide + x`. A thing is `{ id, kind, dir }`.

An event is a `moment`: `{ type, it, other }`. The world tells rules about `step on`, `step off`, `bump`, `pick up`, `pushed`, `lands on` and `hits`. For a new kind of event, add a `this.happen(...)` in the right place in `src/world.js`.

Everything has to be the same each time a room is played. No random numbers and no clock, or the solver can't prove anything.

## The words in "say"

`{thing}` and `{other}` fit any thing in the room, as one or many, with or without "a", "the" or "every". `{number}` and `{direction}` are what they sound like. `{condition}` is read as a sentence of its own: call `reader.condition(text)`, the third argument of `set`. The rest is matched as it stands, and `(chase|chases)` fits both.

## The pages

`src/app.js` finds the right page for the address, `src/player.js` is the canvas you play on, `src/draw.js` paints a room and `src/house.js` draws the house. `src/workshop.js` and `src/easel.js` are the two pages for making things. The painter only uses filled rectangles, so `node tools/picture.js rooms/wet-feet.txt` can save a room as a PNG without a browser.

After every merge GitHub runs `tools/build.js` and publishes `dist/`.
