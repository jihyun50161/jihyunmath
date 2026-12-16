#!/bin/sh
# Builds the static site into dist/. EMU=127.0.0.1 ./build.sh makes a test build for the emulators.
set -e
cd "$(dirname "$0")"
V=$(git rev-parse --short HEAD 2>/dev/null || date +%s)-$(date +%s)
rm -rf dist && mkdir -p dist
npx esbuild src/fb.js --bundle --minify --format=iife --target=es2020 --outfile=dist/app.js --define:__EMU__="\"${EMU:-}\"" --log-level=warning
cat src/head.html src/app.html | sed "s|<script src=\"app.js\"></script>|<script>window.APPV='$V'</script><script src=\"app.js?v=$V\"></script>|" > dist/index.html
echo "{\"v\":\"$V\"}" > dist/version.json
cp src/manifest.webmanifest src/icon-192.png src/icon-512.png dist/
touch dist/.nojekyll
