#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
app="out/Bloody TIDAL.app"
resources="$app/Contents/Resources"
mkdir -p "$resources" "$app/Contents/MacOS"
cp -R extension/{covers,fonts,LICENSE,studio.css,remote.js} "$resources/"
sed 's/type="module" src="studio.js"/src="bundle.js"/' extension/index.html > "$resources/index.html"
node_modules/.bin/esbuild extension/studio.js --bundle --format=iife --outfile="$resources/bundle.js"
cp mac/Info.plist "$app/Contents/"
xcrun swiftc -swift-version 5 -O mac/main.swift -o "$app/Contents/MacOS/BloodyTIDAL"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
