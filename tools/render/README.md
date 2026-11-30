# Rendering the sculpts

These scripts made the `.webp` sprite sheets in the repo root. They are kept for reference and are not needed to run the game.

They expect the [Scultera](https://github.com/samuelling/scultera) repo checked out beside a working folder (the paths in the scripts are `/home/claude/samuelling/scultera` and `/home/claude/rend`; change them to suit), Python with Pillow, NumPy and Playwright, and Chrome.

| Script | Makes |
|---|---|
| `paint.py` | `clown_tex.png`: the take-4 face texture with its colour stripped and clown makeup painted on |
| `half_tex.py` | `half_tex.png`: the same, mostly unpainted |
| `render.html` + `rshot.py` | A three.js page that poses and lights the take-4 head, driven from headless Chrome |
| `sheets.py` | `heads_turn.webp` (looking-at-you poses and a full turn) and `heads_jaw.webp` (the mouth opening, with teeth added) |
| `big.py` | `face_big.webp`: four large frames used as the Face Time floor |
| `half.py` | `heads_half.webp`: the half-painted head |
| `props.html` + `props.py` | `props.webp`: the sad gecko sculpt, plus a trophy, a balloon dog and a mug built in three.js |
