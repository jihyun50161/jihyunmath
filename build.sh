#!/bin/sh
# Builds the static site into dist/. EMU=127.0.0.1 ./build.sh makes a test build for the emulators.
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist
npx esbuild src/fb.js --bundle --minify --format=iife --target=es2020 --outfile=dist/app.js --define:__EMU__="\"${EMU:-}\"" --log-level=warning
cat src/head.html src/app.html > dist/index.html
cp src/CNAME src/manifest.webmanifest src/icon-192.png src/icon-512.png dist/
touch dist/.nojekyll
