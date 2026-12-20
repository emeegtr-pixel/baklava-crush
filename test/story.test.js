import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { loadGame, ROOT } from './load-game.js';

const { D } = loadGame();

describe('Hikâye: Sarayın Büyülü Lezzetleri', () => {
  it('on perdenin her biri bir diyara bağlı ve eksiksiz', () => {
    const S = D.story;
    expect(S).toBeTruthy();
    expect(S.chapters).toHaveLength(10);
    expect(S.prologue.length).toBeGreaterThanOrEqual(3);
    expect(S.characters.length).toBeGreaterThanOrEqual(4);
    D.regions.forEach((r, i) => {
      const ch = S.chapters[i];
      expect(ch.index).toBe(r.index);
      expect(r.from).toBeGreaterThanOrEqual(1);
      expect(r.to).toBeLessThanOrEqual(500);
      expect(ch.title.length, `bölüm ${ch.index} başlık`).toBeGreaterThan(5);
      for (const k of ['text', 'closing', 'quote']) {
        expect(String(ch[k]).length, `bölüm ${ch.index} ${k}`).toBeGreaterThan(12);
      }
      expect(r.storyTitle).toBe(ch.title);
      expect(r.story).toBe(ch.text);
      expect(r.closing).toBe(ch.closing);
      expect(r.quote).toBe(ch.quote);
    });
    const titles = new Set(S.chapters.map((c) => c.title));
    expect(titles.size).toBe(10);
  });

  it('her diyarın sınırları örtüşmeden 1–500 aralığını kapsar', () => {
    let next = 1;
    for (const r of D.regions) {
      expect(r.from).toBe(next);
      next = r.to + 1;
    }
    expect(next).toBe(501);
  });

  it('Hikâye Defteri ve diyar parşömeni js/story.js + index.html + service worker içinde bağlı', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('id="storyBtn"');
    expect(html.indexOf('js/meta.js')).toBeLessThan(html.indexOf('js/story.js'));
    expect(html.indexOf('js/story.js')).toBeLessThan(html.indexOf('js/game.js'));
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    expect(sw).toContain("'./js/story.js'");
    const storyCode = fs.readFileSync(path.join(ROOT, 'js', 'story.js'), 'utf8');
    for (const fn of ['openPrologue', 'openChapter', 'openClosing', 'openJournal']) {
      expect(storyCode).toContain(fn);
    }
  });
});
