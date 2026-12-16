#!/bin/sh
# Builds the zip to upload to the Chrome Web Store, containing only the files the extension uses.
set -e
cd "$(dirname "$0")/.."
version=$(node -p "require('./manifest.json').version")
out="dist/attachment-renamer-$version.zip"
mkdir -p dist
rm -f "$out"
zip -qX "$out" manifest.json ./*.js popup.html popup.css icons/*.png
echo "$out"
