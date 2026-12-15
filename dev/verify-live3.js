const https = require('https');
function get(u) {
  return new Promise((ok, no) => {
    https.get(u, r => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => ok({ status: r.statusCode, body: d }));
    }).on('error', no);
  });
}
(async () => {
  const h = await get('https://www.baklavacrush.com/');
  console.log('index.html HTTP', h.status);
  console.log('  h1 baslik KALDIRILDI:', !h.body.includes('welcome-title'));
  console.log('  4 tatli:', (h.body.match(/sweets\/\w+\.png/g) || []).length);
  console.log('  logo-384:', h.body.includes('logo-384.png'));

  const c = await get('https://www.baklavacrush.com/css/style.css');
  console.log('style.css HTTP', c.status);
  console.log('  buyuk logo (66vw):', c.body.includes('clamp(200px, 66vw, 330px)'));
  console.log('  baslik stili yok:', !c.body.includes('.welcome-title'));
  console.log('  sadece 4 tatli:', !c.body.includes('.wd-5'));
})().catch(e => { console.error(e.message); process.exit(1); });
