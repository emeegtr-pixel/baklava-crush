/* Katalog sayfasını gerçek tarayıcıda denetler: kırık görsel, konsol
   hatası, büyütme katmanı ve yazdırma düzeni. */
'use strict';
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://127.0.0.1:8788/katalog.html', { waitUntil: 'networkidle' });

  /* tembel görseller de yüklensin diye sayfayı sona kadar kaydır */
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(300);

  const broken = await page.evaluate(() => {
    const imgs = [...document.images];
    return imgs
      .filter((i) => i.hasAttribute('src') && i.getAttribute('src') !== '')
      .filter((i) => !i.complete || i.naturalWidth === 0)
      .map((i) => i.getAttribute('src'));
  });

  /* büyütme: ilk telefon çerçevesine tıkla */
  await page.click('.tel-cerceve');
  const zoomOpen = await page.evaluate(() => document.getElementById('buyut').classList.contains('acik'));
  await page.keyboard.press('Escape');
  const zoomClosed = await page.evaluate(() => !document.getElementById('buyut').classList.contains('acik'));

  /* bölüm başlıkları ve içerik sayımı */
  const counts = await page.evaluate(() => ({
    screens: document.querySelectorAll('figure.tel').length,
    worlds: document.querySelectorAll('.dunya-kart').length,
    goals: document.querySelectorAll('#engeller-list .kutu').length,
    specials: document.querySelectorAll('#ozel-list .kutu').length,
    boosters: document.querySelectorAll('#jokerler-tablo .ozellik').length,
    sweets: document.querySelectorAll('#tatlilar-tablo .tatli-kart').length,
    navLinks: document.querySelectorAll('nav.ust a').length
  }));

  /* yatay taşma (mobil) */
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: require('os').tmpdir() + '/bc-katalog-top.png' });

  console.log(JSON.stringify({ broken, errors, zoomOpen, zoomClosed, counts, overflow }, null, 1));
  await browser.close();
  process.exit(broken.length || errors.length || !zoomOpen || !zoomClosed || overflow > 1 ? 1 : 0);
})();
