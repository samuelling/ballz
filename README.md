# Ballz Hallz

Pocket ball-bearing puzzles for the iPhone. Tilt the phone to roll a steel ball through little tin and wooden mazes. That is all it is. It is only a toy.

**Play:** https://linglab.org/ballz/ (or https://samuelling.github.io/ballz/)

## How it plays

- Hold the phone flat and tilt. Drop through the brass-ringed hole to reach the floor below; black holes send you back to where you landed.
- Seat the ball in the cup to solve the tin. Then the cup gives way.
- It is one shaft, 30 floors deep. The first eight floors are ordinary handheld puzzles. Further down the toys get stranger, then the circus arrives, then the man who runs it, then his dungeon: a team of one and his AI, all synergy and deliverables and power, where nothing is for fun and everything Has a Point.
- Near the bottom there is no floor at all: you free-fall down a shaft, steering away from clowns that lunge out of the walls gnashing their teeth, and land in a funnel ("the tunnel of a purpose-driven life") that spins you around and around and down.
- At the bottom is the oubliette, where you become a ball among balls. It is a trap anyone can fall into once they forget how to play. The way out is remembering.
- Along the way the game changes shape: rotating rings, bumpers, a railless high wire you can fall off, mirrored controls, a spinning board, teleporting hats, a chaser, timed gates, darkness, a 3D camera that drops down behind the ball, a floor where 3D glasses decide which walls are real, and three side-scrollers (an elevator pitch, a Gantt chart, and his chat with his AI).
- Progress is saved per floor. **Reset** restarts the current tin; **Puzzles** jumps to any tin you have reached; **Level** treats the way you are holding the phone as flat.
- **Debug:** open `linglab.org/ballz/#debug`, or tap the menu's title five times. Puzzles then lists every floor to jump to, and a Skip button drops you one floor. It stays on until you tap "turn off" in the menu.
- Without motion sensors (a desktop, or inside an embedded frame) drag the board or use the arrow keys.

## What it's about

The game leans on James Carse's *Finite and Infinite Games*. Every tin is a finite game: it can be won, and winning ends it (the cup stamps SOLVED! and gives way). The founder only makes things that can be won, finished and delivered, and his AI is glad to help. The descent is what happens when everything has to have a point. The way out of the oubliette is to remember that the toy was for playing with.

## Code

`index.html` is the whole game, with no dependencies beyond Google Fonts. It is assembled from the parts in `src/` by `./build.sh`: edit `src/`, run the script, commit both.

| File | What's in it |
|---|---|
| `src/head.html` | Page shell, styles, overlays |
| `src/a_core.js` | Helpers, the pattern library, the clown, the white sheets |
| `src/b_gen.js` | Floor schema and generators (rings, spirals, grid mazes, polar mazes) |
| `src/c_floors.js` | The 30 floors, in order, and the tables that say how far gone each one is |
| `src/d_render.js` | Layered pseudo-3D drawing, descents, and the true 3D camera |
| `src/e_game.js` | Physics, floor mechanics, the oubliette |
| `src/f_io.js` | Tilt/drag/keys input, sound effects, the waltz |
| `src/g_ui.js` | Buttons, menu, boot |

Motion controls need the page served over HTTPS and opened directly in Safari.
