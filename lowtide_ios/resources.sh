#!/bin/sh
# Run by Xcode: puts the game from ../lowtide into the app, with its fonts from the app instead of the web.
set -e
cd "$SRCROOT"; game=../lowtide; o="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/www"
rm -rf "$o"; mkdir -p "$o"
for f in rules deals look sound game; do cp "$game/$f.js" "$o/"; done
cp app.js "$o/"
faces=
for f in ../lowtide_app/fonts/*.woff2; do
  [ -e "$f" ] || continue
  b=$(basename "$f" .woff2); name=$(echo "${b%-*}" | tr _ ' '); cp "$f" "$o/"
  faces="$faces@font-face{font-family:'$name';font-weight:${b##*-};font-display:block;src:url($b.woff2) format('woff2')}"
done
if [ -z "$faces" ]; then
  echo "warning: no fonts bundled, so the app uses the iPhone's own condensed ones; see lowtide_app/fonts/README.md"
  faces="@font-face{font-family:'Big Shoulders Display';font-weight:800;src:local('DINCondensed-Bold')}"
  for w in 500:Medium 600:DemiBold 700:Bold; do faces="$faces@font-face{font-family:'Barlow Semi Condensed';font-weight:${w%:*};src:local('AvenirNextCondensed-${w#*:}')}"; done
fi
FACES="$faces" perl -0pe '
  s|<link rel="stylesheet" href="https://fonts\.googleapis[^>]*>|<style>$ENV{FACES}body{-webkit-touch-callout:none;-webkit-user-select:none}</style>|;
  s|initial-scale=1,|initial-scale=1,maximum-scale=1,|;
  s|<script src="rules.js">|<script src="app.js"></script><script src="rules.js">|' "$game/index.html" > "$o/index.html"
if grep -Eq "(src|href)=\"?https?:|url\([\"']?https?:" "$o/index.html"; then echo "error: the page still loads something from the web"; exit 1; fi
grep -q 'src="app.js"' "$o/index.html" || { echo "error: app.js was not added to the page"; exit 1; }
