#!/bin/zsh
# Le clavier de Mes outils : ses logos (logos.mjs, photographiés par Chrome), ses touches et son socle (keys.py, Blender)
# -> src/assets/keyboard, ~1 min. À relancer après un outil ajouté, retiré ou déplacé dans content.fr.ts (mettre à jour KEYS
# dans logos.mjs et keys.py ; le serveur de dev le signale dans la console).
set -e
here=${0:a:h}; img=$here/../src/assets/keyboard; work=$(mktemp -d)
node $here/logos.mjs > $work/logos.html
cd $work
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=$work/chrome --hide-scrollbars \
  --window-size=2560,2048 --default-background-color=00000000 --screenshot=$work/logos.png file://$work/logos.html 2>/dev/null
blender -b --factory-startup -P $here/keys.py 2>&1 | { grep -E "Error|line [0-9]" || true; }
# À la taille affichée au plus grand (1em = 100 px, écran Retina) : au-delà, les décoder coûtait des images au scroll
cwebp -quiet -q 90 -alpha_q 90 -resize 1360 0 keys.png -o $img/keys.webp
cwebp -quiet -q 88 -alpha_q 90 -resize 1320 0 board.png -o $img/board.webp
cp shape.json $img
rm -r $work
