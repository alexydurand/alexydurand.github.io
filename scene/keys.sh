#!/bin/zsh
# Les touches du site (Mes outils, projets, stage, compétences) : leurs logos (logos.mjs, photographiés par Chrome), puis les
# touches elles-mêmes (keys.py, Blender), comme les décrit keys.json -> src/assets/keyboard, ~3 min.
# À relancer après un outil ajouté à keys.json : la console du serveur de dev dit quand il en manque un.
# ./keys.sh stage projects : refait seulement ces claviers-là.
set -e
here=${0:a:h}; img=$here/../src/assets/keyboard; work=$(mktemp -d)
node $here/logos.mjs > $work/logos.html
cp $img/shapes.json $work 2>/dev/null || true
cd $work
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=$work/chrome --hide-scrollbars \
  --window-size=2560,3072 --default-background-color=00000000 --screenshot=$work/logos.png file://$work/logos.html 2>/dev/null
blender -b --factory-startup -P $here/keys.py -- $here $@ 2>&1 | { grep -E "Error|line [0-9]" || true; }
for i in *-*.png; do cwebp -quiet -q 90 -alpha_q 90 $i -o $img/${i:r}.webp; done
cp shapes.json $img
rm -r $work
