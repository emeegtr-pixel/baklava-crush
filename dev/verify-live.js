const https = require('https');
function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, body: d }));
    }).on('error', reject);
  });
}
(async () => {
  const h = await get('https://www.baklavacrush.com/');
  console.log('index.html HTTP', h.status);
  console.log('  welcome-decor:', h.body.includes('welcome-decor'));
  console.log('  is-waiting:  ', h.body.includes('is-waiting'));
  console.log('  logo-384:    ', h.body.includes('logo-384.png'));
  console.log('  ws-spinner:  ', h.body.includes('ws-spinner'));
  console.log('  tagline:     ', h.body.includes('Sarayın Büyülü Lezzetleri'));

  const c = await get('https://www.baklavacrush.com/css/style.css');
  console.log('style.css HTTP', c.status);
  console.log('  wcLogoIn:    ', c.body.includes('wcLogoIn'));
  console.log('  wcShine:     ', c.body.includes('wcShine'));
  console.log('  wdFloat:     ', c.body.includes('wdFloat'));
  console.log('  reduced-motion:', c.body.includes('prefers-reduced-motion'));

  const g = await get('https://www.baklavacrush.com/js/game.js');
  console.log('game.js HTTP', g.status);
  console.log('  arm():       ', g.body.includes('function arm') || g.body.includes('var arm'));
  console.log('  whenReady:   ', g.body.includes('R.whenReady().then(arm'));

  const l = await get('https://www.baklavacrush.com/assets/brand/logo-384.png');
  console.log('logo-384.png HTTP', l.status, '- ' + Math.round(l.body.length / 1024) + ' KB');
})().catch(e => { console.error(e.message); process.exit(1); });
