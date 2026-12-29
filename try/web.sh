export PATH=$PATH:$HOME/.maestro/bin
(npx wrangler dev --port 8788 > /tmp/wr.log 2>&1 &); sleep 10
xcrun simctl openurl $ID http://localhost:8788/; sleep 12
xcrun simctl io $ID screenshot shots/10-safari.png
cat > /tmp/a.yaml <<'F'
appId: com.apple.mobilesafari
---
- tapOn: { text: "Continue|Not Now|Close", optional: true }
- tapOn: { id: "MoreMenuButton|MoreButton", optional: true }
- tapOn: { text: "More|Page Menu", optional: true }
- takeScreenshot: shots/11-more
- tapOn: { text: "Share", optional: true }
- takeScreenshot: shots/12-share
- tapOn: { text: "View More|More", optional: true }
- scrollUntilVisible: { element: { text: "Add to Home Screen" }, direction: DOWN, timeout: 20000, optional: true }
- takeScreenshot: shots/13-list
- tapOn: "Add to Home Screen"
- takeScreenshot: shots/14-add
- tapOn: "Add"
F
maestro --udid $ID test /tmp/a.yaml; maestro --udid $ID hierarchy > /tmp/h.json 2>/dev/null; grep -oE '"(accessibilityText|text|resource-id)" *: *"[^"]+"' /tmp/h.json | sort -u | head -80
cat > /tmp/b.yaml <<'F'
appId: com.apple.springboard
---
- pressKey: Home
- takeScreenshot: shots/15-home
- tapOn: { text: "Paint Matcher", index: 1 }
- takeScreenshot: shots/16-opened
- tapOn: "My paints"
- takeScreenshot: shots/17-collection
- tapOn: "Recipes"
- takeScreenshot: shots/18-recipes
F
maestro --udid $ID test /tmp/b.yaml; sleep 3; xcrun simctl io $ID screenshot shots/19-end.png
