/* ==========================================================================
   test/load-game.js — tarayıcı betiklerini Node testine yükler
   --------------------------------------------------------------------------
   Oyun dosyaları IIFE'dir ve `window` bekler. jsdom ortamında `window`
   global olduğu için betikleri sırayla değerlendirmek yeterlidir; böylece
   kaynak koda test için hiçbir kanca eklenmez.
   ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');

/* Bağımlılık sırası index.html ile aynı olmalı (data → board). */
const FILES = ['js/data.js', 'js/board.js'];

export function loadGame() {
  for (const rel of FILES) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    new Function('window', 'document', code)(window, window.document);
  }
  return { D: window.BaklavaData, Board: window.BaklavaBoard };
}
