#!/bin/sh
# The original Ballz Hallz. Assembles v1/index.html from src/. Edit the parts in src/, then run this.
# It is served from v1/ but its pictures and invisible-hands.js sit at the top of the repo, hence the <base>.
# (The game at the top of the repo is the merged one: index.html and v2/. It has no build step.)
cd "$(dirname "$0")" && mkdir -p v1 && { sed 's|<head>|<head>\n<base href="../">|' src/head.html; echo '<script>'; cat src/a_core.js src/a2_tex.js src/b_gen.js src/c_floors.js src/d_render.js src/d2_weird.js src/e_game.js src/f_io.js src/f2_hands.js src/g_ui.js; echo '</script>'; echo '</body>'; echo '</html>'; } > v1/index.html
