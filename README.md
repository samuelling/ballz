# MEGAballz

Pocket ball-bearing puzzles for the iPhone. Tilt the phone to roll a steel ball through little tin and wooden mazes. That is all it is. It is only a toy.

**Play:** https://linglab.org/ballz/ (or https://samuelling.github.io/ballz/)

There are two versions in this repository, merged at the front door:

- **The game at the address above** is the rebuild: the three.js engine and floors in `v2/`, behind the original's flashy title screen, and with the original's first tin (No. 1, Bullseye) as its first floor. The same tin comes back near the bottom as the finished app. See "The rebuild" below.
- **The original** is kept whole at https://linglab.org/ballz/v1/. "How it plays", "Invisible Hands" and "Code" below describe it.

`/ballz/v2/` now just forwards to the front door.

What the front door takes from the original, besides the title and the first tin:

- **Its sounds.** The steel roll (a crackle of tiny impacts through the tin's resonances, wobbling at the ball's turn rate), the wall clack, the rattle down a hole and the room that gets longer on the way down are the original's, carried into `v2/src/main.js`. A few floors change what the ball rolls on: iron in the dark, paper on the spreadsheet, plastic in the finished app, stone in the oubliette.
- **A portal.** On the tin floors a small sunburst hole sometimes opens for a quarter of a minute. Roll into it and you fall through to the original, about as far down as you were; finish one floor there and you climb back out a floor further on. Nothing about the visit is saved in the original. Open the game as `linglab.org/ballz/#portal` to make one open on every tin floor.
- **Every pop-up has an ×.** The KPI panel, the Go Pro banner, the chat bubble, the tab bar, the cookie banner, the app skin, the Solve stickers and the founder's messages can each be closed. A closed one stays closed for that floor; on the next floor the product tries again. The menu's "Pop-ups: kept out" keeps them all away for good (the founder's lines between floors still show).
- **Sound around you, on headphones.** A page can't tell when headphones are in, so it's a switch: on the title screen, in the menu, and the founder asks once when the app first turns up. With it on, the ball pans with where it is, and from the temptation on things start arriving from around you: notifications from every side (later with a whisper at one ear), then him. The clown comes and goes as a giggle, a honk and a breath, circling, a little closer and lower each floor; footsteps walk round behind you; the stock music leaves the middle of your head; an office murmurs; it drips in the dark. In the oubliette he is right beside you, and each ring of the bell sends him further off. In the free play after, it stops. It is binaural (Web Audio's HRTF panner), so it works on any headphones.
- **Invisible Hands.** The dot in the corner opens the menu, which has the room panel. Someone in your room can push the tin, turn the picture (weird, glitch), put the lights out (depth), turn the colours (palette), flash it (pulse), summon him, make him speak, honk, ring a bell, or open a portal under you; the game publishes depth, dwell, dive, flinch, count, fall, tilt and where the ball is. A room follows you through a portal and back. The Chamber members bleeding in (source, bleed, motif, rot, visitor) is still only in the original.

## How it plays (the original, `v1/`)

- Hold the phone flat and tilt. Drop through the brass-ringed hole to reach the floor below; black holes send you back to where you landed.
- Seat the ball in the cup to solve the tin. Then the cup gives way.
- It is one shaft, 32 floors deep. The first eight floors are ordinary handheld puzzles. Further down the toys get stranger, then the circus arrives, then the man who runs it, then his dungeon: a team of one and his AI, all synergy and deliverables and power, where nothing is for fun and everything Has a Point.
- Near the bottom there is no floor at all: you free-fall down a shaft, steering away from clowns that lunge out of the walls gnashing their teeth, and land in a funnel ("the tunnel of a purpose-driven life") that spins you around and around and down.
- At the bottom is the oubliette, where you become a ball among balls. It is a trap anyone can fall into once they forget how to play. The way out is remembering.
- Along the way the game changes shape: rotating rings, bumpers, a railless high wire you can fall off, mirrored controls, a spinning board, teleporting hats, a chaser, timed gates, darkness, a 3D camera that drops down behind the ball, a floor where 3D glasses decide which walls are real, three side-scrollers (an elevator pitch, a Gantt chart, and his chat with his AI), a glass tower that turns as you roll down the staircase wound round it, and a floor that is his face, where the way down is his mouth when it opens.
- What the boards are made of changes too: printed tin, then felt, then a child's crayon drawing, then spray paint creeping over everything, then office carpet and slide decks, then damp, mould and things scratched by whoever was here before.
- From the 21st floor the face behind the glass is a sculpt: a Blender head of the author from [Scultera](https://github.com/samuelling/scultera), its colour stripped and repainted as a clown. It turns to watch the ball, and now and then it comes right up to the glass. The picture itself starts to go: echoes, tearing, walls that lean in and out.
- A small sad gecko (also from Scultera) turns up on the boards from about the 12th floor. It is the only toy left down there.
- Progress is saved per floor. **Reset** restarts the current tin; **Puzzles** jumps to any tin you have reached; **Level** treats the way you are holding the phone as flat.
- **Debug:** open `linglab.org/ballz/v1/#debug`, or tap the menu's title five times. Puzzles then lists every floor to jump to, and a Skip button drops you one floor. It stays on until you tap "turn off" in the menu.
- Without motion sensors (a desktop, or inside an embedded frame) drag the board or use the arrow keys.

## The rebuild (`v2/`)

A second version, started from nothing, lives in `v2/`. It is now what plays at https://linglab.org/ballz/, through the root `index.html`, which is its page shell plus the original's title screen. The original is unchanged and plays at `/ballz/v1/`.

It tells the same story with the rules instead of the scenery. It opens as a plain tin toy on a table: no score, no clock, no words. Four floors in, one line appears: "people would pay for this." Then a timer turns up, then coins, then a small grey **Solve** button marked beta, and from there an app grows over the toy a piece at a time until the board is a small window in a dashboard. Pressing Solve finishes a floor without playing it, and brings the rest of the app on sooner. The face in the glass is yours, and it gets more painted the further you go.

Once the app has arrived, each floor changes what tilting means:

| Floor | What tilting does |
|---|---|
| The Pivot | The board only works standing on edge. Real gravity pulls the ball; you turn the whole wheel to lift it on the spokes. |
| Liquidity | The ball is mercury. It splits on the rods and has to be pooled again in the dish. |
| The A/B Test | Two balls. The one on the right goes the other way, sideways. Both have to get home. |
| Feature Creep | An empty board and a short roll to the exit. Every couple of seconds he ships another feature onto it. |
| The Roadmap | A to-do list. The ball is a pen, and what it has drawn is a wall for a few seconds. |
| Scale | The ball grows with every user it eats. Small fits through the gate; only big can cross the moat. |
| Async | The ball does what you told it most of a second ago. |
| Stealth Mode | No picture. A ping that quickens near the way down, and a flash of light whenever you knock into something. |
| The Runway | Seen from behind the ball, at night, with the months painted on the tarmac. Steer, and brake before the exit. |
| The Hype Cycle | Seen from the side, on a consultant's chart, with gravity down the page. The peak needs a run-up. |
| The Spreadsheet | No rolling. Tilt, and the ball slides until something stops it. |
| The User Journey | You are the ball: lean to turn, tip away to roll. |
| Vaporware | The product does not exist yet. Tilt moves the lamp, and you steer the shadow of the idea. |
| Engagement | A feed with no bottom. Tilting scrolls it and hearts count as engagement. The only way out is to stop moving. |
| The Bubble | You are inside it. The floor curves up and over, and the way out is overhead. |
| Personalization | It asks for your camera, and the board becomes your own face with his paint coming and going over it. Say no and it uses the face it already has. The picture never leaves the device, and the camera stops when you leave the floor. |
| The Platform | A cube. Roll over an edge and down becomes a different direction. |

From the middle of this stretch the app also sticks things onto whatever floor you are on, more of them the longer you stay: "Rate this floor", "Invite 3 friends", "Sponsored". They can be tapped away. Stay longer still and the same app settles over the floor itself: "For you", "Welcome back", and a Continue button that is Solve by another name. It gets stranger the further down you go. Once the app has arrived, every floor is drawn through a pass that makes the picture breathe and split its colours; deeper, it tears, echoes the frame before, folds briefly into a kaleidoscope, and his face presses through the image from behind. The app rots too: the tabs become eyes and teeth, Solve buttons turn up among the stickers, the level counter gives up, and the notifications start coming from You (17). "Picture effects" in the corner menu turns the distortion off. Stock music arrives with the app, four chords and a clap, a little faster and louder at every stage.

Then the app itself, which is the first tin again in a purple gradient; then The Founder, whose face is the board and is also yours, with eyes that open into holes, a nose that honks and a mouth that is the way down; and the oubliette, where you are a ball among balls and every counter has stopped. There is a bell at the bottom of the oubliette. It is not on the roadmap. Ringing it, for no reason, takes the app away a piece at a time, and after that the floors go round for ever with nothing on top of them. Most floors have a bell somewhere.

It is three.js (vendored in `v2/vendor/`, MIT) with no build step: `v2/src/main.js` is the engine and the app that grows, `v2/src/floors.js` and `floors2.js` to `floors4.js` are the floors, each one a function that returns its own scene, and `v2/src/kit.js` is the ball, the physics and the maze makers they share. `v2/src/tin1.js` and `v2/assets/tin1.webp` are the original's first tin, its walls and its printed lid, carried over at the original's proportions. The small dot in the corner opens sound, levelling and start over; add `#debug` to the address, or tap the dot five times, for a list of floors to jump to.

## Invisible Hands, and the Chamber (the original, `v1/`)

MEGAballz is the Meridian Chamber of Commerce (https://linglab.org/chamber/) made into a ball game, so it speaks the Chamber's network, through [Invisible Hands](https://linglab.org/invisiblehands/).

- **A room.** Open **Puzzles** and use the Invisible Hands panel to start or join a room, or open the game with `?room=<code>` (the front door joins the room itself; add `v1/` to the address for the original). A room you were already in on a Chamber member's site, in the same tab, follows you in. The mark by the clock shows when you are linked; untick "Let others move my controls" to stop it at once.
- **What others can move.** The ten controls every Chamber member has, doing tin things: `source` (which member bleeds in), `bleed` (his speech, his sheets and then photographs turn into theirs), `motif` (the ball becomes their logo), `rot` (his words turn), `palette` (the tin takes their colours), `depth` (the lights go), `pulse` (a flash of them), `visitor` (their trapped character whispers to you), `weird` (the picture comes apart), `glitch` (it tears). Then six of its own: `pushX` and `pushY` (a white glove shoves the tin from the side, on top of your own tilt), `summon` (him, at the glass), `speak`, `honk` and `sheet` (drops one of his white sheets, or one of their photographs, by the ball).
- **What it reports.** The Chamber's five readings (`depth`, how far down you are; `dwell`; `dive`, the ball's speed; `flinch`, knocks; `count`, learnings), plus `fall`, `tiltX` and `tiltY` (your phone as a tilt controller for anything else in the room), and `x`, `y`. Other people playing in the same room, on the same floor, roll through your tin as faint balls.
- **Alone.** With a Chamber member open in another tab of the same browser, the two find each other the way members do: the tin slowly bleeds that member in, and the member rots in proportion to how deep you are down here.

Only numbers from 0 to 1 travel; the words and pictures come from the Chamber's own `atoms.json` files and are drawn as canvas text. `invisible-hands.js` is a copy of protocol 1 from the Invisible Hands repo.

## What it's about

The game leans on James Carse's *Finite and Infinite Games*. Every tin is a finite game: it can be won, and winning ends it (the cup stamps SOLVED! and gives way). The founder only makes things that can be won, finished and delivered, and his AI is glad to help. The descent is what happens when everything has to have a point. The way out of the oubliette is to remember that the toy was for playing with.

## Code (the original)

`v1/index.html` is the whole game apart from `invisible-hands.js` and five `.webp` sprite sheets of the sculpts, which it loads from the repository root (it falls back to drawn art if they are missing). There are no other dependencies beyond Google Fonts. It is assembled from the parts in `src/` by `./build.sh`: edit `src/`, run the script, commit both.

| File | What's in it |
|---|---|
| `src/head.html` | Page shell, styles, overlays |
| `src/a_core.js` | Helpers, the pattern library, the clown, the white sheets |
| `src/a2_tex.js` | Surfaces: felt, crayon, spray paint, carpet, clay, despair, and the relief lighting |
| `src/b_gen.js` | Floor schema and generators (rings, spirals, grid mazes, polar mazes) |
| `src/c_floors.js` | The 32 floors, in order, and the tables that say how far gone each one is |
| `src/d_render.js` | Layered pseudo-3D drawing, descents, and the true 3D camera |
| `src/d2_weird.js` | The sculpted head and props, picture distortion, the turning tower, the giants |
| `src/e_game.js` | Physics, floor mechanics, the oubliette |
| `src/f_io.js` | Tilt/drag/keys input, sound effects, the waltz |
| `src/f2_hands.js` | Invisible Hands and the Chamber network: controls, readings, the same-browser channel, what comes in |
| `src/g_ui.js` | Buttons, menu, boot |

The scripts that rendered the sculpts are in `tools/render/`.

Motion controls need the page served over HTTPS and opened directly in Safari.
