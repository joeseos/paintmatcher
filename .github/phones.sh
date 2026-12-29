#!/bin/bash
# $1: android or ios
P=$1; mkdir -p shots; i=10
A=app.paintmatcher
shot() { i=$((i+1)); if [ $P = android ]; then adb exec-out screencap -p > shots/$i-$1.png; else xcrun simctl io booted screenshot shots/$i-$1.png >/dev/null 2>&1; fi; echo "shot $i-$1 $(date +%T)"; }
night() { if [ $P = android ]; then adb shell cmd uimode night $([ $1 = dark ] && echo yes || echo no); else xcrun simctl ui booted appearance $1; fi; }
stop() { if [ $P = android ]; then adb shell am force-stop $A; else xcrun simctl terminate booted $A; fi; sleep 2; }
start() { if [ $P = android ]; then adb shell am start -n $A/.MainActivity >/dev/null; else xcrun simctl launch booted $A >/dev/null; fi; }
warm() { sleep 1; }
night light; sleep 5
start; shot open1; shot open2; sleep 15; shot run1-system-light
night dark; sleep 5; shot run1-system-turned-dark
stop; start; shot open1; shot open2; sleep 4; shot run2-dark; sleep 14; shot run2-chose-light-system-dark
stop; start; shot open1; shot open2; shot open3; sleep 5; shot run3-light-remembered; sleep 20; shot run3-back-to-system-dark
[ $P = android ] && adb logcat -d | grep -iE "AndroidRuntime|Capacitor/Console.*error" | tail -20
exit 0
