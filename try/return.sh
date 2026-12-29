(xcrun simctl openurl $ID "db-zl1ub3cztf3ebl8://2/token?error=access_denied&state=x" &)
sleep 6; xcrun simctl io $ID screenshot shots/08-returned.png
