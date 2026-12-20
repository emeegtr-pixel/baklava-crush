/* ==========================================================================
   Baklava Crush — Bölüm 1 eğitimi (js/tutorial.js)
   --------------------------------------------------------------------------
   İlk açılışta 1. bölüm adım adım öğretir. Tahta sabittir (data.js →
   TUTORIAL_GRID). Koç kartı tahtanın üstünde üç hedefi gösterir:

     1) Eşleştir        — ışıldayan iki tatlıyı kaydır (üçlü ya da dörtlü).
     2) Dörtlü Yap      — dörtlü sıra Şerbet Fıskiyesi doğurur.
     3) Özel Tatlıyı Kullan — ışıldayan özel tatlıyı bir eşleşmeye sok.

   Her adımda iki karo altın halkayla işaretlenir (`.tut-hint`). Oyuncu
   işaretli hamleyi yapmak zorunda değildir: hangi geçerli hamleyi yaparsa
   yapsın ilerleme sayılır (ör. ilk hamlede dörtlü yaparsa 2. hedef de
   birlikte tamamlanır). Gerekirse tahtada dörtlü kuracak bir hamle
   "ekilir" (plantSpecialMove) ki oyuncu asla çıkmazda kalmasın.
   Eğitim "Atla" ile geçilebilir; bir kez bitince (ya da bölüm kazanılınca)
   A.state.tutorialDone = true olarak kaydedilir ve bir daha gösterilmez.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  if (!A) return;

  var Tutorial = {};
  var active = false;
  var flags = { matched: false, specialMade: false, specialUsed: false, specialKind: null };
  var card = null, stepEl = null, titleEl = null, textEl = null, icoEl = null;
  var hintEls = [];
  var timer = null;

  var SPECIALS = {
    row: { name: 'Şerbet Fıskiyesi', effect: 'şerbet satırı siler!' },
    col: { name: 'Şerbet Fıskiyesi', effect: 'şerbet sütununu siler!' },
    burst: { name: 'Közde Künefe', effect: 'çevresindeki 3×3 alanı patlatır!' },
    square: { name: 'Kare Baklava', effect: '5×5 alanı süpürür!' },
    color: { name: 'Altın Tepsi', effect: 'değiştiğin tatlının türünü temizler!' }
  };

  var STEP_UI = {
    1: { ico: 'sparkle', title: 'Eşleştir', text: 'Aynı tatlıdan üçünü yan yana getir. Işıldayan iki tatlıya dokun ya da birini diğerine kaydır.' },
    2: { ico: 'fire', title: 'Dörtlü Yap', text: 'Işıldayan iki tatlıyı kaydır: dörtlü sıra Şerbet Fıskiyesi doğurur; tüm satırı süpürür!' },
    3: { ico: 'star', title: 'Özel Tatlıyı Kullan', text: '' }
  };

  function ui(name) {
    var U = global.BaklavaUI;
    return U && U.has(name) ? U.icon(name) : '';
  }
  function board() { return A.state.board; }

  /* ------------------------------------------------------------- koç kartı */
  function ensureDom() {
    if (card) return;
    card = A.$('tutorialCard');
    if (!card) return;
    stepEl = A.$('tutStep');
    titleEl = A.$('tutTitle');
    textEl = A.$('tutText');
    icoEl = A.$('tutIco');
    var skip = A.$('tutSkip');
    if (skip) skip.addEventListener('click', function () { A.Sound.click(); Tutorial.skip(); });
    /* kart ekranın üstüne binmesin: tahtanın hemen üstüne, akışın içine taşı */
    var col = document.querySelector('.board-column');
    if (col && card.parentNode !== col) col.insertBefore(card, col.firstChild);
  }

  function setOn(on) {
    document.body.classList.toggle('tut-on', !!on);
  }

  function showCard(step) {
    ensureDom();
    if (!card) return;
    var u = STEP_UI[step] || STEP_UI[1];
    if (stepEl) stepEl.textContent = step + ' / 3';
    if (titleEl) titleEl.textContent = u.title;
    if (textEl) {
      if (step === 3) {
        var sp = SPECIALS[flags.specialKind] || SPECIALS.row;
        textEl.textContent = 'Işıldayan ' + sp.name + ' tatlısını yandaki bir tatlıyla değiştir; ' + sp.effect;
      } else textEl.textContent = u.text;
    }
    if (icoEl) icoEl.innerHTML = ui(u.ico);
    card.dataset.step = String(step);
    var changed = card.hidden || card.dataset.shown !== String(step);
    card.hidden = false;
    if (changed) {
      card.dataset.shown = String(step);
      card.classList.remove('pop');
      void card.offsetWidth;
      card.classList.add('pop');
    }
  }
  function hideCard() {
    if (!card) return;
    card.hidden = true;
    card.dataset.shown = '';
  }

  /* -------------------------------------------------------- tahta ipucu */
  function clearHints() {
    for (var i = 0; i < hintEls.length; i++) hintEls[i].classList.remove('tut-hint');
    hintEls.length = 0;
  }
  function highlight(move) {
    clearHints();
    if (!move || !move.length) return;
    var b = board();
    if (!b) return;
    for (var i = 0; i < move.length; i++) {
      var cell = b.at(move[i].r, move[i].c);
      if (!cell) continue;
      var el = A.tiles && A.tiles[cell.id];
      if (el) { el.classList.add('tut-hint'); hintEls.push(el); }
    }
  }

  /* ----------------------------------------------------- hamle çözümleme */
  function typeGrid(b) {
    var g = [];
    for (var r = 0; r < b.rows; r++) {
      var row = [];
      for (var c = 0; c < b.cols; c++) {
        var cell = b.grid[r][c];
        row.push(cell && cell.type >= 0 ? cell.type : -1);
      }
      g.push(row);
    }
    return g;
  }

  /* a<->b takası bir özel tatlı (4'lü sıra/sütun, 5'li ya da 2×2 kare) doğurur mu? */
  function specialFound(types, rows, cols, a, b) {
    var t = types[a.r][a.c]; types[a.r][a.c] = types[b.r][b.c]; types[b.r][b.c] = t;
    var hit = false, pts = [a, b], i;
    for (i = 0; i < 2 && !hit; i++) {
      var r = pts[i].r, c = pts[i].c, v = types[r][c];
      if (v < 0) continue;
      var l = c, rr = c;
      while (l > 0 && types[r][l - 1] === v) l--;
      while (rr < cols - 1 && types[r][rr + 1] === v) rr++;
      if (rr - l + 1 >= 4) { hit = true; break; }
      var u = r, d = r;
      while (u > 0 && types[u - 1][c] === v) u--;
      while (d < rows - 1 && types[d + 1][c] === v) d++;
      if (d - u + 1 >= 4) { hit = true; break; }
      for (var dr = -1; dr <= 0 && !hit; dr++) {
        for (var dc = -1; dc <= 0 && !hit; dc++) {
          var r0 = r + dr, c0 = c + dc;
          if (r0 < 0 || c0 < 0 || r0 + 1 >= rows || c0 + 1 >= cols) continue;
          var x = types[r0][c0];
          if (x >= 0 && types[r0][c0 + 1] === x && types[r0 + 1][c0] === x && types[r0 + 1][c0 + 1] === x) hit = true;
        }
      }
    }
    t = types[a.r][a.c]; types[a.r][a.c] = types[b.r][b.c]; types[b.r][b.c] = t;
    return hit;
  }

  function isSpecialMove(b, a, d) {
    if (!b.canSwap(a, d)) return false;
    return specialFound(typeGrid(b), b.rows, b.cols, a, d);
  }

  function movesOf(b) {
    var out = [], dirs = [[0, 1], [1, 0]];
    for (var r = 0; r < b.rows; r++) {
      for (var c = 0; c < b.cols; c++) {
        for (var di = 0; di < 2; di++) {
          var nr = r + dirs[di][0], nc = c + dirs[di][1];
          if (!b.playable(nr, nc)) continue;
          var a = { r: r, c: c }, e = { r: nr, c: nc };
          if (b.canSwap(a, e)) out.push([a, e]);
        }
      }
    }
    return out;
  }

  function isPlain(b, p) {
    var cell = b.at(p.r, p.c);
    return !!cell && !cell.special && !cell.chain && !cell.fixed && !cell.ingredient;
  }

  /* Dörtlü (özel tatlı) kuracak bir hamle bul; önce tasarlanmış eğitim hamlesi. */
  function findSpecialMove(b) {
    var fixed = [{ r: 3, c: 2 }, { r: 2, c: 2 }];
    if (isPlain(b, fixed[0]) && isPlain(b, fixed[1]) && isSpecialMove(b, fixed[0], fixed[1])) return fixed;
    var ms = movesOf(b);
    for (var i = 0; i < ms.length; i++) {
      var a = ms[i][0], e = ms[i][1];
      if (!isPlain(b, a) || !isPlain(b, e)) continue;
      if (isSpecialMove(b, a, e)) return ms[i];
    }
    return null;
  }

  /* Tahtada dörtlü hamle yoksa bir tane "ek": satır r'de T T U T kur, U'nun
     üstündeki/altındaki T ile değişince dörtlü olsun. Eşleşme doğmaz. */
  function plantSpecialMove(b) {
    var types = b.types.slice(), rows = b.rows, cols = b.cols;
    var mutable = function (r, c) {
      var cell = b.at(r, c);
      return !!cell && b.isCandy(cell) && !cell.special && !cell.chain && !cell.ingredient;
    };
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c + 3 < cols; c++) {
        for (var side = -1; side <= 1; side += 2) {
          var nr = r + side;
          if (nr < 0 || nr >= rows) continue;
          for (var ti = 0; ti < types.length; ti++) {
            var T = types[ti];
            var pts = [[r, c], [r, c + 1], [r, c + 2], [r, c + 3], [nr, c + 2]];
            var ok = true;
            for (var p = 0; p < pts.length; p++) if (!mutable(pts[p][0], pts[p][1])) { ok = false; break; }
            if (!ok) continue;
            var left = c > 0 ? b.at(r, c - 1) : null, right = c + 4 < cols ? b.at(r, c + 4) : null;
            if (left && b.isCandy(left) && left.type === T) continue;
            if (right && b.isCandy(right) && right.type === T) continue;
            var U = types[(ti + 1) % types.length];
            var old = pts.map(function (pt) { return b.at(pt[0], pt[1]).type; });
            var setType = function (pr, pc, v) { b.at(pr, pc).type = v; };
            setType(r, c, T); setType(r, c + 1, T); setType(r, c + 2, U); setType(r, c + 3, T); setType(nr, c + 2, T);
            var good = !b.hasMatch() && isSpecialMove(b, { r: r, c: c + 2 }, { r: nr, c: c + 2 });
            if (good) {
              pts.forEach(function (pt) { var cell = b.at(pt[0], pt[1]); A.refreshTile(cell.id, cell); });
              return [{ r: r, c: c + 2 }, { r: nr, c: c + 2 }];
            }
            pts.forEach(function (pt, idx) { b.at(pt[0], pt[1]).type = old[idx]; });
          }
        }
      }
    }
    return null;
  }

  /* Tahtadaki özel tatlıyı bir eşleşmeye sokacak hamle. */
  function findSpecialUseMove(b) {
    var dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (var r = 0; r < b.rows; r++) {
      for (var c = 0; c < b.cols; c++) {
        var cell = b.at(r, c);
        if (!cell || !cell.special || cell.fixed || cell.chain) continue;
        var sp = { r: r, c: c };
        for (var i = 0; i < dirs.length; i++) {
          var nr = r + dirs[i][0], nc = c + dirs[i][1];
          if (!b.playable(nr, nc)) continue;
          var oc = b.at(nr, nc);
          if (!oc || oc.fixed || oc.chain || oc.ingredient) continue;
          var npos = { r: nr, c: nc };
          if (cell.special === 'color') return [sp, npos];
          if (!b.canSwap(sp, npos)) continue;
          b.swap(sp, npos);
          var ok = false;
          if (b.hasMatch()) {
            var runs = b.runs();
            for (var k2 = 0; k2 < runs.length && !ok; k2++) {
              for (var j = 0; j < runs[k2].cells.length; j++) {
                if (runs[k2].cells[j].r === npos.r && runs[k2].cells[j].c === npos.c) { ok = true; break; }
              }
            }
            if (!ok) {
              var sqs = b.squares();
              for (var s2 = 0; s2 < sqs.length && !ok; s2++) {
                for (var j2 = 0; j2 < sqs[s2].cells.length; j2++) {
                  if (sqs[s2].cells[j2].r === npos.r && sqs[s2].cells[j2].c === npos.c) { ok = true; break; }
                }
              }
            }
          }
          b.swap(sp, npos);
          if (ok) return [sp, npos];
        }
      }
    }
    return null;
  }

  /* ------------------------------------------------------------ akış */
  function currentStep() {
    if (!flags.matched) return 1;
    if (!flags.specialMade) return 2;
    if (!flags.specialUsed) return 3;
    return 0;
  }

  function finish(skipped) {
    if (!active) return;
    active = false;
    clearTimeout(timer);
    clearHints();
    hideCard();
    setOn(false);
    A.state.tutorialDone = true;
    A.save();
    if (skipped) {
      A.toast('Eğitim atlandı. İyi eğlenceler!', 1800);
    } else {
      A.toast('Eğitim tamamlandı! Artık bir Tatlı Ustası\'sın.', 2200);
      A.announce('Eğitim tamamlandı.');
      A.Sound.reward();
      if (A.Nida && A.Nida.say) A.Nida.say('reward');
      if (global.BaklavaFX && A.state.board) {
        global.BaklavaFX.bless(Math.floor(A.state.board.rows / 2), Math.floor(A.state.board.cols / 2), 0);
      }
    }
    if (A.hint) A.hint();
  }

  function scheduleRefresh() {
    clearTimeout(timer);
    var tries = 0;
    var tick = function () {
      var s = A.state;
      if (!active) return;
      if (s.busy && tries++ < 90) { timer = setTimeout(tick, 110); return; }
      Tutorial.refresh();
    };
    timer = setTimeout(tick, 240);
  }

  Tutorial.active = function () { return active; };
  Tutorial.flags = function () { return flags; };

  /* Bölüm başında çağrılır (A.startLevel). Eğitim değilse kartı kapatır. */
  Tutorial.start = function (cfg) {
    var s = A.state;
    clearTimeout(timer);
    flags = { matched: false, specialMade: false, specialUsed: false, specialKind: null };
    clearHints();
    active = !!(cfg && cfg.tutorial && s.level === 1 && !s.tutorialDone && !cfg.challenge && !cfg.bonus && !s.ended);
    setOn(active);
    if (!active) { hideCard(); return; }
    ensureDom();
    showCard(1);
    /* karo DOM'u yerleşsin, sonra ipucunu yak */
    timer = setTimeout(function () { if (active) Tutorial.refresh(); }, 90);
  };

  /* resolveLoop her adımda çağırır: 'match' · 'special' (yeni özel doğdu) · 'use' (özel kullanıldı) */
  Tutorial.note = function (kind, payload) {
    if (!active) return;
    if (kind === 'match') {
      flags.matched = true;
    } else if (kind === 'special') {
      flags.matched = true;
      flags.specialMade = true;
      if (payload && payload.length && payload[0].special) flags.specialKind = payload[0].special;
    } else if (kind === 'use') {
      flags.matched = true;
      flags.specialMade = true;
      flags.specialUsed = true;
    }
    scheduleRefresh();
  };

  /* Oyuncu hamle yapmaya hazır olduğunda kartı ve ipucunu tazele. */
  Tutorial.refresh = function () {
    var s = A.state;
    if (!active) { clearHints(); hideCard(); return; }
    if (s.ended || s.view !== 'game' || !s.board) { clearHints(); hideCard(); return; }
    var b = s.board;
    var step = currentStep();
    if (step === 0) { finish(false); return; }
    var move = null;
    if (step === 1) {
      move = findSpecialMove(b) || b.findHint();
    } else if (step === 2) {
      move = findSpecialMove(b) || plantSpecialMove(b);
      if (!move) { flags.matched = true; flags.specialMade = true; flags.specialUsed = true; finish(false); return; }
    } else {
      move = findSpecialUseMove(b);
      if (!move) { flags.specialUsed = true; finish(false); return; }
    }
    showCard(step);
    highlight(move);
  };

  Tutorial.skip = function () { finish(true); };

  /* Bölüm kazanılınca: eğitim tamamlanmış sayılır (bir daha çıkmasın). */
  Tutorial.onLevelEnd = function () {
    if (!active) return;
    active = false;
    clearTimeout(timer);
    clearHints();
    hideCard();
    setOn(false);
    A.state.tutorialDone = true;
    A.save();
  };

  /* Geri al / karıştır sonrası: tahtada özel tatlı kalmadıysa hedefleri geri sar. */
  Tutorial.recompute = function () {
    if (!active) return;
    var b = A.state.board;
    if (!b) return;
    var has = false;
    for (var r = 0; r < b.rows && !has; r++) {
      for (var c = 0; c < b.cols; c++) {
        var cell = b.grid[r][c];
        if (cell && cell.special) { has = true; break; }
      }
    }
    if (!has) { flags.specialMade = false; flags.specialUsed = false; }
    scheduleRefresh();
  };

  global.BaklavaTutorial = Tutorial;
  A.Tutorial = Tutorial;
})(window);
