/* ==========================================================================
   Baklava Crush — oyun akışı
   Bölüm kurulumu, hamleler, hedefler, jokerler, kazanma/kaybetme, can ekonomisi.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  var D = A.D;
  var R = A.R;
  var Ads = global.BaklavaAds;

  var hintTimer = null;
  var hintTiles = [];
  var kbCursor = null;
  var tickTimer = null;
  var pendingBooster = null;   /* kahve için ilk seçim */
  var drag = null;

  function key(r, c) { return r + ',' + c; }
  function adjacent(a, b) { return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1; }

  /* Menü düğmeleri ve satırları için Phosphor simgesi (js/ui-icons.js) */
  function btnIc(name) {
    var UI = global.BaklavaUI;
    return UI && UI.has(name) ? '<span class="btn-ic" aria-hidden="true">' + UI.icon(name) + '</span>' : '';
  }
  function ic(name) {
    var UI = global.BaklavaUI;
    return UI && UI.has(name) ? UI.icon(name) : '';
  }

  /* Şenlik çarpanı: ilk 20 bölümde kazanılan puanlar katsayıyla büyür
     (data.js → scoreBoost). Bonus ve günlük meydan okuma bölümleri hariç. */
  function scoreBoostFor(s) {
    if (!D.scoreBoost || !s) return 1;
    if (s.cfg && (s.cfg.bonus || s.cfg.challenge)) return 1;
    var b = s.cfg && s.cfg.boost;
    return b > 1 ? b : 1;
  }

  /* ---------------------------------------------- başlangıç jokeri, geri al */
  var undoSnap = null;
  var UNDO_COST = 20, SHUFFLE_COST = 30;

  /* Seviye penceresinde seçilen başlangıç jokeri: 1 adet harcanır, tahtaya
     özel tatlı yerleşir (kahve türleri ekstra hamle verir). */
  function applyStartBooster(s) {
    var id = s.startBooster;
    s.startBooster = null;
    if (!id || !s.board) return;
    if ((s.inventory[id] || 0) <= 0) return;
    var b = D.boosters.filter(function (x) { return x.id === id; })[0];
    if (!b) return;
    s.inventory[id]--;
    if (id === 'kahve') { s.moves += 3; }
    else if (id === 'kahve5') { s.moves += 5; }
    else {
      var special = id === 'merdane' ? 'row' : id === 'serbet' ? 'col' : id === 'havan' ? 'burst' : id === 'tepsi' ? 'color' : null;
      if (special) {
        var cells = [];
        for (var r = 0; r < s.board.rows; r++) {
          for (var c = 0; c < s.board.cols; c++) {
            var cell = s.board.grid[r][c];
            if (cell && s.board.isCandy(cell) && !cell.special && !cell.chain) cells.push(cell);
          }
        }
        if (cells.length) {
          var pick = cells[Math.floor(cells.length / 2)];
          pick.special = special;
        }
      }
    }
    s.startBoosterNote = b.short;
  }

  function captureUndo() {
    var s = A.state;
    if (!s.board) return null;
    return {
      grid: JSON.stringify(s.board.grid),
      jellyMap: s.board.jellyMap ? JSON.stringify(s.board.jellyMap) : null,
      goals: JSON.stringify(s.board.goals),
      caramelLeft: s.board.caramelLeft,
      score: s.score,
      moves: s.moves,
      ingredientsLeft: s.ingredientsLeft
    };
  }

  function doUndo() {
    var s = A.state;
    if (s.busy || s.ended || !s.board) return;
    if (!undoSnap) { A.toast('Geri alınacak hamle yok.', 1500); return; }
    if (!A.spendCoins(UNDO_COST)) { A.toast('Yeterli altın yok.', 1500); return; }
    s.board.grid = JSON.parse(undoSnap.grid);
    s.board.jellyMap = undoSnap.jellyMap ? JSON.parse(undoSnap.jellyMap) : undefined;
    s.board.goals = JSON.parse(undoSnap.goals);
    if (typeof undoSnap.caramelLeft === 'number') s.board.caramelLeft = undoSnap.caramelLeft;
    s.score = undoSnap.score;
    s.moves = undoSnap.moves;
    s.ingredientsLeft = undoSnap.ingredientsLeft;
    /* geri al: ateş ve yıldız bildirimleri de geri sarılır */
    s.fever = 0; s.feverMoves = 0; s.feverFresh = false; s._starNotified = 0;
    undoSnap = null;
    A.rebuildTiles();
    A.updateHUD();
    A.renderGoals();
    A.Sound.click();
    A.toast('Hamle geri alındı.', 1400);
    A.save();
    if (global.BaklavaTutorial) global.BaklavaTutorial.recompute();
  }

  function manualShuffle() {
    var s = A.state;
    if (s.busy || s.ended || !s.board) return;
    if (!A.spendCoins(SHUFFLE_COST)) { A.toast('Yeterli altın yok.', 1500); return; }
    s.board.shuffle();
    s.board.recount();
    undoSnap = null;
    A.rebuildTiles();
    A.updateHUD();
    A.renderGoals();
    A.Sound.booster();
    A.toast('Tahta karıştırıldı.', 1400);
    A.save();
    if (global.BaklavaTutorial) global.BaklavaTutorial.recompute();
  }

  function bindExtraTools() {
    var u = A.$('undoBtn');
    if (u) u.addEventListener('click', doUndo);
    var sh = A.$('shuffleBtn');
    if (sh) sh.addEventListener('click', manualShuffle);
  }

  /* ------------------------------------------------------------- jokerler */
  A.state.inventory = A.state.inventory || {};
  A.Ads = global.BaklavaAds;

  function seedInventory() {
    var inv = A.state.inventory;
    if (!Object.keys(inv).length) {
      /* Başlangıç çantası joker tanımından türetilir: `uses` alanı ne
         diyorsa o kadar verilir. Elle yazılan çanta tanımla çelişiyordu
         (kahve 2 yazıyordu, oyuncuya 1 veriliyordu). */
      var start = { merdane: 2 };
      for (var i = 0; i < D.boosters.length; i++) {
        var b = D.boosters[i];
        if (start[b.id] == null) start[b.id] = b.uses || 1;
      }
      A.state.inventory = start;
      A.save();
    }
  }

  /* ------------------------------------------------------------- başlatma */
  A.startLevel = function (n) {    var s = A.state;
    A.regenLives();
    if (s.lives <= 0) { showOutOfLives(n); return; }

    s.gen++;
    s.level = n;
    s.cfg = s.pendingCfg || D.generateLevel(n);
    s.pendingCfg = null;
    s.challenge = !!s.cfg.challenge;
    s.orderHave = 0;
    undoSnap = null;
    s.score = 0;
    s.winBonus = 0;
    s.moves = s.cfg.moves;
    s.timeLeft = s.cfg.seconds || 0;
    s.combo = 0;
    s.busy = false;
    s.selected = null;
    s.boosterMode = null;
    s.ingredientsLeft = s.cfg.goals.ingredient || 0;
    s.ended = false;
    s.startedAt = Date.now();
    s.targetNotified = false;
    s._lastAnnouncedCombo = 0;
    s._starNotified = 0;
    s.fever = 0;
    s.feverMoves = 0;
    s.feverFresh = false;
    s.turnCount = 0;
    s.adMovesUsedFor = -1;

    var types = D.sweetsForLevel(s.cfg);
    s.board = new A.Board(s.cfg, types, s.cfg.seed);
    applyStartBooster(s);

    kbCursor = null;
    pendingBooster = null;
    stopHint();
    clearInterval(tickTimer);

    A.closeModal();
    A.showScreen('game');
    A.setRegionBackdrop(n);
    A.measure();
    A.rebuildTiles();
    A.updateHUD();
    A.renderBoosters();
    A.setQuote();
    A.setComboLabel('');
    A.save();

    if (s.cfg.timed) startTimer();
    startHint();

    teachNewGoal(s.cfg);

    /* Bölüm 1 eğitimi: koç kartı + ışıldayan hamle (js/tutorial.js) */
    if (global.BaklavaTutorial) global.BaklavaTutorial.start(s.cfg);

    /* reklam alanı (yapılandırılmışsa) */
    if (A.Ads) A.Ads.mountSlots(document.getElementById('adSlotGame'));
  };

  /* --------------------------------------------------- yeni hedef tanıtımı
     Her engel/hedef ilk kez karşımıza çıktığında kısa bir kart gösterilir:
       • ne olduğu (tek cümle)
       • nasıl temizleneceği
     Bir kez gösterilir (s.taught içinde saklanır), oyun akışını kesmez:
     kart açıkken oyun beklemez, oyuncu "Anladım" deyip devam eder. */
  var GOAL_TEACH = {
    jelly: {
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none"/><path d="M9 5l3-2 3 2M9 19l3 2 3-2M5 9l-2 3 2 3M19 9l2 3-2 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
      title: 'Buzlu Tatlı',
      what: 'Bazı tatlılar ince buz içinde sunulur; o kare eşleşince buz çözülür.',
      how: 'Kalın buzlu (derin dondurulmuş) kareler iki eşleşme ister.'
    },
    chain: {
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 15l6-6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><rect x="2.8" y="12.6" width="7.4" height="5" rx="2.5" transform="rotate(-45 6.5 15.1)" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13.8" y="6.4" width="7.4" height="5" rx="2.5" transform="rotate(-45 17.5 8.9)" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
      title: 'Zincirli Tatlı',
      what: 'Zincirli tatlı kaydırılamaz; önce eşleştirmen gerek.',
      how: 'Onu bir eşleşmenin içine al, zincir kırılır.'
    },
    caramel: {
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="currentColor" opacity=".85"/><path d="M7 9c2-2 4 2 6 0s3-1 4 0" stroke="#fff" stroke-width="1.5" fill="none" opacity=".7"/></svg>',
      title: 'Karamel',
      what: 'Karamel bloğu taşınmaz; yanında patlayan eşleşme onu kırar.',
      how: 'Karamelin yanında eşleşme kur. Zamanla geri de yayılabilir.'
    },
    rock: {
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4l7.4 4.3v8.6L12 20.6 4.6 16.3V7.7z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 9.6l4 2.4 4-2.4" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>',
      title: 'Kaya Şekeri',
      what: 'Kaya iki vuruş ister: bir kez çatlar, ikincide kırılır.',
      how: 'Kenarındaki ya da altındaki eşleşmeler kayaya vurur.'
    },
    ingredient: {
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c4 0 6.6 3.2 6.6 7.4 0 4.6-3 9.6-6.6 9.6S5.4 15 5.4 10.4C5.4 6.2 8 3 12 3z" fill="currentColor" opacity=".8"/><path d="M8.6 9.6c1.8-1.6 4.8-1.6 6.8 0" stroke="#fff" stroke-width="1.6" fill="none"/></svg>',
      title: 'Kaymak',
      what: 'Kaymak aşağı iner; en alta ulaşınca tepsiye iner.',
      how: 'Altındaki tatlıları temizle. Gerekirse yana kaydır (1 hamle).'
    }
  };

  function teachNewGoal(cfg) {
    var s = A.state;
    if (cfg.bonus || s.ended) return;
    s.taught = s.taught || {};
    var list = cfg.goalList || [];
    var pick = null;
    for (var i = 0; i < list.length; i++) {
      var t = list[i].type;
      if (t === 'score' || s.taught[t] || !GOAL_TEACH[t]) continue;
      pick = t;
      break;
    }
    if (!pick) return;

    /* yalnızca oyuncu bu hedefle İLK kez karşılaşıyorsa */
    s.taught[pick] = true;
    A.save();

    var info = GOAL_TEACH[pick];
    A.openModal(
      '<div class="eyebrow">Yeni Hedef</div>' +
      '<h2>' + info.title + '</h2>' +
      '<div class="teach-icon" aria-hidden="true">' + info.icon + '</div>' +
      '<p class="lede">' + info.what + '</p>' +
      '<p class="teach-how">' + info.how + '</p>' +
      '<div class="actions"><button class="btn wide" id="teachOk">Anladım</button></div>',
      'teach'
    );
    A.bindModal('teachOk', function () {
      A.closeModal();
      A.Sound.click();
    });
  }

  /* Gizli "Sultan Sevgisi" bonus bölümünü başlat */
  A.startBonus = function (after) {
    var s = A.state;
    A.regenLives();
    if (s.lives <= 0) { showOutOfLives(after); return; }

    var cfg = D.generateBonus(after);
    if (!cfg) return;

    s.gen++;
    s.bonusMode = cfg.bonusId;
    s.level = after;
    s.cfg = cfg;
    s.score = 0;
    s.winBonus = 0;
    s.moves = cfg.moves;
    s.timeLeft = 0;
    s.combo = 0;
    s.busy = false;
    s.selected = null;
    s.boosterMode = null;
    s.ingredientsLeft = 0;
    s.ended = false;
    s.startedAt = Date.now();
    s.targetNotified = false;
    s._lastAnnouncedCombo = 0;
    s._starNotified = 0;
    s.fever = 0;
    s.feverMoves = 0;
    s.feverFresh = false;
    s.turnCount = 0;
    s.adMovesUsedFor = -1;

    s.board = new A.Board(cfg, D.sweetsForLevel(cfg), cfg.seed);

    kbCursor = null;
    pendingBooster = null;
    stopHint();
    clearInterval(tickTimer);

    A.closeModal();
    A.showScreen('game');
    A.setRegionBackdrop(after);
    A.measure();
    A.rebuildTiles();
    A.updateHUD();
    A.renderBoosters();
    A.setQuote();
    A.setComboLabel('');
    A.save();
    startHint();
    if (A.Ads) A.Ads.mountSlots(document.getElementById('adSlotGame'));
  };

  function startTimer() {    var s = A.state;
    clearInterval(tickTimer);
    var last = Date.now();
    tickTimer = setInterval(function () {
      if (s.view !== 'game' || s.busy || s.ended) { last = Date.now(); return; }
      var now = Date.now();
      s.timeLeft = Math.max(0, s.timeLeft - (now - last) / 1000);
      last = now;
      A.updateHUD();
      if (s.timeLeft <= 0) {
        clearInterval(tickTimer);
        checkEnd(true);
      }
    }, 250);
  }

  /* ---------------------------------------------------------------- girdi */
  function tileElAt(r, c) {
    var cell = A.state.board && A.state.board.at(r, c);
    return cell ? A.tiles[cell.id] : null;
  }

  function clearSelection() {
    A.state.selected = null;
    var els = A.el.board.querySelectorAll('.tile.selected');
    for (var i = 0; i < els.length; i++) els[i].classList.remove('selected');
  }

  function selectCell(r, c) {
    clearSelection();
    var el = tileElAt(r, c);
    if (!el) return;
    el.classList.add('selected');
    A.state.selected = { r: r, c: c };
  }

  function markCursor(pos) {
    var old = A.el.board.querySelectorAll('.tile.cursor');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('cursor');
    if (!pos) return;
    var el = tileElAt(pos.r, pos.c);
    if (el) el.classList.add('cursor');
  }

  function handleTap(r, c) {
    var s = A.state;
    if (s.busy || !s.board || s.ended || !A.el.overlay.hidden) return;

    /* joker seçiliyse */
    if (s.boosterMode) { applyBoosterAt(r, c); return; }

    stopHint();

    if (s.selected) {
      if (s.selected.r === r && s.selected.c === c) { clearSelection(); return; }
      if (adjacent(s.selected, { r: r, c: c })) {
        var a = s.selected;
        clearSelection();
        attemptSwap(a, { r: r, c: c }, false);
        return;
      }
    }
    selectCell(r, c);
    A.Sound.click();
    startHint();
  }

  /* ------------------------------------------------------------ hamle */
  function attemptSwap(a, b, free) {
    var s = A.state, board = s.board;
    if (s.busy || s.ended || !board) return;

    var ca = board.at(a.r, a.c), cb = board.at(b.r, b.c);
    if (!ca || !cb || ca.fixed || cb.fixed) {
      A.toast('Bu taş yerinden oynamaz.');
      return;
    }
    var ingSwap = !!(ca.ingredient || cb.ingredient);
    if (ingSwap && a.r !== b.r) {
      A.toast('Kaymak sadece yana kayar; aşağı şerbetle iner.');
      return;
    }
    if (ca.chain || cb.chain) {
      A.toast('Zincirli tatlı kaymaz; önce eşleştir.');
      return;
    }

    var isColor = ca.special === 'color' || cb.special === 'color';
    var isSpecialPair = (ca.special && cb.special);

    if (!free) {
      if (s.cfg.timed) {
        /* süreli bölümde hamle harcanmaz */
      } else if (s.moves <= 0) {
        checkEnd();
        return;
      }
    }

    var gen = s.gen;
    s.busy = true;
    clearSelection();
    stopHint();
    A.Sound.unlock();

    /* malzeme kaydırma: eşleşme beklenmez, hamle harcanır */
    if (ingSwap && !isColor && !isSpecialPair) {
      undoSnap = captureUndo();
      board.swap(a, b);
      A.syncTiles();
      A.Sound.swap();
      if (global.BaklavaFX) global.BaklavaFX.swap(a.r, a.c, b.r, b.c, ca.type >= 0 ? ca.type : 0);
      if (!free && !s.cfg.timed) { s.moves = Math.max(0, s.moves - 1); A.updateHUD(); }
      return A.wait(240).then(function () {
        if (gen !== s.gen) { s.busy = false; return; }
        var resIng = board.resolve(null);
        if (resIng) return resolveLoop(resIng, null, gen).then(function () { finishTurn(gen); });
        finishTurn(gen);
      });
    }

    /* renk bombası tek başına bir tatlıyla değişince tüm rengi siler */
    if (isColor && !isSpecialPair) {
      var colorPos = ca.special === 'color' ? a : b;
      var normalPos = ca.special === 'color' ? b : a;
      var targetType = board.at(normalPos.r, normalPos.c).type;
      undoSnap = captureUndo();
      board.swap(a, b);
      A.syncTiles();
      A.Sound.special();
      if (global.BaklavaFX) {
        global.BaklavaFX.swap(a.r, a.c, b.r, b.c, targetType);
        global.BaklavaFX.boom(normalPos.r, normalPos.c, targetType);
      }
      A.boardShake(2);

      /* bomba artık normalPos'ta: o hücre + hedef türün tamamı silinir */
      var resColor = board.colorBomb(normalPos, targetType);
      if (!free && !s.cfg.timed) { s.moves--; A.updateHUD(); }

      return resolveLoop(resColor, [a, b], gen).then(function () {
        finishTurn(gen);
      });
    }

    var preUndo = captureUndo();
    board.swap(a, b);
    A.syncTiles();
    A.Sound.swap();
    if (global.BaklavaFX) global.BaklavaFX.swap(a.r, a.c, b.r, b.c, ca.type >= 0 ? ca.type : 0);

    return A.wait(190).then(function () {
      if (gen !== s.gen) { s.busy = false; return; }

      var res;
      if (isSpecialPair) {
        res = board.activate([key(a.r, a.c), key(b.r, b.c)]);
        A.Sound.special();
        if (global.BaklavaFX) {
          [a, b].forEach(function (p) {
            var cell = board.at(p.r, p.c);
            if (cell && cell.special === 'burst') global.BaklavaFX.boom(p.r, p.c, cell.type >= 0 ? cell.type : 0);
            if (cell && cell.special === 'square') global.BaklavaFX.square(p.r, p.c, cell.type >= 0 ? cell.type : 0);
            if (cell && cell.special === 'row') global.BaklavaFX.line(p.r, p.c, 'row', cell.type);
            if (cell && cell.special === 'col') global.BaklavaFX.line(p.r, p.c, 'col', cell.type);
          });
          /* büyük kombin: tahta sarsılsın, oyuncu "bir şey oldu" desin */
          if (res.mega) {
            global.BaklavaFX.celebrate(0, res.mega === 'board' ? 6 : 4);
            if (global.BaklavaFX.mega) global.BaklavaFX.mega(res.mega, a.r, a.c);
            A.boardShake(res.mega === 'board' || res.mega === 'feast' || res.mega === 'royal' ? 3 : 2);
            if (res.mega === 'board') A.Nida.say('combo');
          }
        }
        /* Tatlı kombolarının adları (board.activate mega değerleri) */
        var MEGA_NAME = {
          board: 'Sultan Sofrası! Tüm tahta temizlendi.',
          striped: 'Altın Tepsi + Şerbet Fıskiyesi: hat boyu şerbet!',
          bomb: 'Altın Tepsi + Közde Künefe: zincirleme patlama!',
          square: 'Altın Tepsi + Kare Baklava: meydan süpürüldü!',
          cross: 'Şerbet Kavşağı: satır ve sütun birden!',
          double: 'Çifte Şerbet: iki hat birden!',
          grand: 'Közde Şölen: 5×5 patlama!',
          feast: 'Baklava Sofrası: 7×7 şölen!',
          flood: 'Şerbet Fışkırması: üç hat birden!',
          baklava: 'Baklava Fıskiyesi: şerbet ve tepsi!',
          royal: 'Saray Ziyafeti: çifte künefe!'
        };
        if (res.mega && MEGA_NAME[res.mega]) A.toast(MEGA_NAME[res.mega], 1800);
        if (res.mega === 'feast' || res.mega === 'board') A.Nida.say('combo');
        if (res.mega) A.announce('Büyük kombin: ' + (MEGA_NAME[res.mega] || 'Büyük kombin!'));
      } else {
        res = board.resolve([a, b]);
      }

      if (!res) {
        if (free) {
          /* Bedava hamle (Közde Kahve): eşleşme şart değil. Taşlar yerinde
             kalır, hamle harcanmaz — joker boşa gitmez. */
          A.Sound.click();
          A.syncTiles();
          return A.wait(160).then(function () {
            if (gen !== s.gen) return;
            s.busy = false;
            startHint();
          });
        }
        board.swap(a, b);
        A.syncTiles();
        A.Sound.fail();
        /* ret geri bildirimi: iki karo başını sallar, ortada toz kalkar */
        [a, b].forEach(function (pp) {
          var rc = board.at(pp.r, pp.c);
          var eln = rc ? A.tiles[rc.id] : null;
          if (!eln) return;
          eln.classList.remove('nope');
          void eln.offsetWidth;
          eln.classList.add('nope');
          setTimeout(function () { eln.classList.remove('nope'); }, 320);
        });
        if (global.BaklavaFX) global.BaklavaFX.nope(a.r, a.c, b.r, b.c);
        A.toast(A.pick(D.swapFail));
        return A.wait(240).then(function () {
          if (gen !== s.gen) return;
          s.busy = false;
          startHint();
        });
      }

      if (!free && !s.cfg.timed) { s.moves = Math.max(0, s.moves - 1); A.updateHUD(); }
      undoSnap = preUndo;

      return resolveLoop(res, [a, b], gen).then(function () {
        finishTurn(gen);
      });
    });
  }

  /* Bölüm sonu kontrolü ve sıradaki hamleye hazırlık */
  function finishTurn(gen) {
    var s = A.state;
    if (gen !== s.gen) { s.busy = false; return; }

    /* Şenlik Ateşi: ateşin yandığı hamle sayılmaz, sonraki 3 hamle ×2 */
    if (s.feverMoves > 0) {
      if (s.feverFresh) s.feverFresh = false;
      else {
        s.feverMoves--;
        if (s.feverMoves <= 0) {
          s.feverMoves = 0;
          A.toast('Şenlik Ateşi söndü — yeniden yanacak!', 1300);
        }
      }
      A.updateHUD();
    }

    /* karamel yayılması (iki turda bir, tahtayı boğmasın) */
    if (s.cfg.goals.caramel && !s.cfg.timed) {
      s.turnCount = (s.turnCount || 0) + 1;
      if (s.turnCount % 2 === 0) {
        var spread = s.board.spreadCaramel(1);
        if (spread) {
          A.syncTiles();
          A.updateHUD();
          A.toast('Karamel yayılıyor…', 1200);
        }
      }
    }

    A.realignTiles();
    A.updateHUD();
    A.save();

    if (!s.board.hasMoves()) {
      return doShuffle(gen).then(function () {
        s.busy = false;
        checkEnd();
        if (global.BaklavaTutorial) global.BaklavaTutorial.refresh();
        startHint();
      });
    }

    s.busy = false;
    checkEnd();
    if (global.BaklavaTutorial) global.BaklavaTutorial.refresh();
    startHint();
  }

  /* --------------------------------------------------------- çözümleme */
  function resolveLoop(firstRes, preferred, gen) {
    var s = A.state;
    var res = firstRes;
    var combo = 0;
    var boost = scoreBoostFor(s);

    function step() {
      if (gen !== s.gen) return Promise.resolve();
      if (!res) return Promise.resolve();

      var keys = Object.keys(res.clear);
      if (!keys.length && !res.specials.length) return Promise.resolve();
      /* güvenlik: zincirleme patlama asla sonsuz döngüye girmesin */
      if (combo > 40) return Promise.resolve();

      combo++;
      s.combo = combo;

      /* puan (ilk bölümlerde şenlik çarpanı, ateş yanıkken ×2 daha) */
      var mult = Math.min(combo, 5);
      var feverOn = s.feverMoves > 0;
      var points = Math.round((keys.length * 50 * mult + res.specials.length * 120) * boost * (feverOn ? (A.FEVER_MULT || 2) : 1));
      s.score += points;

      /* Şenlik Ateşi barı: temizlenen karo + özel tatlı + kombo bonusu */
      if (s.feverMoves <= 0) {
        var needFever = A.FEVER_NEED || 36;
        var gainF = keys.length + res.specials.length * 3 + (combo > 1 ? (combo - 1) * 2 : 0);
        s.fever = Math.min(needFever, (s.fever || 0) + gainF);
        if (s.fever >= needFever) {
          s.fever = 0;
          s.feverMoves = A.FEVER_MOVES || 3;
          s.feverFresh = true;
          A.toast('Şenlik Ateşi yandı! ' + (A.FEVER_MOVES || 3) + ' hamle boyunca puanlar ×' + (A.FEVER_MULT || 2) + '!', 2200);
          A.announce('Şenlik Ateşi yandı. ' + (A.FEVER_MOVES || 3) + ' hamle boyunca puanlar iki katı.');
          A.Sound.booster();
          if (A.Nida && A.Nida.say) A.Nida.say('combo');
          if (global.BaklavaFX) global.BaklavaFX.celebrate(0, 3);
          A.boardShake(1);
        }
      }
      A.updateHUD();

      /* yıldız kazanıldığında (2★ / 3★) kısa kutlama */
      if (s._starNotified == null) s._starNotified = 0;
      var starArr = s.cfg.stars || [];
      var reached = 0;
      for (var sq = 0; sq < starArr.length && sq < 3; sq++) if (s.score >= starArr[sq]) reached = sq + 1;
      if (reached > s._starNotified) {
        var jumped = reached;
        s._starNotified = reached;
        if (jumped >= 2) {
          A.toast(jumped === 3 ? 'Üçüncü yıldız! Muhteşem!' : 'İkinci yıldız! Harika gidiyorsun!', 1500);
          A.Sound.reward();
          if (global.BaklavaFX) global.BaklavaFX.celebrate(0, 2);
          A.announce(jumped + ' yıldız!');
        }
      }

      if (!s.targetNotified && s.score >= s.cfg.target) {
        s.targetNotified = true;
        A.announce('Puan hedefine ulaştın: ' + A.fmt(s.score));
        A.toast('Hedefe ulaştın!', 1400);
        A.Sound.reward();
        A.boardShake(1);
        var tgtEl = A.$('scoreSub');
        if (tgtEl) {
          tgtEl.classList.remove('hit');
          void tgtEl.offsetWidth;
          tgtEl.classList.add('hit');
          setTimeout(function () { tgtEl.classList.remove('hit'); }, 760);
        }
      }

      var firstType = -1;
      for (var ki = 0; ki < keys.length; ki++) {
        var kp = keys[ki].split(',');
        var kc = s.board.at(parseInt(kp[0], 10), parseInt(kp[1], 10));
        if (kc && kc.type >= 0) { firstType = kc.type; break; }
      }
      A.Sound.match(combo, firstType);
      if (combo >= 2) A.setComboLabel(D.comboWords[Math.min(combo, D.comboWords.length - 1)], combo);
      if (combo >= 3) A.Sound.combo(combo);

      /* eğitim kancaları: eşleşme · yeni özel tatlı doğdu */
      var tut = global.BaklavaTutorial;
      if (tut && tut.active()) {
        if (combo === 1) tut.note('match');
        if (res.specials.length) tut.note('special', res.specials);
      }

      /* yeni doğan özel tatlılar */
      res.specials.forEach(function (sp) {
        var cell = s.board.at(sp.r, sp.c);
        if (!cell) return;
        cell.special = sp.special;
        A.refreshTile(cell.id, cell);
        if (global.BaklavaFX) global.BaklavaFX.bless(sp.r, sp.c, sp.type);
      });
      if (res.specials.length) {
        A.Sound.chime();
        A.Nida.say('big');
        var madeSquare = res.specials.some(function (sp) { return sp.special === 'square'; });
        if (madeSquare && !s.squareTaught) {
          s.squareTaught = true;
          A.toast('Kare Baklava doğdu! Dokununca 5×5 alanı patlatır.', 2200);
          A.announce('Kare Baklava doğdu.');
        }
      }

      /* toplanan parçacıklar */
      var list = [];
      var sumR = 0, sumC = 0;
      keys.forEach(function (kk) {
        var p = kk.split(',');
        var r = parseInt(p[0], 10), c = parseInt(p[1], 10);
        var cell = s.board.at(r, c);
        if (!cell) return;
        sumR += r; sumC += c;
        list.push({ r: r, c: c, type: cell.type >= 0 ? cell.type : 0, special: cell.special });
      });
      /* eğitim: tahtadaki özel tatlılardan biri temizleniyorsa "kullanıldı" */
      if (tut && tut.active()) {
        for (var ti = 0; ti < list.length; ti++) if (list[ti].special) { tut.note('use'); break; }
      }

      /* Tatlı siparişi ilerlemesi + Lokum Avı kaskad kancası */
      if (s.cfg.order && s.cfg.order.count) {
        var had = s.orderHave || 0, add = 0;
        keys.forEach(function (kk) {
          var q = kk.split(',');
          var oc = s.board.at(parseInt(q[0], 10), parseInt(q[1], 10));
          if (oc && s.board.isCandy(oc) && oc.type === s.cfg.order.type) add++;
        });
        if (add) {
          s.orderHave = Math.min(s.cfg.order.count, had + add);
          if (s.orderHave !== had) A.renderGoals();
        }
      }
      if (global.BaklavaMeta && global.BaklavaMeta.hooks && global.BaklavaMeta.hooks.onCascade) {
        try { global.BaklavaMeta.hooks.onCascade(keys.length); } catch (e) {}
      }

      /* patlama efektleri */
      var fx = global.BaklavaFX;
      var maxFx = Math.min(list.length, 24);
      for (var i = 0; i < maxFx; i++) {
        var it = list[Math.floor(i * list.length / maxFx)];
        if (fx) fx.burst(it.r, it.c, it.type, keys.length > 12 ? 1.5 : 1);
        if (fx && it.special === 'burst') fx.boom(it.r, it.c, it.type);
        else if (fx && it.special === 'square') fx.square(it.r, it.c, it.type);
        else if (fx && (it.special === 'row' || it.special === 'col')) fx.line(it.r, it.c, it.special, it.type);
      }
      if (fx && combo >= 3) fx.celebrate(list.length ? list[0].type : 0, combo);
      if (combo >= 4) A.Nida.say('combo');

      /* temizlenecek hücrelerin kimliklerini ve engel durumunu önce al */
      var preIds = {}, preJelly = {}, preChain = {};
      keys.forEach(function (kk) {
        var p = kk.split(',');
        var r = parseInt(p[0], 10), c = parseInt(p[1], 10);
        var cell = s.board.grid[r][c];
        if (cell) {
          preIds[kk] = cell.id;
          if (cell.jelly > 0) preJelly[kk] = true;
          if (cell.chain) preChain[kk] = true;
        }
      });

      /* modeli temizle */
      var effects = s.board.applyClear(res.clear);

      if (effects.jelly || effects.chain || effects.caramel || effects.rock) A.renderGoals();
      if (effects.chain) {
        A.Sound.chain();
        var chainPos = null;
        Object.keys(preChain).forEach(function (kk) {
          if (!chainPos) { var q = kk.split(','); chainPos = { r: +q[0], c: +q[1] }; }
        });
        if (chainPos && fx) fx.chainBreak(chainPos.r, chainPos.c);
        A.floatText(sumR / keys.length, sumC / keys.length, '⛓ kırıldı', '0.9rem');
      }
      if (effects.jelly) {
        A.Sound.powder();
        var powderCount = 0;
        Object.keys(preJelly).forEach(function (kk) {
          if (powderCount >= 3) return;
          var q = kk.split(',');
          if (fx) fx.powder(+q[0], +q[1]);
          powderCount++;
        });
      }

      /* DOM: patlayanlar gider, hasar alan engeller tazelenir */
      keys.forEach(function (kk) {
        var oldId = preIds[kk];
        if (!oldId) return;
        var p = kk.split(',');
        var r = parseInt(p[0], 10), c = parseInt(p[1], 10);
        var now = s.board.grid[r][c];
        if (now && now.id === oldId) A.refreshTile(oldId, now);
        else A.popTile(oldId);
      });
      if (keys.length) {
        var ar = sumR / keys.length, ac = sumC / keys.length;
        /* kombo katsayısı baloncukta görünür: "+1.250 ×3" */
        A.floatText(ar, ac, '+' + A.fmt(points) + (combo > 1 ? '  ×' + combo : ''),
          combo >= 4 || feverOn ? '1.45rem' : (combo >= 2 || boost > 1 ? '1.2rem' : '1.05rem'),
          feverOn ? 'fever' : (combo >= 5 ? 'mega' : (combo >= 2 ? 'combo' : (boost > 1 ? 'boost' : ''))));
        if (combo >= 3 && Math.random() < 0.55) {
          var pool = combo >= 4 ? D.shouts.combo : D.shouts.big;
          A.floatText(ar, ac - 0.6, A.pick(pool), combo >= 5 ? '1.25rem' : '1rem');
        }
        /* kombo 3+ ekran okuyucuya duyurulur (her kademede bir kez) */
        if (combo >= 3 && combo !== s._lastAnnouncedCombo) {
          s._lastAnnouncedCombo = combo;
          A.announce(combo + 'lü kombo, +' + A.fmt(points) + ' puan');
        }
      }

      /* Tempoyu animasyonun gerçek uzunluğuna bağla: eskiden her kaskad
         adımı sabit 600 ms bekliyordu, 3 adımlı kaskad 1.8 s sürüyor ve oyun
         "ağır" hissettiriyordu (ölçüldü: hamle 1.0-1.3 s). Artık adım
         ~380-440 ms; animasyonlar yine görünür ama akış akıcı. */
      /* Kaskad temposu: ilk adımlar okunaklı, uzun zincirler hızlanır.
         Sabit tempo 6 adımlı kaskadda hamleyi 1.6 s'ye çıkarıyordu
         (ölçüldü). Oyuncu ilk iki adımı görür, sonrası hızlı akar. */
      var stepWait = combo <= 2 ? 235 : 115;
      return A.wait(combo === 1 ? 175 : 135).then(function () {
        if (gen !== s.gen) return;
        s.board.collapse();
        A.syncTiles(true);
        A.updateHUD();
        return A.wait(stepWait);
      }).then(function () {
        if (gen !== s.gen) return;
        A.realignTiles();
        var collected = s.board.collectIngredients();
        if (collected) {
          s.ingredientsLeft = Math.max(0, s.ingredientsLeft - collected);
          A.renderGoals();
          A.toast('Kaymak tepsiden indi!', 1400);
          if (global.BaklavaFX) global.BaklavaFX.celebrate(0, 2);
        }
        res = s.board.resolve(null);
        return step();
      });
    }

    return step().then(function () {
      A.state.combo = 0;
      if (combo >= 2) setTimeout(function () { A.setComboLabel(''); }, 1400);
    });
  }

  /* İpucu: patlayan karoların DOM'unu güvenle tazele */

  /* ----------------------------------------------------------- karıştırma */
  function doShuffle(gen) {
    var s = A.state;
    A.toast('Bereket gelsin diye tatlılar karıştırılıyor…', 1800);
    A.el.board.style.transition = 'opacity .25s ease';
    A.el.board.style.opacity = '0.14';
    return A.wait(260).then(function () {
      if (gen !== s.gen) { A.el.board.style.opacity = '1'; return; }
      s.board.shuffle();
      A.rebuildTiles();
      A.el.board.style.opacity = '1';
      A.toast('Tepsi yeniden düzenlendi.', 1500);
      return A.wait(260);
    });
  }

  /* ------------------------------------------------------------- hedefler */
  /* Puan hedefi YALNIZCA listede görünüyorsa zorunludur. Eskiden her bölümde
     zorunluydu ama HUD puan hedefini yalnızca "sadece puan" bölümlerinde
     gösteriyordu: oyuncu tüm jöleleri bitirip kaybediyor, sebebini
     göremiyordu. Artık oynadığın hedef = gördüğün hedef. */
  function goalsMet() {
    var s = A.state, cfg = s.cfg, g = s.board.goals;
    var list = cfg.goalList || [];
    var wantScore = !list.length;
    for (var i = 0; i < list.length; i++) {
      if (list[i].type === 'score') { wantScore = true; break; }
    }
    if (wantScore && s.score < cfg.target) return false;
    for (var j = 0; j < list.length; j++) {
      var goal = list[j];
      if (goal.type === 'score') continue;
      if (goal.type === 'jelly' && g.jelly > 0) return false;
      if (goal.type === 'chain' && g.chain > 0) return false;
      if (goal.type === 'caramel' && g.caramel > 0) return false;
      if (goal.type === 'rock' && g.rock > 0) return false;
      if (goal.type === 'ingredient' && s.ingredientsLeft > 0) return false;
    }
    /* Tatlı siparişi (Günün Meydan Okuması): belirli tatlıdan N adet */
    if (cfg.order && (s.orderHave || 0) < cfg.order.count) return false;
    return true;
  }

  function checkEnd(forceTime) {
    var s = A.state;
    if (s.ended || s.busy) return;
    if (goalsMet()) { onWin(); return; }

    var out = forceTime ? true : (s.cfg.timed ? s.timeLeft <= 0 : s.moves <= 0);
    if (out) onLose();
  }

  function starCount() {
    var s = A.state;
    var n = 0;
    if (s.score >= s.cfg.stars[0]) n = 1;
    if (s.score >= s.cfg.stars[1]) n = 2;
    if (s.score >= s.cfg.stars[2]) n = 3;
    return n;
  }

  function starsHTML(n, big) {
    var html = '<div class="' + (big ? 'big-stars' : 'stars') + '">';
    for (var i = 0; i < 3; i++) html += '<span class="star' + (i < n ? ' on' : '') + '">★</span>';
    return html + '</div>';
  }

  function onWin() {
    var s = A.state;
    if (s.ended) return;
    s.ended = true;
    clearInterval(tickTimer);
    stopHint();
    /* eğitimdeki bölüm kazanıldıysa eğitim tamamlanmış sayılır */
    if (global.BaklavaTutorial) global.BaklavaTutorial.onLevelEnd();
    A.Sound.win();
    if (global.BaklavaFX) global.BaklavaFX.celebrate(0, 6);
    A.boardShake(2);
    A.Nida.say(s.cfg.hard || s.cfg.boss ? 'hardWin' : 'win');

    /* Kalan hamle/süre ödülü. Hedefler dolunca bölüm bittiği için oyuncu
       hedefe "tam" ulaşıyor ve neredeyse hep 1 yıldız alıyordu; hızlı
       bitirmek ödüllendirilmiyordu. Artık erken bitiş puan + yıldız getirir. */
    var timeBonus = 0;
    if (s.cfg.timed) {
      timeBonus = Math.max(0, Math.round(s.timeLeft)) * 18;
    } else {
      timeBonus = Math.max(0, s.moves) * 120;
    }
    var winBoost = scoreBoostFor(s);
    if (winBoost > 1) timeBonus = Math.round(timeBonus * winBoost);
    if (timeBonus > 0) {
      s.score += timeBonus;
      A.updateHUD();
      s.winBonus = timeBonus;
    }

    var stars = starCount();
    var cur = s.level;
    var isBonus = !!s.cfg.bonus;

    /* Günün Meydan Okuması: dünya ilerlemesine dokunmaz, günlük en iyi puan */
    if (s.cfg.challenge) {
      var chStars = stars;
      if (global.BaklavaMeta && global.BaklavaMeta.hooks.onChallengeWin) {
        global.BaklavaMeta.hooks.onChallengeWin(chStars, s.score);
      } else {
        A.openModal('<h2>Meydan Okuma Tamam!</h2><div class="actions"><button class="btn wide" id="chalMap">Haritaya Dön</button></div>', 'challenge');
        A.bindModal('chalMap', function () { A.closeModal(); A.Map.show(); });
      }
      return;
    }

    if (isBonus) {
      /* gizli bonus: yıldız ayrı havuzda, altın ödülü cömert */
      s.bonusStars = s.bonusStars || {};
      s.bonusStars[s.cfg.bonusId] = Math.max(s.bonusStars[s.cfg.bonusId] || 0, stars);
      var bReward = 120 + stars * 40;
      s.coins += bReward;
      A.save();
      A.updateChrome();
      A.openModal(
        A.menuBadge('crown') +
        '<div class="eyebrow">Sultan Sevgisi · Tamamlandı</div>' +
        '<h2>' + (stars === 3 ? 'Sultan Seni Beğendi!' : 'İkram Kabul Edildi!') + '</h2>' +
        '<p class="lede">“' + A.pick(D.winLines) + '”</p>' +
        starsHTML(stars, true) +
        '<div class="stat-grid">' +
          '<div class="stat"><span>Puan</span><strong>' + A.fmt(s.score) + '</strong></div>' +
          '<div class="stat"><span>Kazanç</span><strong>+' + bReward + ' <span class="coin-ico" aria-hidden="true"></span></strong></div>' +
          '<div class="stat"><span>Hedef</span><strong>' + A.fmt(s.cfg.target) + '</strong></div>' +
          '<div class="stat"><span>Ödül</span><strong>Gizli Bölüm</strong></div>' +
        '</div>' +
        '<div class="actions">' +
          '<button class="btn wide" id="bnAgain">Tekrar Oyna</button>' +
          '<button class="btn soft wide" id="bnMap">Haritaya Dön</button>' +
        '</div>', 'win bonus'
      );
      A.bindModal('bnAgain', function () { A.startBonus(cur); });
      A.bindModal('bnMap', function () { A.closeModal(); s.bonusMode = null; A.Map.show(); });
      return;
    }

    /* yeni rekor + kazanma serisi (gaza getirme) */
    var prevBest = s.best[cur] || 0;
    var newRecord = prevBest > 0 && s.score > prevBest;
    var recordDelta = newRecord ? s.score - prevBest : 0;
    s.streak = (s.streak || 0) + 1;
    s.bestStreak = Math.max(s.bestStreak || 0, s.streak);
    var streakBonus = s.streak >= 2 ? Math.min(30, (s.streak - 1) * 5) : 0;

    s.best[cur] = Math.max(prevBest, s.score);
    s.stars[cur] = Math.max(s.stars[cur] || 0, stars);
    var reward = 30 + stars * 20 + (s.cfg.hard ? 25 : 0) + (s.cfg.boss ? 150 : 0) + streakBonus;
    s.coins += reward;

    /* Günlük görev ilerlemesi: aynı bölümün tekrarı sayacı şişirmez. */
    var daily = dailyState();
    var prevDailyStars = daily.levels[cur] || 0;
    if (stars > prevDailyStars) daily.levels[cur] = stars;
    if (s.cfg.hard || s.cfg.boss) daily.hard[cur] = true;
    A.refreshDailyDot();

    /* 3 yıldız → gizli "Sultan Sevgisi" bonusunu aç */
    var unlockedBonus = null;
    var bonusMeta = D.bonusFor(cur);
    if (bonusMeta && stars === 3) {
      s.bonusUnlocked = s.bonusUnlocked || {};
      if (!s.bonusUnlocked[bonusMeta.id]) {
        s.bonusUnlocked[bonusMeta.id] = true;
        unlockedBonus = bonusMeta;
      }
    }

    if (cur + 1 > s.unlocked) s.unlocked = Math.min(D.maxLevel, cur + 1);
    s.level = Math.min(D.maxLevel, cur + 1);
    if (global.BaklavaMeta && global.BaklavaMeta.hooks) {
      try { global.BaklavaMeta.hooks.onWin(stars, s.cfg); } catch (e) {}
    }
    A.save();
    A.updateChrome();

    /* Game Center: toplam puanı lider tablosuna gönder (varsa) */
    if (global.BaklavaGameCenter && global.BaklavaGameCenter.submitScore) {
      var total = (s.totalStars || 0) * 1000 + s.unlocked * 100 + Math.round(s.score / 10);
      global.BaklavaGameCenter.submitScore(total).catch(function () {});
    }

    var last = cur >= D.maxLevel;

    /* Diyarın son bölümü ilk kez bitince parşömen toplanır (js/story.js). */
    var StoryMod = global.BaklavaStory;
    var storyCh = null;
    var regNow = s.cfg.region || D.regionOf(cur);
    if (StoryMod && regNow && cur === regNow.to && !StoryMod.isDone(regNow.index)) {
      storyCh = StoryMod.regionChapter(regNow);
      StoryMod.state().done[storyCh.index] = true;
      A.save();
    }

    A.openModal(
      A.menuBadge(last ? 'crown' : 'trophy') +
      '<div class="eyebrow">Bölüm ' + cur + ' · Tamamlandı</div>' +
      '<h2>' + (last ? 'Sarayın Sultanı Sensin!' : 'Tatlılar Şahane!') + '</h2>' +
      '<p class="lede">“' + A.pick(D.winLines) + '”</p>' +
      starsHTML(stars, true) +
      (newRecord
        ? '<p class="record-line"><b>YENİ REKOR!</b><span>önceki ' + A.fmt(prevBest) + ' → +' + A.fmt(recordDelta) + ' puan</span></p>'
        : '') +
      (s.streak >= 2
        ? '<p class="streak-line"><span class="streak-chip">' + (ic('fire') || '') + 'Seri ×' + s.streak + '</span>' +
            '<span>art arda ' + s.streak + '. galibiyet' + (streakBonus ? ' · +' + streakBonus + ' altın bonus' : '') + '</span></p>'
        : '') +
      (unlockedBonus
        ? '<p class="bonus-unlocked">' + (ic('sparkle') || '✦') + ' Gizli bölüm açıldı: <b>' + unlockedBonus.name + '</b></p>'
        : '') +
      '<div class="stat-grid">' +
        '<div class="stat"><span>Puan</span><strong>' + A.fmt(s.score) + '</strong></div>' +
        '<div class="stat"><span>Kazanç</span><strong>+' + reward + ' <span class="coin-ico" aria-hidden="true"></span></strong></div>' +
        (s.winBonus ? '<div class="stat"><span>Kalan ' + (s.cfg.timed ? 'süre' : 'hamle') +
          '</span><strong>+' + A.fmt(s.winBonus) + '</strong></div>' : '') +
        '<div class="stat"><span>Hedef</span><strong>' + A.fmt(s.cfg.target) + '</strong></div>' +
        '<div class="stat"><span>Bölge</span><strong>' + s.cfg.region.name + '</strong></div>' +
      '</div>' +
      dailyLine() +
      (storyCh
        ? '<p class="story-unlocked">' + (ic('scroll') || '') + ' <b>Parşömen ' + storyCh.index + ' / ' + StoryMod.total + ' toplandı:</b> ' + storyCh.title + '</p>'
        : '') +
      '<div class="actions">' +
        (storyCh ? '<button class="btn reward wide" id="scrollBtn">' + btnIc('scroll') + 'Parşömeni Oku</button>' : '') +
        (unlockedBonus ? '<button class="btn reward wide" id="bnGo">' + btnIc('sparkle') + 'Gizli Bölümü Oyna</button>' : '') +
        (last ? '<button class="btn wide" id="toMap">' + btnIc('map') + 'Haritaya Dön</button>'
              : '<button class="btn wide" id="nextBtn">Sonraki Bölüm · ' + (cur + 1) + ' ' + ic('next') + '</button>') +
        '<button class="btn soft wide" id="toMap2">' + btnIc('map') + 'Haritaya Dön</button>' +
      '</div>', 'win'
    );

    if (storyCh) {
      A.bindModal('scrollBtn', function () {
        A.Sound.click();
        A.closeModal();
        StoryMod.openClosing(storyCh);
      });
    }

    if (unlockedBonus) {
      A.bindModal('bnGo', function () { A.closeModal(); A.startBonus(cur); });
    }

    /* Geçiş reklamı: her 3. galibiyetten sonra, yalnız bölüm geçişinde ve
       yalnız yerel kabukta (js/ads.js → maybeInterstitial). Web'de anında devam. */
    if (!s.cfg.challenge) s.winsSinceAd = (s.winsSinceAd || 0) + 1;
    var everyAd = (A.Ads && A.Ads.interstitialEvery) || 3;
    function afterWinAd(fn) {
      if (s.winsSinceAd >= everyAd && cur > 3 && A.Ads && A.Ads.maybeInterstitial) {
        s.winsSinceAd = 0;
        A.save();
        A.Ads.maybeInterstitial(fn);
      } else fn();
    }

    A.bindModal('nextBtn', function () {
      var nx = cur + 1;
      A.closeModal();
      afterWinAd(function () {
        if (D.regionOf(nx).from === nx) {
          A.Map.announceWorld(nx, function () { A.startLevel(nx); });
        } else {
          A.startLevel(nx);
        }
      });
    });
    A.bindModal('toMap', function () { A.closeModal(); afterWinAd(function () { A.Map.show(); }); });
    A.bindModal('toMap2', function () { A.closeModal(); afterWinAd(function () { A.Map.show(); }); });
  }

  function onLose() {
    var s = A.state;
    if (s.ended) return;
    s.ended = true;
    clearInterval(tickTimer);
    stopHint();
    A.Sound.lose();
    A.Nida.say('lose');
    var wasFull = s.lives >= A.MAX_LIVES;
    s.lives = Math.max(0, s.lives - 1);
    if (wasFull) s.lastLifeAt = Date.now();
    /* kazanma serisi kayıpta sıfırlanır */
    var lostStreak = s.streak || 0;
    s.streak = 0;
    A.save();
    A.updateChrome();

    /* "Az kaldı!" teşviki: hedefe ne kadar yaklaştığını söyle */
    var gl = s.cfg.goalList || [];
    var wantScoreL = !gl.length || gl.some(function (g) { return g.type === 'score'; });
    var scorePctL = wantScoreL ? (s.score / Math.max(1, s.cfg.target)) : 1;
    var gb = s.board.goals || {};
    var leftPieces = (gb.jelly || 0) + (gb.chain || 0) + (gb.caramel || 0) + (gb.rock || 0) + (s.ingredientsLeft || 0);
    var orderLeft = s.cfg.order ? Math.max(0, s.cfg.order.count - (s.orderHave || 0)) : 0;
    var nearMsg = '';
    if (orderLeft > 0 && orderLeft <= 3) nearMsg = 'Az kaldı! Siparişten yalnızca ' + orderLeft + ' tatlı kalmıştı.';
    else if (leftPieces > 0 && leftPieces <= 2 && scorePctL >= 0.95) nearMsg = 'Az kaldı! Sadece ' + leftPieces + ' parça kalmıştı.';
    else if (wantScoreL && scorePctL >= 0.8) nearMsg = 'Az kaldı! Hedefin %' + Math.round(scorePctL * 100) + '\'ine ulaşmıştın.';

    var extra = (s.inventory.kahve5 || 0) > 0;
    var coffeeLabel = s.cfg.timed ? 'Ekstra Süre Kahvesi (+20 sn)' : 'Ekstra Hamle Kahvesi (+5)';
    var adUsed = s.adMovesUsedFor === s.level;

    A.openModal(
      A.menuBadge('coffee', 'silver') +
      '<div class="eyebrow">Bölüm ' + s.level + ' · ' + (s.cfg.timed ? 'Süre Bitti' : 'Hamleler Bitti') + '</div>' +
      '<h2>Bir Çay Molası</h2>' +
      '<p class="lede">“' + A.pick(D.loseLines) + '”</p>' +
      (nearMsg
        ? '<p class="near-miss">' + (ic('fire') || '') + '<span>' + nearMsg + ' Bir hamlede daha sürer!</span></p>'
        : '') +
      (lostStreak >= 2
        ? '<p class="streak-lost">' + (ic('fire') || '') + ' Kazanma serin sıfırlandı (×' + lostStreak + ') — yeniden başlar!</p>'
        : '') +
      '<div class="stat-grid">' +
        '<div class="stat"><span>Puan</span><strong>' + A.fmt(s.score) + '</strong></div>' +
        '<div class="stat"><span>Hedef</span><strong>' + A.fmt(s.cfg.target) + '</strong></div>' +
        '<div class="stat"><span>Kalan Can</span><strong>' + s.lives + ' ❤</strong></div>' +
        '<div class="stat"><span>Eksik</span><strong>' + A.fmt(Math.max(0, s.cfg.target - s.score)) + '</strong></div>' +
      '</div>' +
      '<div class="actions">' +
        (adUsed
          ? '<button class="btn soft wide" id="adMovesDone" disabled>' + btnIc('check') + 'Reklam ödülü bu bölümde alındı</button>'
          : '<button class="btn reward wide" id="adMoves">' +
              '<span class="reward-tag">AD</span>Reklam İzle · ' +
              (s.cfg.timed ? '+20 Ekstra Saniye' : '+3 Ekstra Hamle') + '</button>') +
        (extra ? '<button class="btn soft wide" id="buyMoves">' + btnIc('coffee') + coffeeLabel + ' · ' +
          (s.inventory.kahve5) + ' adet</button>' : '') +
        '<button class="btn ' + (extra || !adUsed ? 'soft' : '') + ' wide" id="retryBtn">' + btnIc('restart') + 'Yeniden Dene (' + s.lives + ' ❤)</button>' +
        '<button class="btn ghost wide" id="toMap3">' + btnIc('map') + 'Haritaya Dön</button>' +
      '</div>', 'lose'
    );

    /* reklamla +3 hamle (bölüm başına 1) */
    A.bindModal('adMoves', function () {
      if (s.adMovesUsedFor === s.level) { A.toast('Bu bölümde reklam hakkını kullandın.', 1800); return; }
      Ads.rewardedMoves(function () {
        s.adMovesUsedFor = s.level;
        A.save();
        resumeWithExtra(3, 20);
        A.toast(s.cfg.timed ? 'Yirmi saniye daha! Bereketli olsun.' : 'Üç hamle daha! Bereketli olsun.', 1800);
        startHint();
      }, { timed: !!s.cfg.timed });
    });

    A.bindModal('buyMoves', function () {
      A.state.inventory.kahve5--;
      A.Sound.booster();
      resumeWithExtra(5, 20);
      A.toast(A.state.cfg.timed ? 'Yirmi saniye daha! Afiyet olsun.' : 'Beş hamle daha! Afiyet olsun.', 1800);
      startHint();
    });
    A.bindModal('retryBtn', function () {
      if (A.state.lives <= 0) { showOutOfLives(A.state.level); return; }
      A.startLevel(A.state.level);
    });
    A.bindModal('toMap3', function () { A.closeModal(); A.Map.show(); });
  }

  /* Kaybedilen canı iade edip bölüme ek hamle/süreyle döner. */
  function resumeWithExtra(moves, seconds) {
    var st = A.state;
    A.closeModal();
    st.ended = false;
    if (st.cfg.timed) { st.timeLeft += seconds; startTimer(); }
    else st.moves += moves;
    st.lives = Math.min(A.MAX_LIVES, st.lives + 1);
    A.save();
    A.updateHUD();
    A.renderBoosters();
    A.updateChrome();
  }

  function showOutOfLives(retryLevel) {
    var s = A.state;
    var canWatch = Ads.canWatchLife();
    var left = Ads.lifeLeft();
    A.openModal(
      A.menuBadge('heart', 'rose') +
      '<div class="eyebrow">Canın Tükendi!</div>' +
      '<h2>Sarayın Kapıları Kapanıyor</h2>' +
      '<p class="lede">Bir reklam izle, anında 1 Can (Kalp) kazan. ' +
        'Dilersen saray altınıyla da doldurabilirsin; canların ayrıca 30 dakikada bir kendiliğinden yenilenir.</p>' +
      '<div class="stat-grid">' +
        '<div class="stat"><span>Can</span><strong>' + s.lives + ' / ' + A.MAX_LIVES + '</strong></div>' +
        '<div class="stat"><span>Altın</span><strong>' + A.fmt(s.coins) + ' <span class="coin-ico" aria-hidden="true"></span></strong></div>' +
      '</div>' +
      '<p class="life-note">' + (canWatch
        ? 'Bugün kalan reklam hakkı: <b>' + left + '</b>'
        : 'Bugünkü reklam hakkın doldu — yarın yenilenir.') + '</p>' +
      '<div class="actions">' +
        (canWatch
          ? '<button class="btn reward wide" id="adLife"><span class="reward-tag">AD</span>Reklam İzle · +1 Can</button>'
          : '<button class="btn soft wide" id="adLifeOff" disabled>Reklam hakkı doldu</button>') +
        '<button class="btn soft wide" id="buyLife">' + btnIc('heart') + '5 Can · 200 <span class="coin-ico" aria-hidden="true"></span></button>' +
        '<button class="btn soft wide" id="buyLifeOne">' + btnIc('heart') + '1 Can · 60 <span class="coin-ico" aria-hidden="true"></span></button>' +
        '<button class="btn ghost wide" id="closeLives">' + btnIc('map') + 'Haritaya Dön</button>' +
      '</div>', 'lives'
    );

    A.bindModal('adLife', function () {
      Ads.rewardedLife(function () {
        A.addLife(1);
        A.Sound.reward();
        A.toast('Bir can kazandın! Afiyet olsun.', 1800);
        if (retryLevel) A.startLevel(retryLevel);
        else A.Map.show();
      });
    });
    A.bindModal('buyLife', function () {
      if (!A.spendCoins(200)) { A.toast('Yeterli altın yok.'); return; }
      A.state.lives = A.MAX_LIVES;
      A.state.lastLifeAt = Date.now();
      A.save();
      A.closeModal();
      A.updateChrome();
      A.toast('Canlar doldu, afiyet olsun!', 1600);
      if (retryLevel) A.startLevel(retryLevel);
    });
    A.bindModal('buyLifeOne', function () {
      if (!A.spendCoins(60)) { A.toast('Yeterli altın yok.'); return; }
      A.state.lives = Math.min(A.MAX_LIVES, A.state.lives + 1);
      A.save();
      A.closeModal();
      A.updateChrome();
      A.Sound.reward();
      A.toast('Bir can eklendi.', 1500);
      if (retryLevel) A.startLevel(retryLevel);
    });
    A.bindModal('closeLives', function () { A.closeModal(); A.Map.show(); });
  }

  /* --------------------------------------------------------------- jokerler */
  A.onBoosterClick = function (id) {
    var s = A.state;
    if (s.busy || s.ended) return;
    if (id === 'kahve5') {
      useExtraMoves();
      return;
    }
    var b = D.boosters.filter(function (x) { return x.id === id; })[0];

    if ((s.inventory[id] || 0) <= 0) {
      openShop(id);
      return;
    }
    if (id === 'tepsi') {
      /* Altın Tepsi artık oyuncunun seçtiği tatlıya yerleşir */
      s.boosterMode = id;
      pendingBooster = null;
      A.markBoosterMode();
      A.Sound.click();
      return;
    }
    if (s.boosterMode === id) {
      s.boosterMode = null;
      A.markBoosterMode();
      return;
    }
    s.boosterMode = id;
    pendingBooster = null;
    A.markBoosterMode();
    A.Sound.click();
  };

  function applyBoosterAt(r, c) {
    var s = A.state, id = s.boosterMode;
    if (!id) return;
    var board = s.board;
    if (!board.playable(r, c)) return;

    if (id === 'kahve') {
      if (!pendingBooster) {
        pendingBooster = { r: r, c: c };
        selectCell(r, c);
        A.toast('İkinci komşu tatlıyı seç.');
        return;
      }
      var a = pendingBooster;
      if (!adjacent(a, { r: r, c: c })) { A.toast('Komşu olmalı.'); return; }
      pendingBooster = null;
      consume(id);
      s.boosterMode = null;
      A.markBoosterMode();
      stopHint();
      attemptSwap(a, { r: r, c: c }, true);
      return;
    }

    if (id === 'tepsi') {
      var bombCell = board.at(r, c);
      if (!bombCell || !board.isCandy(bombCell) || bombCell.chain || bombCell.special) {
        A.toast('Zincirsiz bir tatlı seç.');
        return;
      }
      consume(id);
      s.boosterMode = null;
      A.markBoosterMode();
      bombCell.special = 'color';
      A.refreshTile(bombCell.id, bombCell);
      if (global.BaklavaFX) global.BaklavaFX.bless(r, c, bombCell.type);
      A.Sound.special();
      A.toast('Altın tepsi yerleşti! Bir tatlıyla değiştir.', 2200);
      return;
    }

    if (id === 'merdane') {
      consume(id);
      s.boosterMode = null;
      A.markBoosterMode();
      hitCell(r, c, 1);
      return;
    }

    if (id === 'havan') {
      consume(id);
      s.boosterMode = null;
      A.markBoosterMode();
      var clear = {};
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
        if (board.playable(r + i, c + j)) clear[key(r + i, c + j)] = true;
      }
      runBooster(clear, r, c);
      return;
    }

    if (id === 'serbet') {
      consume(id);
      s.boosterMode = null;
      A.markBoosterMode();
      var clear2 = {};
      for (var cc = 0; cc < board.cols; cc++) if (board.playable(r, cc)) clear2[key(r, cc)] = true;
      for (var rr = 0; rr < board.rows; rr++) if (board.playable(rr, c)) clear2[key(rr, c)] = true;
      runBooster(clear2, r, c);
      return;
    }
  }

  function hitCell(r, c, power) {
    var s = A.state, board = s.board;
    var gen = s.gen;
    s.busy = true;
    var clear = {};
    clear[key(r, c)] = true;
    return runBooster(clear, r, c).then(function () {
      s.busy = false;
      finishTurn(gen);
    });
  }

  function runBooster(clear, r, c) {
    var s = A.state, board = s.board;
    var gen = s.gen;
    s.busy = true;
    A.Sound.booster();
    stopHint();
    var cell = board.at(r, c);
    if (global.BaklavaFX && cell) global.BaklavaFX.boom(r, c, cell.type >= 0 ? cell.type : 0);

    var res = { clear: clear, specials: [], runs: [] };
    board.expand(clear);

    /* görsel: hedef karoları patlat */
    Object.keys(clear).forEach(function (kk) {
      var p = kk.split(',');
      var rr = parseInt(p[0], 10), cc = parseInt(p[1], 10);
      var cl = board.at(rr, cc);
      if (cl) {
        if (global.BaklavaFX) global.BaklavaFX.burst(rr, cc, cl.type >= 0 ? cl.type : 0, 1.3);
        A.popTile(cl.id);
      }
    });

    return resolveLoop(res, null, gen);
  }

  function useExtraMoves() {
    var s = A.state;
    if ((s.inventory.kahve5 || 0) <= 0) { openShop('kahve5'); return; }
    consume('kahve5');
    if (s.cfg.timed) s.timeLeft += 20;
    else { s.moves += 5; s.ended = false; clearInterval(tickTimer); }
    A.Sound.booster();
    A.updateHUD();
    A.toast(s.cfg.timed ? 'Yirmi saniye daha! Afiyet olsun.' : 'Beş hamle daha! Afiyet olsun.', 1600);
    startHint();
  }

  function consume(id) {
    var s = A.state;
    s.inventory[id] = Math.max(0, (s.inventory[id] || 0) - 1);
    A.save();
    A.renderBoosters();
  }

  /* --------------------------------------------------------------- dükkân */
  function openShop(focus) {
    var s = A.state;
    var rows = D.boosters.map(function (b) {
      var n = s.inventory[b.id] || 0;
      var poor = s.coins < b.cost;
      var perUse = b.uses > 1 ? ' · her alımda +' + b.uses : '';
      return '<div class="shop-row' + (b.id === focus ? ' focus' : '') + (poor ? ' is-poor' : '') + '">' +
        '<span class="shop-icon joker-art" aria-hidden="true"><span>' + b.icon + '</span></span>' +
        '<span class="shop-info"><b>' + b.name + '</b><i>' + b.desc + '</i>' +
          '<em>Elinde: ' + n + perUse + '</em></span>' +
        '<button class="btn small" data-buy="' + b.id + '" aria-label="' + b.name + ' satın al, ' + b.cost + ' altın">' +
          b.cost + '<span class="coin-ico" aria-hidden="true"></span></button>' +
      '</div>';
    }).join('');

    A.openModal(
      A.menuBadge('shop') +
      '<div class="eyebrow">Saray Dükkânı</div>' +
      '<h2>Jokerler</h2>' +
      '<p class="lede">Altınların: <b>' + A.fmt(s.coins) + '<span class="coin-ico" aria-hidden="true"></span></b></p>' +
      '<div class="shop-list">' + rows + '</div>' +
      '<div class="actions">' +
        '<button class="btn soft wide" id="shopClose">' + btnIc('close') + 'Kapat</button>' +
      '</div>', 'shop'
    );

    Array.prototype.forEach.call(A.el.modal.querySelectorAll('[data-buy]'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.buy;
        var b = D.boosters.filter(function (x) { return x.id === id; })[0];
        if (!A.spendCoins(b.cost)) { A.toast('Yeterli altın yok.'); return; }
        A.state.inventory[id] = (A.state.inventory[id] || 0) + (id === 'kahve5' ? 1 : b.uses);
        A.save();
        A.renderBoosters();
        A.Sound.click();
        A.toast(b.name + ' alındı.', 1400);
        openShop(id);
      });
    });

    A.bindModal('shopClose', function () { A.closeModal(); });
  }

  A.openShop = openShop;

  /* --------------------------------------------------------------- ipucu */
  /* ================================================================
     META MENÜLERİ: Saray Şöleni, Lokum Avı, Tatlı Albümü
     (Görevler penceresindeki kartların bağımsız pencereleri de var.)
     ================================================================ */
  function openFestival() {
    var B = global.BaklavaMeta;
    if (!B) return;
    var f = B.meta().festival;
    A.openModal(
      A.menuBadge('event') +
      '<div class="eyebrow">Haftalık Etkinlik</div>' +
      '<h2>Saray Şöleni</h2>' +
      '<p class="lede">Bölüm bitirdikçe, yıldız topladıkça ve patron bölümlerini aştıkça şölen çubuğu dolar. Pazartesi sıfırlanır.</p>' +
      '<div id="festBody"></div>' +
      '<div class="actions"><button class="btn soft wide" id="festClose">' + btnIc('close') + 'Kapat</button></div>',
      'festival'
    );
    var body = A.el.modal.querySelector('#festBody');
    function render() {
      if (!body) return;
      var ff = B.meta().festival;
      body.innerHTML = festivalBody(ff);
      Array.prototype.forEach.call(body.querySelectorAll('[data-ftake]'), function (bt) {
        bt.addEventListener('click', function () {
          var i = parseInt(bt.getAttribute('data-ftake'), 10);
          var tiers = B.FEST_TIERS || [];
          var t = tiers[i];
          if (!t || ff.points < t.at || ff.claimed.indexOf(i) !== -1) return;
          ff.claimed.push(i);
          grantMetaReward(t);
          A.Sound.reward();
          A.toast('Şölen ödülü: ' + t.label + '!', 2000);
          render();
        });
      });
    }
    render();
    A.bindModal('festClose', function () { A.closeModal(); });
  }

  function festivalBody(f) {
    var B = global.BaklavaMeta || {};
    var tiers = B.FEST_TIERS || [];
    var max = B.FEST_MAX || 1;
    var pct = Math.min(100, Math.round(f.points / max * 100));
    var rows = tiers.map(function (t, i) {
      var ready = f.points >= t.at;
      var claimed = f.claimed.indexOf(i) !== -1;
      return '<div class="fest-row' + (claimed ? ' done' : (ready ? ' ready' : '')) + '">' +
        '<span class="fest-at">' + (claimed ? ic('check') : t.at) + '</span>' +
        '<span class="fest-lbl">' + t.label + '</span>' +
        (claimed ? '<b class="q-claimed">Alındı</b>'
          : (ready ? '<button class="q-take" data-ftake="' + i + '" type="button">Al</button>'
            : '<b>' + Math.min(f.points, t.at) + '/' + t.at + '</b>')) +
        '</div>';
    }).join('');
    return '<div class="fest-big"><b>' + f.points + '</b><span>/ ' + max + ' şölen puanı</span></div>' +
      '<div class="fest-track"><i style="width:' + pct + '%"></i></div>' +
      '<div class="fest-rows">' + rows + '</div>';
  }

  function grantMetaReward(r) {
    var s = A.state;
    if (r.coins) s.coins += r.coins;
    if (r.booster) s.inventory[r.booster] = (s.inventory[r.booster] || 0) + 1;
    A.save();
    A.updateChrome();
  }

  function openHunt() {
    var B = global.BaklavaMeta;
    if (!B) return;
    A.openModal(
      A.menuBadge('sparkle', 'rose') +
      '<div class="eyebrow">Günlük Yan Etkinlik</div>' +
      '<h2>Lokum Avı</h2>' +
      '<p class="lede">Kazanılan her bölüm 2, tek hamlede 6+ karo temizleyen büyük kaskadlar 1 altın lokum kazandırır. Gece yarısı yenilenir.</p>' +
      '<div id="huntBody"></div>' +
      '<div class="actions"><button class="btn soft wide" id="huntClose">' + btnIc('close') + 'Kapat</button></div>',
      'hunt'
    );
    var body = A.el.modal.querySelector('#huntBody');
    function render() {
      if (!body) return;
      var h = B.meta().hunt;
      var tiers = B.HUNT_TIERS || [];
      var max = B.HUNT_MAX || 1;
      var pct = Math.min(100, Math.round(h.count / max * 100));
      body.innerHTML = '<div class="fest-big"><b>' + h.count + '</b><span>/ ' + max + ' altın lokum</span></div>' +
        '<div class="hunt-track"><i style="width:' + pct + '%"></i></div>' +
        '<div class="fest-rows">' + tiers.map(function (t, i) {
          var ready = h.count >= t.at;
          var claimed = h.claimed.indexOf(i) !== -1;
          return '<div class="fest-row' + (claimed ? ' done' : (ready ? ' ready' : '')) + '">' +
            '<span class="fest-at">' + (claimed ? ic('check') : t.at) + '</span>' +
            '<span class="fest-lbl">' + t.label + '</span>' +
            (claimed ? '<b class="q-claimed">Alındı</b>'
              : (ready ? '<button class="q-take" data-htake="' + i + '" type="button">Al</button>'
                : '<b>' + Math.min(h.count, t.at) + '/' + t.at + '</b>')) +
            '</div>';
        }).join('') + '</div>';
      Array.prototype.forEach.call(body.querySelectorAll('[data-htake]'), function (bt) {
        bt.addEventListener('click', function () {
          var i = parseInt(bt.getAttribute('data-htake'), 10);
          var t = tiers[i];
          var hh = B.meta().hunt;
          if (!t || hh.count < t.at || hh.claimed.indexOf(i) !== -1) return;
          hh.claimed.push(i);
          grantMetaReward(t);
          A.Sound.reward();
          A.toast('Lokum avı ödülü: ' + t.label + '!', 2000);
          render();
        });
      });
    }
    render();
    A.bindModal('huntClose', function () { A.closeModal(); });
  }

  function openAlbum() {
    var B = global.BaklavaMeta;
    if (!B) return;
    var m = B.meta();
    var owned = 0;
    for (var i = 0; i < D.sweets.length; i++) if (m.album.owned[i]) owned++;
    var canBonus = owned >= D.sweets.length && !m.album.bonusClaimed;
    A.openModal(
      A.menuBadge('album') +
      '<div class="eyebrow">Koleksiyon</div>' +
      '<h2>Tatlı Albümü</h2>' +
      '<p class="lede">Bir bölümü 3 yıldızla bitirince o bölümün tatlısı deftere işlenir. Yedi tatlı tamamlanınca koleksiyon ödülü açılır.</p>' +
      '<div class="album-grid">' +
        D.sweets.map(function (sw, k) {
          var st = m.album.owned[k] || 0;
          return '<div class="album-big' + (st ? ' owned' : '') + '">' +
            '<div class="album-art"><img src="assets/sweets/' + sw.photo + '.png" alt="' + sw.name + '"></div>' +
            '<b>' + sw.name + '</b>' +
            '<span>' + (st ? '★ Albümde' : 'Henüz yok') + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
      (canBonus
        ? '<div class="actions"><button class="btn wide" id="albBonus">' + btnIc('gift') + 'Koleksiyon Ödülünü Al · 300 altın + Tepsi</button></div>'
        : '<p class="set-note">' + (m.album.bonusClaimed ? 'Koleksiyon tamamlandı, ödül alındı.' : 'Tamamlanınca: 300 altın + Altın Tepsi') + '</p>') +
      '<div class="actions"><button class="btn soft wide" id="albClose">' + btnIc('close') + 'Kapat</button></div>',
      'album'
    );
    A.bindModal('albClose', function () { A.closeModal(); });
    A.bindModal('albBonus', function () {
      if (m.album.bonusClaimed) return;
      m.album.bonusClaimed = true;
      grantMetaReward({ coins: 300, booster: 'tepsi' });
      A.Sound.reward();
      A.toast('Albüm tamamlandı! 300 altın + Altın Tepsi.', 2400);
      openAlbum();
    });
  }

  function clearHint() {
    hintTiles.forEach(function (el) { if (el) el.classList.remove('hint'); });
    hintTiles = [];
  }

  function stopHint() {
    clearTimeout(hintTimer);
    hintTimer = null;
    clearHint();
  }

  function startHint() {
    stopHint();
    /* eğitim sırasında kendi ışıldayan ipucu var; otomatik ipucu beklemede */
    if (global.BaklavaTutorial && global.BaklavaTutorial.active()) return;
    hintTimer = setTimeout(function () {
      var s = A.state;
      if (s.view !== 'game' || s.busy || !s.board || !A.el.overlay.hidden) { startHint(); return; }
      var move = s.board.findHint();
      if (!move) return;
      var els = move.map(function (p) { return tileElAt(p.r, p.c); }).filter(Boolean);
      els.forEach(function (el) { el.classList.add('hint'); });
      hintTiles = els;
      hintTimer = setTimeout(function () { clearHint(); startHint(); }, 2800);
    }, 7000);
  }

  /* --------------------------------------------------------------- girdi */
  function bindInput() {
    var board = A.el.board;

    board.addEventListener('pointerdown', function (e) {
      var s = A.state;
      if (s.busy || !s.board || s.ended || !A.el.overlay.hidden) return;
      var tile = e.target.closest ? e.target.closest('.tile') : null;
      if (!tile) return;
      var pos = A.cellPos(tile.dataset.id);
      if (!pos) return;
      A.Sound.unlock();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, r: pos.r, c: pos.c, used: false };
      e.preventDefault();
    });

    window.addEventListener('pointermove', function (e) {
      if (!drag || drag.used || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      var threshold = Math.max(16, (A.measure() || 48) * 0.3);
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

      var tr = drag.r, tc = drag.c;
      if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
      else tr += dy > 0 ? 1 : -1;

      var b = A.state.board;
      if (!b || tr < 0 || tc < 0 || tr >= b.rows || tc >= b.cols) return;

      drag.used = true;
      var from = { r: drag.r, c: drag.c };
      drag = null;
      stopHint();
      attemptSwap(from, { r: tr, c: tc }, false);
    });

    window.addEventListener('pointerup', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag;
      drag = null;
      if (!d.used) handleTap(d.r, d.c);
    });

    window.addEventListener('pointercancel', function () { drag = null; });
    board.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    document.addEventListener('keydown', function (e) {
      var s = A.state;
      if (s.view !== 'game' || !s.board || s.busy || !A.el.overlay.hidden) return;
      var moves = {
        ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1]
      };
      var d = moves[e.key];
      if (d) {
        e.preventDefault();
        if (!kbCursor) kbCursor = { r: 0, c: 0 };
        kbCursor = {
          r: A.clamp(kbCursor.r + d[0], 0, s.board.rows - 1),
          c: A.clamp(kbCursor.c + d[1], 0, s.board.cols - 1)
        };
        markCursor(kbCursor);
        A.Sound.click();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!kbCursor) kbCursor = { r: 0, c: 0 };
        handleTap(kbCursor.r, kbCursor.c);
        markCursor(kbCursor);
      }
    });
  }

  /* --------------------------------------------------------------- ekstra */
  A.hint = startHint;
  A.stopHint = stopHint;

  /* ---------------------------------------------------------- başlatma */
  function updateSoundUI() {
    [A.$('soundBtn'), A.$('soundBtnGame')].forEach(function (btn) {
      if (!btn) return;
      btn.classList.toggle('muted', !A.state.sound);
      btn.title = A.state.sound ? 'Sesi kapat' : 'Sesi aç';
    });
    [A.$('voiceBtn'), A.$('voiceBtnGame')].forEach(function (btn) {
      if (!btn) return;
      btn.classList.toggle('muted', !A.state.voice);
      btn.classList.toggle('on-gold', !!A.state.sound && !!A.state.voice);
      btn.title = A.state.voice ? 'Nida sesi açık (sözsüz nidalar)' : 'Nida sesi kapalı';
      btn.setAttribute('aria-label', btn.title);
    });
  }

  /* -------------------------------------------------- günlük ödül / görevler */
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* Bugünün görev kaydı. Tarih değişince kendiliğinden sıfırlanır; böylece
     "Bugünün Hedefleri" gerçekten her gün yenilenir (eskiden yalnızca kariyer
     istatistiklerini gösteriyordu, sıfırlanmıyordu).
     • levels: { bölümNo: yıldız } — aynı bölümü tekrar oynamak ilerlemeyi
       şişirmez, ama dün oynanan bölüm bugünün sayacına girmez.
     • hard  : { bölümNo: true }   — kurukafa bölümleri. */
  function dailyState() {
    var s = A.state;
    var k = todayKey();
    if (!s.daily || s.daily.date !== k) {
      s.daily = { date: k, levels: {}, hard: {}, claim: {} };
      A.save();
    }
    if (!s.daily.levels) s.daily.levels = {};
    if (!s.daily.hard) s.daily.hard = {};
    if (!s.daily.claim) s.daily.claim = {};
    return s.daily;
  }

  var DAILY_MISSIONS = [
    { id: 'levels', need: 5, reward: 80, icon: '✦', ui: 'seal', label: 'Bölüm tamamla' },
    { id: 'stars', need: 12, reward: 120, icon: '★', ui: 'star', label: 'Yıldız topla' },
    { id: 'hard', need: 2, reward: 200, icon: '♛', ui: 'crown', label: 'Kurukafa bölümü bitir' }
  ];

  function dailyValue(d, id) {
    if (id === 'levels') return Object.keys(d.levels).length;
    if (id === 'hard') return Object.keys(d.hard).length;
    if (id === 'stars') {
      var sum = 0;
      Object.keys(d.levels).forEach(function (k) { sum += d.levels[k] || 0; });
      return sum;
    }
    return 0;
  }

  function dailyDone(d, m) { return dailyValue(d, m.id) >= m.need; }

  /* Bölüm sonu penceresinde görev ilerlemesini tek satırda gösterir. */
  function dailyLine() {
    var d = dailyState();
    var parts = [];
    DAILY_MISSIONS.forEach(function (m) {
      var v = dailyValue(d, m.id);
      parts.push(m.icon + ' ' + Math.min(v, m.need) + '/' + m.need);
    });
    var ready = DAILY_MISSIONS.some(function (m) {
      return dailyDone(d, m) && !d.claim[m.id];
    });
    return '<p class="daily-line' + (ready ? ' ready' : '') + '">' +
      'Bugünün görevleri · ' + parts.join(' · ') +
      (ready ? ' · <b>Ödül hazır!</b>' : '') + '</p>';
  }

  /* Harita alt çubuğundaki görev düğmesinde "alınacak ödül var" noktası */
  A.refreshDailyDot = function () {
    var btn = A.$('questsBtn') || A.$('dailyBtn');
    if (!btn) return;
    var d = dailyState();
    var ready = DAILY_MISSIONS.some(function (m) {
      return dailyDone(d, m) && !d.claim[m.id];
    });
    btn.classList.toggle('has-dot', !!ready);
  };

  function openQuests() {
    var s = A.state;
    var d = dailyState();

    function row(m) {
      var have = Math.min(dailyValue(d, m.id), m.need);
      var done = have >= m.need;
      var claimed = !!d.claim[m.id];
      var pct = m.need ? Math.round(have / m.need * 100) : 0;
      var right = claimed
        ? '<b class="q-claimed">Alındı</b>'
        : (done
          ? '<button class="q-take" data-quest="' + m.id + '">+' + m.reward + ' <span class="coin-ico" aria-hidden="true"></span></button>'
          : '<b>' + have + '/' + m.need + '</b>');
      return '<li class="ls-goal' + (done ? ' done' : '') + '">' +
        '<span class="ls-ico">' + (ic(m.ui) || m.icon) + '</span>' +
        '<span class="ls-lbl">' + m.label + '<i class="q-bar"><span style="width:' + pct + '%"></span></i></span>' +
        right + '</li>';
    }

    A.openModal(
      A.menuBadge('quests') +
      '<div class="eyebrow">Saray Görevleri · Bugün</div>' +
      '<h2>Bugünün Hedefleri</h2>' +
      '<p class="lede">Her gün tazelenen üç görev. Gece yarısı yeniden kurulur.</p>' +
      '<ul class="ls-goals">' + DAILY_MISSIONS.map(row).join('') + '</ul>' +
      (global.BaklavaMeta ? global.BaklavaMeta.questsHtml() : '') +
      '<div class="actions"><button class="btn soft wide" id="qClose">' + btnIc('close') + 'Kapat</button></div>',
      'quests'
    );
    if (global.BaklavaMeta) {
      try { global.BaklavaMeta.bindQuests(A.el.modal); } catch (e) {}
    }

    Array.prototype.forEach.call(
      A.el.modal.querySelectorAll('[data-quest]'),
      function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-quest');
          var m = DAILY_MISSIONS.filter(function (x) { return x.id === id; })[0];
          if (!m || d.claim[id] || !dailyDone(d, m)) return;
          d.claim[id] = true;
          s.coins += m.reward;
          A.save();
          A.updateChrome();
          A.refreshDailyDot();
          A.Sound.reward();
          A.toast('+' + m.reward + ' altın! Görev tamam.', 1900);
          openQuests();          /* liste tazelensin */
        });
      }
    );

    A.bindModal('qClose', function () { A.closeModal(); });
  }

  function openDailyGift() {
    var s = A.state;
    var claimed = s.dailyGift === todayKey();
    var reward = 60;
    A.Sound.click();

    if (claimed) {
      A.openModal(
        A.menuBadge('check', 'green') +
        '<div class="eyebrow">Günlük Ödül</div>' +
        '<h2>Bugünkü İkram Alındı</h2>' +
        '<p class="lede">Yarın yeni bir tepsi gelecek. Saray sofrası her gün bereketlidir.</p>' +
        '<div class="stat-grid">' +
          '<div class="stat"><span>Altın</span><strong>' + A.fmt(s.coins) + '<span class="coin-ico" aria-hidden="true"></span></strong></div>' +
          '<div class="stat"><span>Can</span><strong>' + s.lives + ' / ' + A.MAX_LIVES + '</strong></div>' +
        '</div>' +
        '<div class="actions"><button class="btn soft wide" id="dgClose">' + btnIc('close') + 'Kapat</button></div>',
        'daily'
      );
      A.bindModal('dgClose', function () { A.closeModal(); });
      return;
    }

    A.openModal(
      A.menuBadge('gift') +
      '<div class="eyebrow">Günlük Ödül</div>' +
      '<h2>Bugünün İkramı</h2>' +
      '<p class="lede">Her gün bir ikram: 60 saray altını ve dolu bir can.</p>' +
      '<div class="gift-chips">' +
        '<span class="gift-chip"><span class="coin-ico" aria-hidden="true"></span>+60 Altın</span>' +
        '<span class="gift-chip"><span class="gh" aria-hidden="true">❤</span>+1 Can</span>' +
      '</div>' +
      '<div class="actions">' +
        '<button class="btn reward wide" id="dgTake">' + btnIc('gift') + 'İkramı Al</button>' +
        '<button class="btn ghost wide" id="dgLater">Sonra</button>' +
      '</div>',
      'daily'
    );
    A.bindModal('dgTake', function () {
      s.dailyGift = todayKey();
      s.coins += reward;
      s.lives = Math.min(A.MAX_LIVES, s.lives + 1);
      A.save();
      A.updateChrome();
      A.Sound.reward();
      A.Nida.say('reward');
      A.closeModal();
      A.toast('+60 altın ve +1 can! Afiyet olsun.', 2000);
    });
    A.bindModal('dgLater', function () { A.closeModal(); });
  }

  function openSettings() {
    var s = A.state;
    A.openModal(
      A.menuBadge('gear') +
      '<div class="eyebrow">Ayarlar</div>' +
      '<h2>Saray Düzeni</h2>' +
      '<div class="set-rows">' +
        '<label class="set-row"><span class="set-ico" aria-hidden="true">' + ic('music') + '</span>' +
          '<span class="set-lbl"><b>Ses efektleri</b><i>Dokunuş, eşleşme ve patlama sesleri</i></span>' +
          '<input type="checkbox" id="setSound"' + (s.sound ? ' checked' : '') + '></label>' +
        '<label class="set-row"><span class="set-ico" aria-hidden="true">' + ic('megaphone') + '</span>' +
          '<span class="set-lbl"><b>Nida sesi (sözsüz)</b><i>Anlatıcının kısa nidaları</i></span>' +
          '<input type="checkbox" id="setVoice"' + (s.voice ? ' checked' : '') + '></label>' +
        '<label class="set-row"><span class="set-ico" aria-hidden="true">' + ic('palette') + '</span>' +
          '<span class="set-lbl"><b>Renk körü modu</b><i>Tatlıların köşesine ayırt edici işaret ekler</i></span>' +
          '<input type="checkbox" id="setCB"' + (global.BaklavaMeta && global.BaklavaMeta.meta().cb ? ' checked' : '') + '></label>' +
      '</div>' +
      '<p class="set-note">İlerlemen bu cihazda saklanır. Canların 30 dakikada bir yenilenir.</p>' +
      '<div class="actions">' +
        '<button class="btn soft wide" id="setHelp">' + btnIc('book') + 'Nasıl Oynanır?</button>' +
        '<button class="btn soft wide" id="setAccount">' + btnIc('user') + 'Hesap ve Bulut Kayıt</button>' +
        '<button class="btn soft wide" id="setPrivacy">' + btnIc('lock') + 'Gizlilik Politikası</button>' +
        '<button class="btn soft wide" id="setAdPrefs">' + btnIc('sliders') + 'Reklam Tercihleri</button>' +
        '<button class="btn ghost wide" id="setReset">' + btnIc('trash') + 'İlerlemeyi Sıfırla</button>' +
        '<button class="btn wide" id="setClose">' + btnIc('close') + 'Kapat</button>' +
      '</div>', 'settings'
    );
    var snd = A.el.modal.querySelector('#setSound');
    if (snd) snd.addEventListener('change', function () {
      s.sound = snd.checked; A.save(); updateSoundUI();
      if (s.sound) { A.Sound.unlock(); A.Sound.click(); } else A.Nida.stop();
    });
    var vc = A.el.modal.querySelector('#setVoice');
    if (vc) vc.addEventListener('change', function () {
      s.voice = vc.checked; A.save(); updateSoundUI();
      if (s.voice) { A.Sound.unlock(); A.Nida.say('hello'); } else A.Nida.stop();
    });
    var cbb = A.el.modal.querySelector('#setCB');
    if (cbb) cbb.addEventListener('change', function () {
      if (!global.BaklavaMeta) return;
      var mm = global.BaklavaMeta.meta();
      mm.cb = cbb.checked;
      A.save();
      global.BaklavaMeta.applyColorBlind();
    });
    A.bindModal('setHelp', function () { showHelp(); });
    A.bindModal('setPrivacy', function () { showPrivacy(); });
    A.bindModal('setAdPrefs', function () {
      /* Google UMP: kullanıcı rızasını istediği zaman değiştirebilmeli */
      var M = global.BaklavaAdMob;
      if (M && M.isNative && M.isNative() && M.configured && M.configured()) {
        var P = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.AdMob;
        if (P && P.showPrivacyOptionsForm) {
          P.showPrivacyOptionsForm().then(function () {
            A.toast('Reklam tercihleri güncellendi.', 1800);
          }).catch(function () { A.toast('Tercihler şu an açılamıyor.', 1800); });
          return;
        }
      }
      A.toast('Reklam tercihleri bu sürümde geçerli değil.', 1800);
    });
    A.bindModal('setAccount', function () { A.closeModal(); openAccount(); });
    A.bindModal('setReset', function () {
      if (!window.confirm('Tüm ilerleme silinsin mi? Bu işlem geri alınamaz.')) return;
      try { localStorage.removeItem('baklavaCrash.v2'); } catch (e) {}
      location.reload();
    });
    A.bindModal('setClose', function () { A.closeModal(); });
  }

  /* Gizlilik politikası: native kabukta uygulamadan çıkılmaz (App Store
     5.1.1 — politika uygulama içinden okunabilmeli). */
  function showPrivacy() {
    var native = !!(global.Capacitor && global.Capacitor.isNativePlatform &&
      global.Capacitor.isNativePlatform());
    if (!native) { window.open('privacy.html', '_blank'); return; }
    A.openModal(
      A.menuBadge('lock', 'silver sm') +
      '<div class="eyebrow">Gizlilik</div>' +
      '<h2>Gizlilik Politikası</h2>' +
      '<div class="privacy-frame"><iframe src="privacy.html" title="Gizlilik Politikası" loading="lazy"></iframe></div>' +
      '<div class="actions" style="margin-top:12px">' +
        '<button class="btn wide" id="privacyClose">' + btnIc('close') + 'Kapat</button>' +
      '</div>', 'privacy'
    );
    A.bindModal('privacyClose', function () { A.closeModal(); });
  }

  A.showPrivacy = showPrivacy;

  function openBuyLives() {
    var s = A.state;
    A.openModal(
      A.menuBadge('heart', 'rose') +
      '<div class="eyebrow">Saray Dükkânı</div>' +
      '<h2>Can İkramı</h2>' +
      '<p class="lede">Canların 30 dakikada bir yenilenir; dilersen altınla hemen doldur.</p>' +
      '<div class="stat-grid">' +
        '<div class="stat"><span>Can</span><strong>' + s.lives + ' / ' + A.MAX_LIVES + '</strong></div>' +
        '<div class="stat"><span>Altın</span><strong>' + A.fmt(s.coins) + ' <span class="coin-ico" aria-hidden="true"></span></strong></div>' +
      '</div>' +
      '<div class="actions">' +
        '<button class="btn wide" id="blOne">' + btnIc('heart') + '1 Can · 60 <span class="coin-ico" aria-hidden="true"></span></button>' +
        '<button class="btn soft wide" id="blFive">' + btnIc('heart') + '5 Can · 200 <span class="coin-ico" aria-hidden="true"></span></button>' +
        '<button class="btn ghost wide" id="blClose">' + btnIc('close') + 'Kapat</button>' +
      '</div>', 'lives'
    );
    A.bindModal('blOne', function () {
      if (!A.spendCoins(60)) { A.toast('Yeterli altın yok.'); return; }
      A.addLife(1); A.Sound.reward(); A.toast('Bir can eklendi.', 1500);
    });
    A.bindModal('blFive', function () {
      if (!A.spendCoins(200)) { A.toast('Yeterli altın yok.'); return; }
      A.state.lives = A.MAX_LIVES; A.state.lastLifeAt = Date.now();
      A.save(); A.updateChrome(); A.Sound.reward(); A.toast('Canlar doldu!', 1600);
    });
    A.bindModal('blClose', function () { A.closeModal(); });
  }

  function openBuyCoins() {
    var s = A.state;
    A.openModal(
      A.menuBadge('coin') +
      '<div class="eyebrow">Saray Hazinesi</div>' +
      '<h2>Altın Kazan</h2>' +
      '<p class="lede">Bölüm geçtikçe altın kazanırsın. Reklam izleyerek hazineyi doldurabilirsin.</p>' +
      '<div class="stat-grid">' +
        '<div class="stat"><span>Altın</span><strong>' + A.fmt(s.coins) + ' <span class="coin-ico" aria-hidden="true"></span></strong></div>' +
        '<div class="stat"><span>Yıldız</span><strong>' + s.totalStars + ' ★</strong></div>' +
      '</div>' +
      '<div class="actions">' +
        '<button class="btn reward wide" id="bcAd"><span class="reward-tag">AD</span>Reklam İzle · +40 Altın</button>' +
        '<button class="btn ghost wide" id="bcClose">' + btnIc('close') + 'Kapat</button>' +
      '</div>', 'shop'
    );
    A.bindModal('bcAd', function () {
      A.closeModal();
      if (Ads && Ads.rewardedCoins) Ads.rewardedCoins(function () { A.addCoins(40); });
      else { A.addCoins(40); A.toast('+40 altın eklendi.', 1600); }
    });
    A.bindModal('bcClose', function () { A.closeModal(); });
  }

  /* ------------------------------------------------------------ hesap / bulut */
  function syncBadge(state) {
    var map = {
      ok: { label: 'Eşitlendi', cls: 'ok' },
      idle: { label: 'Bekliyor', cls: 'idle' },
      pulling: { label: 'Alınıyor…', cls: 'busy' },
      pushing: { label: 'Gönderiliyor…', cls: 'busy' },
      signing: { label: 'Hesap açılıyor…', cls: 'busy' },
      syncing: { label: 'Eşitleniyor…', cls: 'busy' },
      offline: { label: 'Çevrimdışı', cls: 'warn' },
      off: { label: 'Kapalı', cls: 'idle' }
    };
    var m = map[state] || map.idle;
    return '<i class="sync-dot ' + m.cls + '"></i>' + m.label;
  }

  function openAccount() {
    var SM = global.BaklavaSave;
    var GC = global.BaklavaGameCenter;
    var s = A.state;
    if (!SM) { A.toast('Kayıt modülü yüklenmedi.', 1800); return; }

    var st = SM.status();
    var gcAvailable = !!(GC && GC.available && GC.available());
    var gcUser = GC && GC.user ? GC.user() : null;
    var native = !!(global.Capacitor && global.Capacitor.isNativePlatform && global.Capacitor.isNativePlatform());

    var html = '<div class="account-sheet">' +
      A.menuBadge(st.signedIn ? 'cloud' : 'user') +
      '<div class="eyebrow">Hesap</div>' +
      '<h2>' + (st.signedIn ? 'Bulut Kaydın Açık' : 'İlerlemeni Koru') + '</h2>' +
      '<p class="lede">' +
        (st.signedIn
          ? 'Bu hesap cihazlar arasında eşitlenir. Oyun kodun ile yeni bir cihazdan aynı ilerlemeye dönebilirsin.'
          : 'Hesap açmadan da oynayabilirsin. Hesap açarsan ilerlemen buluta yedeklenir ve cihaz değiştirdiğinde kaybolmaz.') +
      '</p>';

    /* --- durum kartı --- */
    html += '<div class="acc-card">' +
      '<div class="acc-row"><span>' + ic('map') + 'Bölüm</span><b>' + s.unlocked + ' / 500</b></div>' +
      '<div class="acc-row"><span>' + ic('star') + 'Yıldız</span><b>' + (s.totalStars || 0) + ' ' + ic('star') + '</b></div>' +
      '<div class="acc-row"><span>' + ic('cloud') + 'Bulut</span><b>' + syncBadge(st.cloud) + '</b></div>';

    if (gcAvailable) {
      html += '<div class="acc-row"><span>' + ic('trophy') + 'Game Center</span><b>' +
        (gcUser ? syncBadge('ok') + ' · ' + gcUser.displayName : syncBadge('idle') + ' · bağlı değil') +
        '</b></div>';
    }
    if (st.lastSyncAt) {
      var d = new Date(st.lastSyncAt);
      html += '<div class="acc-row"><span>' + ic('clock') + 'Son eşitleme</span><b>' +
        ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + '</b></div>';
    }
    html += '</div>';

    /* --- hesap kodu --- */
    if (st.signedIn) {
      html += '<div class="acc-codebox">' +
        '<span class="acc-codelabel">Oyun kodun</span>' +
        '<b class="acc-code">' + (st.code || '····-····').replace(/^(.{4})(.{4})$/, '$1-$2') + '</b>' +
        '<i>Bu kodu yeni cihazda "Kod ile bağlan" alanına gir.</i>' +
      '</div>';
    }

    /* --- butonlar --- */
    html += '<div class="actions">';

    if (!st.signedIn) {
      if (st.cloudConfigured) {
        html += '<button class="btn wide" id="accCreate">' + btnIc('cloud') + 'Bulut Kaydı Başlat</button>';
      } else {
        html += '<button class="btn soft wide" id="accUnavailable" disabled>' + btnIc('cloud') + 'Bulut sunucusu yapılandırılmadı</button>';
      }
      html += '<button class="btn soft wide" id="accLink">' + btnIc('key') + 'Kod ile Bağlan</button>';
      html += '<button class="btn ghost wide" id="accTransfer">' + btnIc('share') + 'Kayıt Kodu ile Taşı</button>';
    } else {
      html += '<button class="btn wide" id="accSync">' + btnIc('refresh') + 'Şimdi Eşitle</button>';
      html += '<button class="btn soft wide" id="accLink">' + btnIc('key') + 'Başka Cihazdan Bağlan</button>';
      html += '<button class="btn ghost wide" id="accTransfer">' + btnIc('share') + 'Kayıt Kodu ile Taşı</button>';
      html += '<button class="btn ghost wide" id="accSignOut">' + btnIc('signout') + 'Bu Cihazdan Çık</button>';
    }

    if (gcAvailable) {
      html += '<button class="btn soft wide" id="accGC">' + btnIc('trophy') +
        (gcUser ? 'Lider Tablosunu Aç' : 'Game Center’a Bağlan') + '</button>';
    }

    html += '<button class="btn ghost wide" id="accClose">' + btnIc('close') + 'Kapat</button>' +
      '</div>';

    if (st.error) {
      html += '<p class="acc-err">' + st.error.slice(0, 140) + '</p>';
    }

    html += '</div>';

    A.openModal(html, 'account');

    /* -- eylemler -- */
    A.bindModal('accClose', function () { A.closeModal(); });

    A.bindModal('accCreate', function () {
      A.closeModal();
      askName('Bulut kaydı başlatılıyor…');
    });

    A.bindModal('accLink', function () { openLinkCode(); });

    A.bindModal('accTransfer', function () { openTransfer(); });

    A.bindModal('accSync', function () {
      var btn = A.el.modal.querySelector('#accSync');
      if (btn) { btn.disabled = true; btn.textContent = 'Eşitleniyor…'; }
      SM.sync().then(function (r) {
        A.Sound.reward();
        A.toast(r && r.provider === 'gamecenter' ? 'Game Center ile eşitlendi.' : 'Bulut kaydı eşitlendi.', 1800);
        if (A.Map) A.Map.render();
        openAccount();
      }).catch(function (e) {
        A.toast('Eşitleme başarısız: ' + String(e && e.message || e).slice(0, 60), 2600);
        openAccount();
      });
    });

    A.bindModal('accSignOut', function () {
      if (!global.confirm('Bu cihazdan çıkılsın mı? Yerel ilerlemen silinmez, sadece bulut bağlantısı kesilir.')) return;
      try { localStorage.removeItem('baklavaCrash.account'); } catch (e) {}
      A.closeModal();
      A.toast('Bulut bağlantısı kesildi. Yerel ilerleme duruyor.', 2200);
      setTimeout(function () { location.reload(); }, 900);
    });

    A.bindModal('accGC', function () {
      if (gcUser) {
        GC.showLeaderboard().catch(function () {});
        return;
      }
      GC.authenticate().then(function (u) {
        if (u) {
          A.Sound.reward();
          A.toast('Game Center: ' + u.displayName, 2000);
          SM.syncGameCenter().catch(function () {}).then(openAccount);
        } else {
          A.toast('Game Center oturumu açılamadı.', 2200);
        }
      });
    });
  }

  function askName(title) {
    A.openModal(
      A.menuBadge('user', 'sm') +
      '<div class="eyebrow">Hesap</div>' +
      '<h2>Adın Ne?</h2>' +
      '<p class="lede">Lider tablosunda ve hesabında görünecek. İstediğin zaman değiştirebilirsin.</p>' +
      '<input class="acc-input" id="accName" maxlength="24" placeholder="Tatlı Dostu" autocomplete="nickname">' +
      '<div class="actions">' +
        '<button class="btn wide" id="accNameOk">Hesabı Aç</button>' +
        '<button class="btn ghost wide" id="accNameCancel">Vazgeç</button>' +
      '</div>', 'account'
    );
    A.bindModal('accNameCancel', function () { A.closeModal(); });
    A.bindModal('accNameOk', function () {
      var el = A.el.modal.querySelector('#accName');
      var name = (el && el.value || '').trim() || 'Tatlı Dostu';
      A.closeModal();
      A.toast(title || 'Hesap açılıyor…', 1600);
      global.BaklavaSave.createAccount(name).then(function (acc) {
        A.Sound.reward();
        A.toast('Hesap açıldı! Oyun kodun: ' + (acc.code || '…'), 2800);
        openAccount();
      }).catch(function () { openAccount(); });
    });
    var inp = A.el.modal.querySelector('#accName');
    if (inp) setTimeout(function () { inp.focus(); }, 120);
  }

  function openLinkCode() {
    A.openModal(
      A.menuBadge('key', 'sm') +
      '<div class="eyebrow">Hesap</div>' +
      '<h2>Kod ile Bağlan</h2>' +
      '<p class="lede">Diğer cihazındaki 8 haneli oyun kodunu gir. İlerlemen bu cihaza indirilir.</p>' +
      '<input class="acc-input acc-input-code" id="accCode" maxlength="12" placeholder="ABCD-2345" autocomplete="off" spellcheck="false">' +
      '<div class="actions">' +
        '<button class="btn wide" id="accCodeOk">Bağlan</button>' +
        '<button class="btn ghost wide" id="accCodeCancel">Vazgeç</button>' +
      '</div>', 'account'
    );
    A.bindModal('accCodeCancel', function () { A.closeModal(); });
    A.bindModal('accCodeOk', function () {
      var el = A.el.modal.querySelector('#accCode');
      var code = (el && el.value || '').trim();
      if (!code) return;
      A.closeModal();
      A.toast('Bağlanıyor…', 1600);
      global.BaklavaSave.linkByCode(code).then(function () {
        A.Sound.reward();
        A.toast('Hesaba bağlandı, ilerleme indirildi.', 2200);
        setTimeout(function () { location.reload(); }, 700);
      }).catch(function (e) {
        A.toast('Kod bulunamadı veya sunucu kapalı.', 2400);
        openAccount();
      });
    });
    var inp = A.el.modal.querySelector('#accCode');
    if (inp) setTimeout(function () { inp.focus(); }, 120);
  }

  function openTransfer() {
    var SM = global.BaklavaSave;
    A.openModal(
      A.menuBadge('share', 'sm') +
      '<div class="eyebrow">Hesap</div>' +
      '<h2>Kayıt Kodu ile Taşı</h2>' +
      '<p class="lede">İnternet gerekmez. Kodu kopyala, yeni cihazda yapıştır.</p>' +
      '<div class="actions">' +
        '<button class="btn soft wide" id="trExport">Kodu Göster ve Kopyala</button>' +
        '<button class="btn soft wide" id="trImport">Kodu Yapıştır ve Yükle</button>' +
        '<button class="btn ghost wide" id="trClose">Kapat</button>' +
      '</div>' +
      '<textarea class="acc-textarea" id="trArea" rows="6" placeholder="Kayıt kodu buraya gelir…" spellcheck="false"></textarea>', 'account'
    );
    A.bindModal('trClose', function () { A.closeModal(); });
    A.bindModal('trExport', function () {
      var area = A.el.modal.querySelector('#trArea');
      if (!area) return;
      area.value = SM.exportCode();
      area.focus(); area.select();
      try { document.execCommand('copy'); A.toast('Kod kopyalandı.', 1600); }
      catch (e) { A.toast('Kodu elle kopyala.', 1800); }
    });
    A.bindModal('trImport', function () {
      var area = A.el.modal.querySelector('#trArea');
      var txt = (area && area.value || '').trim();
      if (!txt) { A.toast('Önce kodu yapıştır.', 1600); return; }
      try {
        SM.importCode(txt);
        A.Sound.reward();
        A.closeModal();
        A.toast('Kayıt yüklendi.', 1800);
        setTimeout(function () { location.reload(); }, 700);
      } catch (e) {
        A.toast('Kod geçersiz.', 1800);
      }
    });
  }

  function bindChrome() {
    var soundBtns = [A.$('soundBtn'), A.$('soundBtnGame')];
    soundBtns.forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener('click', function () {
        A.state.sound = !A.state.sound;
        A.save();
        updateSoundUI();
        if (A.state.sound) { A.Sound.unlock(); A.Sound.click(); A.toast('Ney yeniden çalıyor.', 1400); }
        else { A.Nida.stop(); A.toast('Ses kısıldı.', 1400); }
      });
    });

    /* Nida (sözsüz erkek vokal) sesi */
    [A.$('voiceBtn'), A.$('voiceBtnGame')].forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener('click', function () {
        A.state.voice = !A.state.voice;
        A.save();
        A.Sound.unlock();
        updateSoundUI();
        if (A.state.voice) {
          A.Nida.warm();
          A.Nida.say('hello');
          A.toast('Nida sesi açık.', 1500);
        } else {
          A.Nida.stop();
          A.toast('Nida sesi kapalı.', 1500);
        }
      });
    });

    var helpBtn = A.$('helpBtn');
    if (helpBtn) helpBtn.addEventListener('click', function () { A.Sound.click(); showHelp(); });

    var shopBtn = A.$('shopBtn');
    if (shopBtn) shopBtn.addEventListener('click', function () { A.Sound.click(); openShop(); });

    /* Hedef şeridindeki dükkân düğmesi (iPhone'da başlıktaki dükkân gizli) */
    var shopBtnGame = A.$('shopBtnGame');
    if (shopBtnGame) shopBtnGame.addEventListener('click', function () { A.Sound.click(); openShop(); });

    var backBtn = A.$('backBtn');
    if (backBtn) backBtn.addEventListener('click', function () {
      A.closeModal();
      clearInterval(tickTimer);
      Ads.stop();
      A.Nida.stop();
      A.Map.show();
    });

    var restartBtn = A.$('restartBtn');
    if (restartBtn) restartBtn.addEventListener('click', function () {
      if (A.state.busy) return;
      A.Sound.click();
      A.startLevel(A.state.level);
    });

    var mapShop = A.$('mapShopBtn');
    if (mapShop) mapShop.addEventListener('click', function () { A.Sound.click(); openShop(); });

    var gset = A.$('gameSettingsBtn');
    if (gset) gset.addEventListener('click', function () { A.Sound.click(); openSettings(); });
    var dailyBtn = A.$('dailyBtn');
    if (dailyBtn) dailyBtn.addEventListener('click', function () {
      if (global.BaklavaMeta) global.BaklavaMeta.openCalendar();
      else openDailyGift();
    });

    var questsBtn = A.$('questsBtn');
    if (questsBtn) questsBtn.addEventListener('click', function () { A.Sound.click(); openQuests(); });

    var storyBtn = A.$('storyBtn');
    if (storyBtn) storyBtn.addEventListener('click', function () {
      A.Sound.click();
      if (global.BaklavaStory) global.BaklavaStory.openJournal();
    });

    var settingsBtn = A.$('settingsBtn');
    if (settingsBtn) settingsBtn.addEventListener('click', function () { A.Sound.click(); openSettings(); });

    var buyLifeBtn = A.$('buyLifeBtn');
    if (buyLifeBtn) buyLifeBtn.addEventListener('click', function (e) { e.stopPropagation(); A.Sound.click(); openBuyLives(); });

    var buyCoinBtn = A.$('buyCoinBtn');
    if (buyCoinBtn) buyCoinBtn.addEventListener('click', function (e) { e.stopPropagation(); A.Sound.click(); openBuyCoins(); });

    var profileChip = A.$('profileChip');
    if (profileChip) profileChip.addEventListener('click', function () { A.Sound.click(); openAccount(); });

    var mapHelp = A.$('mapHelpBtn');
    if (mapHelp) mapHelp.addEventListener('click', function () { A.Sound.click(); showHelp(); });

    document.addEventListener('pointerdown', function once() {
      A.Sound.unlock();
      document.removeEventListener('pointerdown', once);
    });

    var resizeT = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(A.resizeTiles, 120);
    });

    setInterval(function () {
      A.regenLives();
      A.updateChrome();
    }, 20000);
  }

  function showHelp() {
    var s = A.state;
    var list = s.cfg ? D.sweetsForLevel(s.cfg) : D.sweets.map(function (x, i) { return i; });
    var samples = list.map(function (i) {
      return '<img src="' + R.sprite(i, null) + '" alt="' + D.sweets[i].name + '" title="' + D.sweets[i].name + '">';
    }).join('');

    var rowIcon = '<img src="' + R.sprite(0, 'row') + '" alt="Şerbet Fıskiyesi">';
    var squareIcon = '<img src="' + R.sprite(3, 'square') + '" alt="Kare Baklava">';
    var burstIcon = '<img src="' + R.sprite(1, 'burst') + '" alt="Közde Künefe">';
    var colorIcon = '<img src="' + R.sprite(2, 'color') + '" alt="Altın Tepsi">';

    A.openModal(
      A.menuBadge('book') +
      '<div class="eyebrow">Tatlı Usulü</div>' +
      '<h2>Nasıl Oynanır?</h2>' +
      '<p class="lede">“Tatlı yiyelim, tatlı konuşalım.”</p>' +
      '<div class="swatch-row">' + samples + '</div>' +
      '<div class="rule"><span class="r-ico">' + (ic('sparkle') || '✥') + '</span><span>Aynı tatlıdan <b>üç veya daha fazlasını</b> yan yana getir. Dokun, kaydır ya da iki komşu tatlıyı sırayla seç.</span></div>' +
      '<div class="rule">' + rowIcon + '<span><b>Dörtlü sıra</b> <b>Şerbet Fıskiyesi</b> doğurur; tüm satırı ya da sütunu şerbet gibi temizler.</span></div>' +
      '<div class="rule">' + squareIcon + '<span><b>Kare dörtlü (2×2)</b> altın çerçeveli <b>Kare Baklava</b> doğurur; çevresindeki 5×5 alanı tek seferde patlatır.</span></div>' +
      '<div class="rule">' + burstIcon + '<span><b>L / T biçiminde beşli</b> <b>Közde Künefe</b> olur; çevresindeki 3×3 alanı iki kez patlatır.</span></div>' +
      '<div class="rule">' + colorIcon + '<span><b>Düz beşli</b> <b>Altın Tepsi</b> olur; bir tatlıyla değiştirince o türün tamamı temizlenir.</span></div>' +
      '<div class="rule">' + rowIcon + '<span><b>Tatlı komboları:</b> iki özel tatlıyı birleştir — <b>Şerbet Kavşağı</b> (satır+sütun), <b>Çifte Şerbet</b> (iki hat), <b>Közde Şölen</b> (5×5), <b>Baklava Sofrası</b> (7×7), <b>Şerbet Fışkırması</b> (üç hat), <b>Baklava Fıskiyesi</b>, <b>Saray Ziyafeti</b> ve <b>Altın Tepsi</b>yle <b>Sultan Sofrası</b> (tüm tahta).</span></div>' +
      '<div class="rule"><span class="r-ico">' + (ic('target') || '◆') + '</span><span><b>Buzlu tatlı</b> ince buz içindedir; o kare eşleşince buz çözülür. <b>Zincir</b> kaymayı engeller, <b>kaya</b> sadece patlamayla kırılır, <b>karamel</b> her turda yayılır.</span></div>' +
      '<div class="rule"><span class="r-ico">' + (ic('flag') || '◍') + '</span><span><b>Kaymak</b> gibi malzemeleri en alt sıradan aşağı düşürerek topla.</span></div>' +
      '<div class="rule"><span class="r-ico">' + (ic('undo') || '↶') + '</span><span><b>Geri Al</b> (20 altın) son hamleyi geri sarar; <b>Karıştır</b> (30 altın) tahtayı yeniden dizer. Bölüm başında seçtiğin <b>başlangıç jokeri</b> tahtaya özel tatlı koyar.</span></div>' +
      '<div class="rule"><span class="r-ico">' + (ic('palette') || '◐') + '</span><span>Ayarlardan <b>renk körü modu</b> açabilir, ses ve anlatıcıyı kısabilirsin.</span></div>' +
      '<div class="actions" style="margin-top:14px">' +
        '<button class="btn wide" id="helpClose">' + btnIc('check') + 'Anladım, tepsiye dönelim</button>' +
      '</div>', 'help'
    );
    A.bindModal('helpClose', function () { A.closeModal(); });
  }

  A.showHelp = showHelp;
  A.openSettings = openSettings;
  A.openQuests = openQuests;
  A.openFestival = openFestival;
  A.openHunt = openHunt;
  A.openAlbum = openAlbum;
  A.showOutOfLives = showOutOfLives;

  /* Bölüm sonu penceresini oyunun kendi koduyla açmak için (test ve mağaza
     ekran görüntüsü üretimi kullanır; oyuncu akışını değiştirmez). */
  A.finishLevel = onWin;

  /* Bölgenin harita resmi oyun ekranının arkasına soluk bir doku olarak
     serilir. Tahta genişlikle sınırlı olduğu için uzun telefonlarda kalan
     alan boş beyaz kalmaz; sahne sürekliliği korunur. */
  A.setRegionBackdrop = function (level) {
    var el = A.el.gameScreen;
    if (!el || !D.regionOf) return;
    try {
      var r = D.regionOf(level || 1);
      /* Kök-göreli yol: değer css/ios.css içinde kullanıldığı için göreli
         yol stylesheet'e göre çözülürdü (css/assets/... → 404). */
      var img = r && r.bgImage ? '/' + r.bgImage.replace(/^\.?\//, '') : '';
      el.style.setProperty('--region-bg', img ? 'url("' + img + '")' : 'none');
      el.setAttribute('data-region', (r && r.key) || '');

      /* bölge levhası (yalnızca uygulamada görünür) */
      var name = A.$('regionName');
      var sub = A.$('regionSub');
      if (name && r) name.textContent = r.name;
      if (sub && r) sub.textContent = 'Dünya ' + r.index + ' · Bölüm ' + r.from + '–' + r.to;
    } catch (e) { /* yoksay */ }
  };

  function showIntro() {
    A.state.seenIntro = true;
    A.save();
    /* Hikâye varsa ilk ziyaret üç sayfalık önsözle açılır; yoksa eski karşılama. */
    if (global.BaklavaStory) {
      global.BaklavaStory.openPrologue(function () { /* haritaya dönüldü */ }, function () { showHelp(); });
      return;
    }
    var sw = D.sweets.map(function (x, i) {
      return '<img src="' + R.sprite(i, null) + '" alt="' + x.name + '">';
    }).join('');

    A.openModal(
      '<div class="modal-brand"><img src="assets/brand/logo-192.png" alt="Baklava Crush" width="96" height="96"></div>' +
      '<div class="eyebrow">Hoş geldin, tatlı dostu</div>' +
      '<h2>Baklava Crush</h2>' +
      '<p class="lede">Beyaz mermer, gümüş ve altın işlemeli saray sofrası. Baklava, fıstıklı lokum, künefe, tulumba, revani… 500 bölüm seni bekliyor.</p>' +
      '<div class="swatch-row">' + sw + '</div>' +
      '<p class="lede" style="margin-top:12px">Eşleştir, engelleri temizle, kaymak düşür. Büyük kombolarda tok bir nida yükselecek: “Hah!”</p>' +
      '<div class="actions">' +
        '<button class="btn wide" id="introStart">' + btnIc('map') + 'Saray Haritasına Git</button>' +
        '<button class="btn soft wide" id="introHelp">' + btnIc('book') + 'Önce Kuralları Göreyim</button>' +
      '</div>', 'intro'
    );
    A.bindModal('introStart', function () { A.closeModal(); });
    A.bindModal('introHelp', function () { showHelp(); });
  }

  /* ================================================================
     KARŞILAMA EKRANI — logo ile ilk açılış
     İlk ziyarette tam ekran logo gösterir; butonla kapanır ve
     tanıtım penceresine geçer. Sonraki ziyaretlerde atlanır.
     ================================================================ */
  function bindWelcome() {
    var ws = A.el.welcomeScreen;
    var btn = document.getElementById('welcomeStart');
    if (!ws || !btn) return;

    /* Oyunun açılış ekranı: HER YENİ OTURUMDA göster.
       Aynı sekmede yenileme atlanır (oyun oynarken rahatsız etmez);
       sekmeyi kapatıp açınca logo tekrar karşılar. */
    var seenThisSession = false;
    try { seenThisSession = sessionStorage.getItem('bcWelcome') === '1'; } catch (e) {}
    if (seenThisSession) { ws.classList.add('hidden'); return; }

    ws.classList.remove('hidden');

    /* oyun hazırlanana kadar buton beklemede */
    var label = btn.querySelector('.ws-text');
    var armed = false;
    var arm = function () {
      armed = true;
      btn.disabled = false;
      btn.classList.remove('is-waiting');
      if (label) label.textContent = 'Oyuna Başla';
    };
    if (R && typeof R.whenReady === 'function') R.whenReady().then(arm, arm);
    else arm();

    var dismiss = function () {
      if (!armed) return;
      ws.classList.add('hidden');
      try { sessionStorage.setItem('bcWelcome', '1'); } catch (e) {}
      A.state.seenWelcome = true;
      A.save();
      /* tanıtım yalnızca hayatındaki ilk ziyarette */
      if (!A.state.seenIntro) showIntro();
    };

    btn.addEventListener('click', dismiss);

    /* klavye: Enter / Space */
    ws.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dismiss(); }
    });
  }

  function init() {
    A.initElements();
    A.load();
    if (global.BaklavaMeta) {
      try { global.BaklavaMeta.init(); A.updateChrome(); } catch (e) {}
    }
    seedInventory();
    A.initPetals();
    updateSoundUI();
    A.Nida.warm();

    /* hesap / bulut kayıt: yerel kayıt yüklendikten SONRA başlat */
    if (global.BaklavaSave) global.BaklavaSave.init();

    bindInput();
    bindChrome();
    bindExtraTools();
    A.showScreen('map');
    A.updateChrome();

    /* Karşılama ekranı: ilk ziyarette logoyla açılır */
    bindWelcome();

    /* Tatlı görselleri yüklenmeden harita/karolar boş görünmesin. */
  R.whenReady().then(function () {
      A.Map.render();
      A.updateChrome();
      if (!A.state.seenIntro && A.state.seenWelcome) showIntro();
      setTimeout(A.resizeTiles, 60);
    });

    window.addEventListener('load', function () { A.resizeTiles(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
