#!/bin/bash

# Build Debug APK
echo "Building Debug APK..."
./gradlew assembleDebug

# Build Release APK
echo "Building Release APK..."
./gradlew assembleRelease

echo "Build process completed."
echo "Debug APK location: app/build/outputs/apk/debug/app-debug.apk"
echo "Release APK location: app/build/outputs/apk/release/app-release-unsigned.apk"
