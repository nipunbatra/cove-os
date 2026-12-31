#!/bin/sh
set -eu
dir=Cove.app/Contents
mkdir -p "$dir/MacOS" "$dir/Resources"
cp mac/Info.plist "$dir/"
cp mac/LICENSE mac/Cove.icns mac/*.txt mac/*.md Cove.html "$dir/Resources/"
xcrun swiftc -parse-as-library -target arm64-apple-macos15.0 -swift-version 5 -O mac/main.swift mac/Browser.swift -o "$dir/MacOS/Cove"
codesign --force --sign - Cove.app
codesign --verify --deep --strict Cove.app
