@echo off

REM Build Debug APK
echo Building Debug APK...
call gradlew.bat assembleDebug

REM Build Release APK
echo Building Release APK...
call gradlew.bat assembleRelease

echo Build process completed.
echo Debug APK location: app\build\outputs\apk\debug\app-debug.apk
echo Release APK location: app\build\outputs\apk\release\app-release-unsigned.apk
pause
