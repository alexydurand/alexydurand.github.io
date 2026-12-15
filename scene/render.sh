#!/bin/zsh
# Le paysage modélisé dans Blender (scene.py), ses couleurs (grade.py), puis ses coups de pinceau (bake.ts).
# ./render.sh nuit : refait les images de src/assets/painting (paysage et portrait), ~1 min, avec ce qui y bouge : le vent
# dans les arbres et l'herbe (nuit-mask) et la place des étoiles (nuit-stars.json). soir et matin marchent encore.
#
# À part, à la main, dans un dossier de travail (bake.mjs = bake.ts compilé) :
# - cascade.py -- <saison> 1920 1080 48 : la cascade (winter, autumn, summer, spring, night), puis raw.py et bake.mjs
# - aurora.py, puis raw.py <nom>, bake.mjs <nom>.rgb <nom>-mask.rgb 1920 960 <nom>.bin fine et cwebp (l'image et son
#   masque) : les aurores en tête des sections, peintes ensuite par le navigateur (capture.js) -> aurore-<section>.webp
# - les nuits derrière les projets : scene.py nuit 1920 1080 48 <vue> (fin, pre, ferme, champs, tournesols, accueil), grade.py, raw.py,
#   bake.mjs, puis capture.js ('whole', 2560 × 1440) -> src/assets/nights/<projet>-large.webp, et cwebp -resize 1600 0 -> <projet>.webp
# - traits.js, dans le navigateur aussi : les coups de pinceau qui recouvrent l'accueil sur téléphone -> trait-<n>.webp
set -e
here=${0:a:h}; img=$here/../src/assets/painting; work=$(mktemp -d)
cp $here/*.py $work; $here/../node_modules/.bin/rolldown $here/bake.ts -p node -f esm -o $work/bake.mjs >/dev/null
cd $work
blend() { blender -b --factory-startup -P $1 -- "${@:2}" 2>&1 | { grep -E "Error|line [0-9]" || true; }; }
for shot in $@; do
  for size in "1920 1080 480" "900 2400 300"; do
    set -- ${=size}; name=$shot; (( $2 > $1 )) && name=$shot-p
    blend scene.py $shot $1 $2 48; [[ $shot = nuit ]] && blend scene.py $shot $1 $2 16 '' wind; blend grade.py $name; blend raw.py $name
    node bake.mjs $name.rgb $name-mask.rgb $1 $2 $img/$name.bin
    cwebp -quiet -q 75 -resize $3 0 $name.png -o $img/$name.webp
    if [[ -f $name-wind.png ]]; then mv $name-wind.png $name-mask.png; cp $name-stars.json $img; fi
    cwebp -quiet -q 92 -resize $(($3 * 2)) 0 $name-mask.png -o $img/$name-mask.webp
  done
done
rm -r $work
