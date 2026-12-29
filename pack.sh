#!/bin/bash
# Builds LyricWall and puts everything a user needs in dist/LyricWall-<version>.zip
set -euo pipefail
cd "$(dirname "$0")"
v=$(sed -n 's:.*<Version>\([0-9]*\.[0-9]*\).*:\1:p' app/LyricWall.csproj)
grep -q "version $v<" app/web/panel.html || { echo "panel.html shows another version than $v"; exit 1; }
rm -rf app/bin/Release
dotnet build app -c Release -nologo -v q
out="dist/LyricWall $v"; rm -rf "$out" "dist/LyricWall-$v.zip"; mkdir -p "$out"
cp -r app/bin/Release/net48/. "$out/"
cp app/bin/Release/net48/runtimes/win-x64/native/WebView2Loader.dll README.txt CREDITS.txt LICENSE LIBRARY-LICENSES.txt "$out/"
cd dist
if command -v zip >/dev/null; then zip -qr9 "LyricWall-$v.zip" "LyricWall $v"; else 7z a -tzip -mx9 "LyricWall-$v.zip" "LyricWall $v" >/dev/null; fi
rm -rf "LyricWall $v"; echo "dist/LyricWall-$v.zip"
