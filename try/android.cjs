const { _android } = require('/tmp/pw/node_modules/playwright-core');
const { execSync } = require('child_process');
const fs = require('fs');
fs.mkdirSync('shots', { recursive: true });
const sh = (c) => execSync(c, { encoding: 'utf8' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const shot = (name) => sh(`adb exec-out screencap -p > shots/${String(++n).padStart(2, '0')}-${name}.png`);
const step = async (name, f) => { try { const r = await f(); console.log('OK', name, JSON.stringify(r ?? '')); } catch (e) { console.log('FAIL', name, String(e).slice(0, 400)); process.exitCode = 1; } await wait(800); try { shot(name); } catch {} };
const pkg = 'app.paintmatcher';
(async () => {
  sh('adb install -r android/app/build/outputs/apk/debug/app-debug.apk');
  sh(`adb shell pm grant ${pkg} android.permission.CAMERA`);
  sh('adb logcat -c');
  sh(`adb shell am start -W -n ${pkg}/.MainActivity`);
  await wait(400); shot('launch');
  const [device] = await _android.devices();
  device.setDefaultTimeout(30000);
  let page = await (await device.webView({ pkg })).page();
  page.on('response', (r) => r.status() >= 400 && console.log('CONSOLE', r.status(), r.url()));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('CONSOLE', m.text()));
  await wait(3000);
  console.log('OK bars', sh('adb shell dumpsys window').match(/apr=[^\n]*/g)?.slice(0, 4).join(' | '));
  console.log('OK 404', JSON.stringify(await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.responseStatus >= 400).map((e) => e.name))));
  await step('start', () => page.evaluate(() => [navigator.userAgent, location.href, innerHeight, getComputedStyle(document.querySelector('header')).paddingTop, getComputedStyle(document.querySelector('.tab-bar')).paddingBottom, document.querySelector('.tab-bar').getBoundingClientRect().bottom]));
  await step('keyboard', () => page.click('input'));
  await step('search', async () => { await page.fill('input', 'Mephiston Red'); await page.click('.suggestion-item'); await page.waitForSelector('.results-list'); });
  await step('collection', () => page.click('.tab-bar a[href="/collection"]'));
  await step('scanner', async () => { await page.click('text=Scan barcodes'); await wait(6000); return page.evaluate(() => [document.querySelector('video')?.videoWidth, document.querySelector('.message')?.textContent]); });
  await step('back-closes-scanner', async () => { sh('adb shell input keyevent 4'); await wait(1000); const r = await page.evaluate(() => [!!document.querySelector('dialog[open]'), location.pathname]); if (r[0] || r[1] !== '/collection') throw new Error(r); });
  await step('new-recipe', async () => { await page.click('.tab-bar a[href="/recipes"]'); await page.click('text=New recipe'); await page.waitForURL(/edit/); await page.locator('main input[type=text], main input:not([type])').first().fill('Ultramarine'); await wait(500); return page.url(); });
  await step('back-from-recipe', async () => { sh('adb shell input keyevent 4'); await wait(1000); sh('adb shell input keyevent 4'); await wait(1000); return page.url(); });
  await step('dropbox-opens', async () => { await page.click('.tab-bar a[href="/collection"]'); await page.click('text=Connect Dropbox'); await wait(8000); return [sh('adb shell dumpsys activity activities').match(/(topResumedActivity|mResumedActivity)[^\n]*/)?.[0], await page.evaluate(() => localStorage.getItem('paint-matcher-sign-in'))]; });
  await step('dropbox-returns', async () => {
    const { state } = JSON.parse(await page.evaluate(() => localStorage.getItem('paint-matcher-sign-in')));
    console.log(sh(`adb shell "am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'db-zl1ub3cztf3ebl8://2/token?error=access_denied&state=${state}'"`));
    await wait(2500);
    return page.evaluate(() => [location.pathname, document.querySelector('.problem')?.textContent]);
  });
  await step('dropbox-wrong-code', async () => {
    await page.evaluate(() => localStorage.setItem('paint-matcher-sign-in', JSON.stringify({ state: 's', verifier: 'x'.repeat(43) })));
    sh(`adb shell "am start -W -a android.intent.action.VIEW -d 'db-zl1ub3cztf3ebl8://2/token?code=nope&state=s'"`);
    await wait(4000);
    return page.evaluate(() => [location.pathname, document.querySelector('.problem')?.textContent]);
  });
  await step('cold-start', async () => {
    sh(`adb shell am force-stop ${pkg}`); await wait(500);
    sh(`adb shell am start -W -n ${pkg}/.MainActivity`); await wait(5000);
    page = await (await device.webView({ pkg })).page();
    await page.click('.tab-bar a[href="/recipes"]'); await wait(800);
    return page.evaluate(() => [document.querySelector('main').innerText.slice(0, 200), localStorage.length]);
  });
  await step('back-minimizes', async () => {
    for (let i = 0; i < 3; i++) { sh('adb shell input keyevent 4'); await wait(1000); }
    return sh('adb shell dumpsys activity activities').match(/(topResumedActivity|mResumedActivity)[^\n]*/)?.[0];
  });
  fs.writeFileSync('shots/log.txt', execSync('adb logcat -d', { encoding: 'utf8', maxBuffer: 1e9 }).split('\n').filter((l) => /Capacitor|AndroidRuntime|chromium/.test(l)).join('\n'));
  await device.close();
})();
