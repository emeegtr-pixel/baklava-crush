// PNG alfa kanalı denetimi: App Store simgesinde alfa OLMAMALI.
const fs = require('fs');

function pngInfo(file) {
  const b = fs.readFileSync(file);
  const sig = b.slice(0, 8).toString('hex');
  if (sig !== '89504e470d0a1a0a') return { file, error: 'PNG değil' };

  // IHDR: ilk chunk
  const width = b.readUInt32BE(16);
  const height = b.readUInt32BE(20);
  const bitDepth = b[24];
  const colorType = b[25];  // 0=gri, 2=RGB, 3=palet, 4=gr+alfa, 6=RGBA

  let alphaChunk = false;
  let off = 8;
  while (off < b.length - 8) {
    const len = b.readUInt32BE(off);
    const type = b.slice(off + 4, off + 8).toString('ascii');
    if (type === 'tRNS') alphaChunk = true;
    if (type === 'IEND') break;
    off += 12 + len;
  }

  const hasAlpha = colorType === 4 || colorType === 6 || alphaChunk;
  return {
    file: file.replace(/.*[\\/]/, ''),
    size: width + 'x' + height,
    colorType,
    colorTypeName: { 0: 'gray', 2: 'RGB', 3: 'palette', 4: 'gray+alpha', 6: 'RGBA' }[colorType],
    hasAlpha,
    bitDepth
  };
}

const files = process.argv.slice(2);
let fail = false;
for (const f of files) {
  if (!fs.existsSync(f)) { console.log('YOK      ' + f); continue; }
  const i = pngInfo(f);
  if (i.error) { console.log('HATA     ' + i.file + ': ' + i.error); fail = true; continue; }
  const isIcon = /AppIcon/.test(f);
  const verdict = isIcon ? (i.hasAlpha ? 'ALFA VAR — SORUN!' : 'alfasız ✓') : (i.hasAlpha ? 'alfa var (uygun)' : 'alfa yok');
  if (isIcon && i.hasAlpha) fail = true;
  console.log(`${i.size.padEnd(11)} ${String(i.colorTypeName).padEnd(12)} ${verdict.padEnd(18)} ${i.file}`);
}
process.exit(fail ? 1 : 0);
