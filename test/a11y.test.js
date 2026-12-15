/* ==========================================================================
   test/a11y.test.js — erişilebilirlik sözleşmesi (axe-core)
   --------------------------------------------------------------------------
   App Store ve web için iki temel kural: her düğmenin erişilebilir adı,
   her görselin alternatif metni olmalı. Yerleşim gerektirmeyen kurallar
   seçilir; böylece jsdom'da güvenilir çalışır.
   ========================================================================== */

import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import axe from 'axe-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let dom;

beforeAll(() => {
  /* Sayfanın kendi betiklerini çıkar (ağ/geri çağrı gürültüsü olmasın),
     axe-core'u aynı pencere bağlamında çalıştır. */
  const raw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const html = raw.replace(/<script[\s\S]*?<\/script>/gi, '');
  dom = new JSDOM(html, {
    url: 'https://www.baklavacrush.com/',
    pretendToBeVisual: true,
    runScripts: 'dangerously'
  });
  const el = dom.window.document.createElement('script');
  el.textContent = axe.source;
  dom.window.document.head.appendChild(el);
});

const TEXT_RULES = [
  'button-name',      /* düğme erişilebilir adı */
  'image-alt',        /* görsel alternatif metni */
  'html-has-lang',    /* sayfa dili */
  'label',            /* form etiketi */
  'aria-valid-attr',  /* geçerli ARIA */
  'aria-valid-attr-value',
  'aria-allowed-attr',
  'aria-roles',
  'duplicate-id-aria'
];

describe('erişilebilirlik', () => {
  it('axe-core ciddi/kritik ihlal bulmaz', async () => {
    const w = dom.window;
    expect(typeof w.axe).toBe('object');

    const results = await w.axe.run(w.document, {
      runOnly: { type: 'rule', values: TEXT_RULES }
    });

    const bad = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    const detail = bad.map((v) => `${v.id}: ${v.nodes.length} düğüm`).join(', ');
    expect(bad, detail).toHaveLength(0);
  });

  it('tüm düğmelerin erişilebilir adı var', () => {
    const buttons = [...dom.window.document.querySelectorAll('button')];
    expect(buttons.length).toBeGreaterThan(10);
    for (const b of buttons) {
      const label = (b.getAttribute('aria-label') || b.textContent || '').trim();
      expect(label.length, `adsız düğme: ${b.outerHTML.slice(0, 90)}`).toBeGreaterThan(0);
    }
  });

  it('tüm görsellerin alt metni var', () => {
    const imgs = [...dom.window.document.querySelectorAll('img')];
    for (const img of imgs) {
      expect(img.hasAttribute('alt'), `alt yok: ${img.getAttribute('src')}`).toBe(true);
    }
  });

  it('dokunma hedefleri için viewport ve tema meta etiketleri var', () => {
    const d = dom.window.document;
    const vp = d.querySelector('meta[name="viewport"]');
    expect(vp).toBeTruthy();
    expect(vp.getAttribute('content')).toMatch(/width=device-width/);
    expect(d.documentElement.getAttribute('lang')).toBe('tr');
  });
});
