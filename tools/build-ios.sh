#!/bin/bash
# Build the iOS Xcode project from Cocos Creator (command line). Output: app/build/ios/proj/XomGem.xcodeproj
# Settings (bundle id, portrait, iOS 15.0...) are in tools/ios-build.json. Exit code 36 = success.
# Icon / Info.plist live in app/native/engine/ios/ and are kept between builds.
DIR="$(cd "$(dirname "$0")/.." && pwd)"
"/Applications/Cocos/Creator/3.8.8/CocosCreator.app/Contents/MacOS/CocosCreator" \
  --project "$DIR/app" --build "configPath=$DIR/tools/ios-build.json"
code=$?
[ $code -eq 36 ] && echo "✅ Build OK → open app/build/ios/proj/XomGem.xcodeproj" || echo "❌ Build failed (exit $code)"
