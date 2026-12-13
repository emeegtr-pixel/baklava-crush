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
  console.log('  tatli baklava:', h.body.includes('sweets/baklava.png'));
  console.log('  tatli kunefe:', h.body.includes('sweets/kunefe.png'));
  console.log('  tatli tulumba:', h.body.includes('sweets/tulumba.png'));
  console.log('  eski sembol kaldi:', h.body.includes('&#10022;'));

  const c = await get('https://www.baklavacrush.com/css/style.css');
  console.log('style.css HTTP', c.status);
  console.log('  wcHalo:', c.body.includes('wcHalo'));
  console.log('  .wd img:', c.body.includes('.wd img'));
  console.log('  mobil uyum:', c.body.includes('max-width: 380px'));

  const g = await get('https://www.baklavacrush.com/js/game.js');
  console.log('game.js HTTP', g.status);
  const sessionOk = g.body.indexOf('sessionStorage.getItem') > 0;
  const kbOk = g.body.indexOf("e.key === 'Enter'") > 0;
  console.log('  sessionStorage:', sessionOk);
  console.log('  klavye Enter:', kbOk);

  const s = await get('https://www.baklavacrush.com/assets/sweets/baklava.png');
  console.log('baklava.png HTTP', s.status, '- ' + Math.round(s.body.length / 1024) + ' KB');
})().catch(e => { console.error(e.message); process.exit(1); });
