# One More Room

**A puzzle house that strangers keep building.** Every window is a small puzzle, and every room has its own rules, written in plain English. Find the way out and the light comes on.

**[Play it in your browser](https://matrixlolz.github.io/one-more-room/)** · **[Build a room](https://matrixlolz.github.io/one-more-room/#/workshop)** (nothing to install)

[![The house at night, with one lit window for every room](https://matrixlolz.github.io/one-more-room/house.svg)](https://matrixlolz.github.io/one-more-room/)

This picture is drawn again after every merge. The dashed window is waiting for yours.

## A room is one text file

This is a whole room, apart from its hint and its solution. There is no code in it:

```text
title: Do Not Feed the Goose
by: matrixlolz
paint: moss
story: The goose was here before the house. It would like you to know that.

map:
#########
#.#...#.#
#..p....#
#.#..@..#
#.#>##.g#
#.......#
#.#....##
########

things:
g = goose / geese
p = plate

rules:
Geese chase you.
Geese are deadly.
The exit is only open while a goose is on a plate.
```

The house reads those three sentences and plays by them. It knows more than forty sentences so far, about pushing, sliding, mirrors, shadows, keys, timers and things that turn into other things. You mix them, and you get a puzzle that nobody has seen before.

Before a room moves in, a solver tries every way through it to prove that it can be finished.

## Add yours

1. Open the [workshop](https://matrixlolz.github.io/one-more-room/#/workshop). Write on the left, play on the right.
2. Play your room to the end. Your moves become the proof that it can be done.
3. Press **Send it to the house**. GitHub opens with your file filled in, and helps you make the pull request.

After the merge your room is in the game for everybody, with your name on it. You don't need to know how to program.

There is more to do than rooms:

| You like to | You could | How long |
| --- | --- | --- |
| Make puzzles | [Build a room](CONTRIBUTING.md#build-a-room) | an evening of fun |
| Draw | [Draw a 12 by 12 picture](CONTRIBUTING.md#draw-a-picture) for a thing | ten minutes |
| Write JavaScript | [Teach the house a new sentence](CONTRIBUTING.md#teach-the-house-a-sentence), one small file | an hour |
| Improve things | Pick an [open task](https://github.com/matrixlolz/one-more-room/labels/good%20first%20issue) | it varies |

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer, and nothing else. There are no packages to install.

```sh
git clone https://github.com/matrixlolz/one-more-room
cd one-more-room
npm start          # opens the house at http://localhost:8000
npm run check      # plays every room and says what is wrong
npm test
```

[How it works](docs/HOW-IT-WORKS.md) is a short tour of the code.

## Who made this

The house belongs to everybody who has built a part of it. Their names are on their rooms and on the front page. It was started by [matrixlolz](https://github.com/matrixlolz) and built with [Claude Code](https://claude.com/claude-code).

[MIT licence](LICENSE).
