set -e
cd /home/claude/sbm
T=/home/claude/accord_world/test/node_modules/three
/home/claude/accord_world/test/node_modules/.bin/esbuild main.js --bundle --format=esm --minify --alias:three/addons=$T/examples/jsm --alias:three=$T --outfile=/tmp/sbm.js --log-level=warning
python3 - <<'PY'
import base64
d='/home/claude/sbm/'
s=open(d+'shell.html').read(); js=open('/tmp/sbm.js').read().replace('</script','<\\/script')
b=lambda p: base64.b64encode(open(d+p,'rb').read()).decode()
A={'m-xbot':'xbot.glb','v-hero':'img/hero.webm','i-hero':'img/sb_hero.jpg','i-grow':'img/sb_grow.jpg','i-docked':'img/sb_docked.jpg','i-scen':'img/sb_scen_ext.jpg','i-wearer':'img/sb_wearer.jpg','i-roots':'img/sb_roots.jpg'}
emb=''.join(f'<script type="text/plain" id="{k}">{b(v)}</script>\n' for k,v in A.items())
s=s.replace('<!--APP-->',emb+'<script type="module">\n'+js+'\n</script>')
open(d+'index.html','w').write(s); print(len(s)//1024,'KB')
PY
