curl -fsSL https://get.maestro.mobile.dev | bash > /dev/null 2>&1
export PATH=$PATH:$HOME/.maestro/bin; maestro --version
cat > /tmp/flow.yaml <<'F'
appId: app.paintmatcher
---
- tapOn: "My paints"
- takeScreenshot: shots/02-collection
- tapOn: "Scan barcodes"
- takeScreenshot: shots/03-scanner
- tapOn: "Done"
- tapOn: "Recipes"
- tapOn: "New recipe"
- takeScreenshot: shots/04-recipe
- tapOn: "Search"
- tapOn: "Search paint name"
- inputText: "Mephiston Red"
- takeScreenshot: shots/05-keyboard
- tapOn: "My paints"
- tapOn: "Connect Dropbox"
- extendedWaitUntil: { visible: ".*[Dd]ropbox.com.*", timeout: 15000, optional: true }
- takeScreenshot: shots/06-dropbox
F
maestro --udid $ID test /tmp/flow.yaml
