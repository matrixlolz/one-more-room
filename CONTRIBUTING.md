# Come and build

Everybody is welcome, and a first pull request is welcome most of all. You can do all of this in the browser.

**One room, one picture or one sentence per pull request, please.** Every one gets played and read by a person, and small ones are merged sooner. If you take one of the starter tasks, write a comment on it first, and leave the others for the next person.

- [Build a room](#build-a-room)
- [Draw a picture](#draw-a-picture)
- [Teach the house a sentence](#teach-the-house-a-sentence)
- [Everything else](#everything-else)
- [What happens to your pull request](#what-happens-to-your-pull-request)

## Build a room

The easy way is the [workshop](https://matrixlolz.github.io/one-more-room/#/workshop). It checks your room while you write, and it has every sentence and every picture on one page.

You can also work with files. Copy a room in `rooms/`, give it a new name such as `rooms/the-loud-attic.txt`, run `npm start` and open `http://localhost:8000/#/room/the-loud-attic`. Reload the page after every change.

### What is in the file

| Part | What it is |
| --- | --- |
| `title:` | Up to 32 characters. |
| `by:` | Your GitHub user name. It links to you. |
| `paint:` | One of plum, teal, brick, moss, navy, mustard, rose, slate, mint, rust. |
| `story:` | One or two sentences that set the scene. |
| `map:` | Up to 20 wide and 14 high. `#` wall, `.` floor, `@` you, `>` the exit, a space for nothing at all. |
| `things:` | One line for each thing: `c = chair`. An odd plural goes after a slash: `g = goose / geese`. A pile is `C = chair on a rug`. |
| `rules:` | One sentence a line. |
| `hint:` | A nudge, not the answer. |
| `solution:` | Your way out, with U, D, L and R. |

Any thing can have any name. If there is a picture with that name in `pictures/`, it is used. If not, your thing gets a plain tile until somebody draws it.

A thing does nothing until a rule speaks of it. You can walk over it, like a rug.

### What makes a good room

- **One idea.** The best rooms take one or two rules and find the thing about them that you didn't expect.
- **Every rule matters.** The checker tells you when the shortest way out is the same without one.
- **Small.** If it still works with a smaller map, use the smaller map.
- **Somebody else has tried it.** The workshop can copy a link to your room. Send it to a friend and watch what they do.

The checks want at least 8 moves on the shortest way out, a solution that works, and a map that isn't a copy of another one. A person decides about the rest. Rooms that are only there to be there (a corridor, a random map, the same puzzle with other names) are sent back with a suggestion.

Keep it friendly. Children play here. No insults, no adverts, no links, and no characters or names from films, games or books.

## Draw a picture

Open the [easel](https://matrixlolz.github.io/one-more-room/#/easel), draw 12 by 12 squares, and send it. Or write the file yourself: `pictures/candle.txt` has a `by:` line and 12 rows of 12 letters. `.` is see-through, and these are the colours:

```text
k black    d dark grey  s grey   w white   c cream      n brown  h dark brown
r red      o orange     y yellow g green   f dark green t teal   b blue
a pale blue             p purple m pink
```

Pictures look best with a black outline and one empty row or column around them. Pictures that fill all 144 squares, such as ice, cover the whole floor square. Draw anything with a face looking to the right: it is flipped when it walks to the left. Draw it yourself, please.

## Teach the house a sentence

A sentence is one small file in `sentences/`. This one is complete:

```js
export default {
  say: '{thing} can be pushed',
  example: 'Chairs can be pushed.',
  means: 'Walk into one and it moves one square, if there is room behind it.',
  shows: { things: ['c = chair'], map: ['@c..>'], moves: 'R', after: ['.@c.>'] },

  set(room, { thing }) {
    room.traits.get(thing).add('pushable');
  },
};
```

There are four kinds, one folder each:

| Folder | Example | It gives |
| --- | --- | --- |
| `facts/` | Chairs can be pushed. | `set(room, blanks)` |
| `events/` | When **you step on a rug**, ... | `hears` and `fits(moment, blanks)` |
| `conditions/` | ... until **every plate has a cup on it** | `holds(world, blanks)` |
| `actions/` | ..., **it turns into a flower** | `act(world, blanks, moment)` |

`shows` is a tiny room with the moves to make and what it looks like afterwards. It is the test for your sentence and also its entry in the workshop, so every new sentence explains and proves itself. `npm test` plays them all.

Read a few neighbours before you start, and [How it works](docs/HOW-IT-WORKS.md) for what a `world` can do. A new sentence should make puzzles possible that were not possible before. If you can, send a room that uses it in a second pull request.

## Everything else

Better drawing, sounds, speed, the solver, reading the page with a screen reader, a mistake in the docs: all welcome. For a change to how rooms play or to the look of the house, open an issue first, so that you don't build something for nothing. The project has no dependencies, and we want to keep it that way.

Before you send code: `npm test` and `npm run check`.

## What happens to your pull request

1. GitHub plays every room again. If something is wrong, the message says which line and why. On your first pull request a person has to start the checks, so they can take a while to begin.
2. Somebody plays your room or reads your code, and says what they think.
3. It is merged, and a few minutes later it is in the house.

## Help from AI

Using an AI tool to help is fine. This project was built with one. But play the room yourself, make sure that the idea is good and say in the pull request what the tool did. Pull requests that nobody has played or read before sending are closed.

By sending something you agree that it is shared under the [MIT licence](LICENSE), and you confirm that you made it or are allowed to share it.
