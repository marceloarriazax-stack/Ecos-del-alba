#!/bin/bash
cd "$(dirname "$0")/src"
cat a_data_world.js b_sprites.js b2_gfx.js c_game.js d_render.js f_coop.js g_minion.js i_systems.js j_combat.js k_world.js l_progress.js m_town.js n_net.js o_story.js h_app.js e_ui.js > /tmp/game_all.js
python3 - <<'PY'
import hashlib, shutil, os
src=open('shell.html').read()
js=open('/tmp/game_all.js').read()
js='{\n'+js+'\n}'
out=src.replace('/*GAME*/',js)
open('../index.html','w').write(out)
# app instalable: el service worker lleva la huella de esta versión
ver=hashlib.sha256(out.encode()).hexdigest()[:10]
open('../sw.js','w').write(open('../pwa/sw.js').read().replace('__VER__',ver))
shutil.copy('../pwa/manifest.webmanifest','../manifest.webmanifest')
os.makedirs('../icons',exist_ok=True)
for f in os.listdir('../pwa/icons'): shutil.copy('../pwa/icons/'+f,'../icons/'+f)
print(len(out), ver)
PY
