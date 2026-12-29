mkdir -p shots
ID=$(xcrun simctl list devices available | grep -E "iPhone 1[78] Pro \(" | head -1 | grep -oE '[0-9A-F-]{36}'); echo "ID=$ID" | tee -a $GITHUB_ENV
xcrun simctl boot $ID; xcrun simctl bootstatus $ID -b | tail -2
xcrun simctl install $ID /tmp/dd/Build/Products/Debug-iphonesimulator/App.app && echo installed
xcrun simctl privacy $ID grant camera app.paintmatcher
xcrun simctl launch --stdout=$PWD/shots/console.txt --stderr=$PWD/shots/console.txt $ID app.paintmatcher
sleep 1; xcrun simctl io $ID screenshot shots/00-launch.png
sleep 10; xcrun simctl io $ID screenshot shots/01-start.png
