#!/bin/sh
# Builds app/Nudaeng.app. Add --run to start it, in place of a running copy.
set -e
cd "$(dirname "$0")"
node ../build-nudaeng.mjs --page
A=Nudaeng.app/Contents; mkdir -p $A/MacOS $A/Resources
swiftc -O -swift-version 5 -o $A/MacOS/Nudaeng main.swift Picture.swift Bubble.swift Claude.swift
cp pet.js $A/Resources/pet.js
cat > $A/Info.plist <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>local.nudaeng</string><key>CFBundleName</key><string>Nudaeng</string><key>CFBundleExecutable</key><string>Nudaeng</string>
<key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1.0</string><key>LSMinimumSystemVersion</key><string>14.0</string><key>LSUIElement</key><true/>
</dict></plist>
P
# Without this right the script engine runs in its slow mode.
cat > .jit.plist <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>com.apple.security.cs.allow-jit</key><true/></dict></plist>
P
codesign --force --options runtime --entitlements .jit.plist --sign - Nudaeng.app 2>/dev/null; rm .jit.plist
if [ "$1" = "--run" ]; then pkill -x Nudaeng || true; sleep 0.5; open Nudaeng.app; fi
