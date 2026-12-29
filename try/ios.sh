mkdir -p shots
APP=/tmp/dd/Build/Products/Debug-iphonesimulator/App.app
/usr/libexec/PlistBuddy -c Print $APP/Info.plist | head -60
ID=$(xcrun simctl list devices available | grep "iPhone 1[78] Pro (" | head -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot $ID; xcrun simctl bootstatus $ID -b
xcrun simctl install $ID $APP
(xcrun simctl launch --console-pty $ID app.paintmatcher > shots/console.txt 2>&1 &)
sleep 1; xcrun simctl io $ID screenshot shots/00-launch.png
sleep 12; xcrun simctl io $ID screenshot shots/01-start.png
curl -fsSL https://get.maestro.mobile.dev | bash > /dev/null 2>&1
export PATH=$PATH:$HOME/.maestro/bin
cat > /tmp/flow.yaml <<'F'
appId: app.paintmatcher
---
- tapOn: "Search paint name"
- inputText: "Mephiston Red"
- takeScreenshot: shots/02-keyboard
- tapOn: { text: "Mephiston Red.*", index: 1 }
- takeScreenshot: shots/03-result
- tapOn: "My paints"
- waitForAnimationToEnd
- takeScreenshot: shots/04-collection
- tapOn: "Scan barcodes"
- tapOn: { text: "Allow|OK", optional: true }
- waitForAnimationToEnd
- takeScreenshot: shots/05-scanner
- tapOn: "Done"
- tapOn: "Recipes"
- tapOn: "New recipe"
- waitForAnimationToEnd
- takeScreenshot: shots/06-recipe
- tapOn: "My paints"
- tapOn: "Connect Dropbox"
- extendedWaitUntil: { visible: ".*[Dd]ropbox.*", timeout: 15000 }
- takeScreenshot: shots/07-dropbox
F
maestro --udid $ID test /tmp/flow.yaml; RESULT=$?
sleep 5; xcrun simctl io $ID screenshot shots/08-dropbox-later.png
xcrun simctl openurl $ID "db-zl1ub3cztf3ebl8://2/token?error=access_denied&state=x"
sleep 4; xcrun simctl io $ID screenshot shots/09-returned.png
tail -60 shots/console.txt

