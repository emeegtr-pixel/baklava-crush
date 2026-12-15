/* ==========================================================================
   test/ux.test.js — oyuncu deneyimi sözleşmeleri
   --------------------------------------------------------------------------
   Bunlar "motor doğru mu" değil, "oyuncu anlıyor mu" testleridir:
     • Her engel türü için tanıtım metni var mı?
     • Tanıtım bir kez gösterilir, ikinci bölümde tekrar etmez mi?
     • Bölüm adları her dünyada benzersiz ve temayla uyumlu mu?
     • Ekran okuyucu duyurusu (sr-live) altyapısı yerinde mi?
   ========================================================================== */

import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame } from './load-game.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let D, gameSrc;

beforeAll(() => {
  ({ D } = loadGame());
  gameSrc = fs.readFileSync(path.join(ROOT, 'js', 'game.js'), 'utf8');
});

describe('yeni hedef tanıtımı', () => {
  it('her engel türü için başlık, açıklama ve ipucu var', () => {
    /* GOAL_TEACH bloğunu kaynaktan oku: tarayıcı betiği olduğu için
       doğrudan çalıştırmıyoruz, sözleşmeyi metinden doğruluyoruz. */
    const start = gameSrc.indexOf('var GOAL_TEACH = {');
    const end = gameSrc.indexOf('function teachNewGoal');
    expect(start).toBeGreaterThan(0);
    const block = gameSrc.slice(start, end);

    ['jelly', 'chain', 'caramel', 'rock', 'ingredient'].forEach((kind) => {
      expect(block, `${kind} tanıtımı yok`).toContain(kind);
    });

    /* her tanıtımda icon + title + what + how alanları olmalı */
    ['icon:', 'title:', 'what:', 'how:'].forEach((field) => {
      const count = (block.match(new RegExp(field, 'g')) || []).length;
      expect(count, `${field} alanı eksik tanıtım`).toBeGreaterThanOrEqual(5);
    });

    /* açıklamalar kısa ama boş değil */
    const hows = [...block.matchAll(/how: '([^']+)'/g)].map((m) => m[1]);
    expect(hows.length).toBe(5);
    hows.forEach((h) => {
      expect(h.length).toBeGreaterThan(20);
      expect(h.length).toBeLessThan(120);
    });
  });

  it('tanıtım "bir kez gösterilir" mantığına sahip', () => {
    expect(gameSrc).toContain('s.taught');
    expect(gameSrc).toContain('if (t === \'score\' || s.taught[t]');
  });

  it('tanıtım kayda yazılır (cihaz değişince tekrar etmez)', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
    const saveSrc = fs.readFileSync(path.join(ROOT, 'js', 'save.js'), 'utf8');
    expect(appSrc).toContain('taught: s.taught');
    expect(saveSrc).toContain('taught: s.taught');
    expect(saveSrc).toContain('maxMap(older.taught, newer.taught)');
  });

  it('tanıtım ikonları SVG (glif değil — bazı cihazlarda boş kutu çiziyordu)', () => {
    const start = gameSrc.indexOf('var GOAL_TEACH = {');
    const block = gameSrc.slice(start, start + 6000);
    const icons = [...block.matchAll(/icon: '([^']*)'/g)].map((m) => m[1]);
    expect(icons.length).toBe(5);
    icons.forEach((i) => expect(i.startsWith('<svg')).toBe(true));
  });
});

