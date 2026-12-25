#!/bin/bash
cd "$(dirname "$0")/src"
cat a_data_world.js b_sprites.js b2_gfx.js c_game.js d_render.js f_coop.js g_minion.js e_ui.js > /tmp/game_all.js
python3 - <<'PY'
src=open('shell.html').read()
js=open('/tmp/game_all.js').read()
js='{\n'+js+'\n}'
out=src.replace('/*GAME*/',js)
open('../index.html','w').write(out)
print(len(out))
PY