describe('bölüm adları', () => {
  it('her dünyada 20 bölüm birbirinden farklı ad taşır', () => {
    for (const r of D.regions) {
      const names = new Set();
      for (let n = r.from; n < r.from + 20 && n <= D.maxLevel; n++) {
        names.add(D.generateLevel(n).name.replace(' · Kurukafa', ''));
      }
      expect(names.size, `${r.name}: tekrar eden ad`).toBe(20);
    }
  });

  it('adlar dünyanın tatlı temasıyla uyumlu', () => {
    /* Her dünyanın adları kendi temasından en az bir kelime içermeli.
       (Kaba ama etkili: dünya adının ilk kelimesi ya da tema sözlüğü) */
    const THEME = {
      bahce: ['Gül', 'Bahçe', 'Çeşme', 'Köşk', 'Saray', 'Lale', 'Servi', 'Havuz', 'Kapı',
        'Sofa', 'Tarh', 'Yolu', 'Kameriye', 'Selsebil', 'Hasbahçe', 'Nar', 'Avlu', 'Fıskıye', 'Bülbül'],
      baklava: ['Baklava', 'Fıstık', 'Şerbet', 'Tepsi', 'Ceviz', 'Antep', 'Börek', 'Değirmen',
        'Kule', 'Han', 'Pazar', 'Usta', 'Sandık', 'Kuyu', 'Gül', 'Suyu', 'Tekne', 'Kervan', 'Sofra', 'Ambar'],
      kunefe: ['Künefe', 'Kadayıf', 'Peynir', 'Tel', 'Tepsi', 'Fıstık', 'Şerbet', 'Bakır',
        'Köz', 'Sıcak', 'Değirmen', 'Sera', 'Kervan', 'Köprü', 'Kule', 'Çardak'],
      serbet: ['Şerbet', 'Tulumba', 'Helva', 'Kestane', 'Revani', 'Şeker', 'Bakır', 'Tatlı',
        'Sini', 'Kazan', 'Pazar', 'Ambar', 'Çeşme', 'Kervan', 'Han', 'Sokağı', 'Çarşı',
        'Dükkân', 'Tezgâh', 'Kaldırım'],
      lokum: ['Lokum', 'Helva', 'Şeker', 'Sakız', 'Badem', 'Gül', 'Meyve', 'Kestane', 'Nar',
        'Saray', 'Köşk', 'Kule', 'Bahçe', 'Oda', 'Sofa', 'Han', 'Fıskiye', 'Kervan', 'Ada', 'Renkli'],
      sofra: ['Sofra', 'Ziyafet', 'Mutfak', 'Kahve', 'Şerbet', 'Sini', 'Tepsi', 'Aşçı',
        'Şölen', 'Han', 'Kule', 'Salon', 'Misafir', 'Ocağı', 'Avlu', 'Altın', 'Saray'],
      istanbul: ['Boğaz', 'Yalı', 'Kule', 'Galata', 'Sultanahmet', 'Çırağan', 'Kız', 'Mısır',
        'Köprü', 'Vapur', 'İskele', 'Pazar', 'Çamlıca', 'Sarnıç', 'Sahil', 'Ada', 'Rıhtım',
        'Fener', 'Kayık'],
      sekerleme: ['Şeker', 'Lolipop', 'Pamuk', 'Karamel', 'Marshmallow', 'Çikolata', 'Jöle',
        'Kraker', 'Nuga', 'Badem', 'Meyve', 'Vadi', 'Tünel', 'Köprü', 'Bulut', 'Ada',
        'Değirmen', 'Rüzgâr', 'Tatlı', 'Kule'],
      harem: ['Harem', 'Lale', 'Çini', 'Gül', 'İnci', 'Sedef', 'Mum', 'İpek', 'Sultan',
        'Hamam', 'Mermer', 'Kameriye', 'Sofa', 'Kule', 'Bahçe', 'Oda', 'Yolu'],
      ulusaray: ['Saray', 'Taht', 'Altın', 'Ziyafet', 'Divan', 'Hazine', 'Sultan', 'Saltanat',
        'Kubbe', 'Zafer', 'Merdiven', 'Kapı', 'Teras', 'Sofa', 'Kule', 'Büyük']
    };
    for (const r of D.regions) {
      const words = THEME[r.key];
      expect(Array.isArray(words), `${r.key} için tema sözlüğü yok`).toBe(true);
      for (let n = r.from; n < r.from + 20 && n <= D.maxLevel; n++) {
        const name = D.generateLevel(n).name;
        if (name === 'Son Ziyafet') continue;
        const lower = name.toLocaleLowerCase('tr');
        const ok = words.some((w) => lower.indexOf(w.toLocaleLowerCase('tr')) !== -1);
        expect(ok, `${r.key} bölüm ${n}: "${name}" temasız`).toBe(true);
      }
    }
  });
});

describe('erişilebilirlik altyapısı', () => {
  it('ekran okuyucu duyuru bölgesi ve yardımcısı var', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const appSrc = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
    const css = fs.readFileSync(path.join(ROOT, 'css', 'style.css'), 'utf8');

    expect(html).toContain('id="srStatus"');
    expect(html).toMatch(/id="srStatus"[^>]*aria-live="polite"/);
    expect(appSrc).toContain('A.announce = function');
    expect(css).toContain('.sr-only');
  });

  it('puan çubuğu ilerleme çubuğu olarak işaretli ve güncelleniyor', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const appSrc = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="0"');
    expect(appSrc).toContain("setAttribute('aria-valuenow'");
  });

  it('klavye ile tahta oynanabiliyor (ok tuşları + Enter)', () => {
    expect(gameSrc).toContain('ArrowUp');
    expect(gameSrc).toContain("e.key === 'Enter'");
  });
});
