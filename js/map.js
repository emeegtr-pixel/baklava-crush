/* ==========================================================================
   Baklava Crush — Saray Haritası API'si (10 dünya · 500 bölüm)
   ---------------------------------------------------------------------------
   Görsel motor js/worldmap.js içindedir (tek parça 2.5D perspektif koridor,
   4 paralaks katman). Bu dosya oyunun beklediği Map arayüzünü sağlar:
   bölüm penceresi, gizli bonus bölüm, dünya tanıtımı, kaydırma ve sarsma.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  var D = global.BaklavaData;
  var WM = global.BaklavaWorldMap;
  var Map = {};

  function starsHtml(n) {
    var out = '';
    for (var i = 0; i < 3; i++) out += '<i class="' + (i < n ? 'on' : '') + '">★</i>';
    return '<span class="lvl-stars">' + out + '</span>';
  }

  function difficultyOf(cfg) {
    if (cfg.boss) return { label: 'Efsanevi', cls: 'diff-boss' };
    if (cfg.hard) return { label: 'Zor', cls: 'diff-hard' };
    if (cfg.moves <= 16) return { label: 'Zor', cls: 'diff-hard' };
    if (cfg.moves >= 26) return { label: 'Kolay', cls: 'diff-easy' };
    return { label: 'Normal', cls: 'diff-normal' };
  }

  /* --------------------------------------------------------------- sahne */
  Map.render = function (opts) {
    var wrap = A.el.mapPath;
    if (!wrap) return;

    if (WM) {
      if (WM.onLevel === null || WM.onLevel === undefined) WM.onLevel = Map.openLevel;
      WM.onBonus = Map.openBonus;
      WM.mount(wrap);
    }

    A.updateChrome();
    if (!opts || opts.scroll !== false) Map.scrollToCurrent();
    if (A.Ads) A.Ads.mountSlots(document.getElementById('adSlotMap'));
  };

  Map.refresh = function () {
    if (WM && WM.ready()) WM.refresh();
    A.updateChrome();
  };

  /* Mevcut bölümü görünür alana getir */
  Map.scrollToCurrent = function () {
    var n = A.state.unlocked || 1;
    setTimeout(function () { if (WM) WM.scrollToLevel(n, true); }, 60);
  };

  Map.scrollToWorld = function (index) {
    if (WM) WM.focusWorld(index);
  };

  var prePick = null;
  /* ------------------------------------------------------ bölüm penceresi */
  var GOAL_META = {
    score: { label: 'Puan hedefi' },
    jelly: { label: 'Buzlu tatlı' },
    chain: { label: 'Zincir çöz' },
    caramel: { label: 'Karamel temizle' },
    rock: { label: 'Kaya şekeri kır' },
    ingredient: { label: 'Kaymak düşür' }
  };

  Map.openLevel = function (n) {
    var s = A.state;
    var cfg = D.generateLevel(n);
    var locked = n > s.unlocked;
    var st = s.stars[n] || 0;
    var best = s.best[n] || 0;
    var diff = difficultyOf(cfg);

    if (locked) {
      A.toast('Bölüm ' + n + ' kilitli — önce ' + (n - 1) + '. bölümü tamamla.', 2200);
      Map.shakeNode(n);
      return;
    }

    var goals = cfg.goalList.map(function (g) {
      var m = GOAL_META[g.type] || GOAL_META.score;
      var ico = (D.goalIcons && D.goalIcons[g.type]) || (D.goalIcons && D.goalIcons.score) || '★';
      var val = g.count ? (g.count + ' adet') : A.fmt(cfg.target) + ' puan';
      return '<li class="ls-goal"><span class="ls-ico ' + g.type + '">' + ico + '</span>' +
        '<span class="ls-lbl">' + m.label + '</span><b>' + val + '</b></li>';
    }).join('');

    /* Joker çipleri: seçilebilir → başlangıç jokeri (1 adet harcanır) */
    var boosters = (A.D.boosters || []).map(function (b) {
      var cnt = s.inventory[b.id] || 0;
      return '<button type="button" class="ls-booster pre-boost' + (cnt ? '' : ' empty') +
        '" data-pre="' + b.id + '" title="' + b.name + ' — başlangıçta kullan" aria-pressed="false"' +
        (cnt ? '' : ' aria-disabled="true"') + '>' +
        '<span class="joker-art sm" aria-hidden="true"><span>' + b.icon + '</span></span><i>' + cnt + '</i></button>';
    }).join('');

    /* Tatlı siparişi satırı (Günün Meydan Okuması gibi özel bölümler) */
    var orderRow = '';
    if (cfg.order && cfg.order.count && D.sweets[cfg.order.type]) {
      var osw = D.sweets[cfg.order.type];
      orderRow = '<li class="ls-goal"><span class="ls-ico sweet">' +
        '<img src="assets/sweets/' + osw.photo + '.png" alt="" width="18" height="18"></span>' +
        '<span class="ls-lbl">Sipariş · ' + osw.short + '</span><b>' + cfg.order.count + ' adet</b></li>';
    }

    var movesLine = cfg.timed
      ? 'Süre: <b>' + cfg.seconds + ' sn</b>'
      : 'Hamle: <b>' + cfg.moves + '</b>';
    var UI = global.BaklavaUI;
    var bic = function (name) {
      return UI && UI.has(name) ? '<span class="btn-ic" aria-hidden="true">' + UI.icon(name) + '</span>' : '';
    };
    var badge = UI && UI.has('target') ? '<span class="menu-badge" aria-hidden="true">' + UI.icon('target') + '</span>' : '';
    /* Bölüm 1 eğitimi: başlangıç jokeri seçimi gizlenir (sabit tahtayı bozmasın),
       yerine kısa bir eğitim satırı gelir (koç kartı ışıldayan ipuçları verir). */
    var isTutorial = !!cfg.tutorial && !s.tutorialDone;
    var boosterRow = isTutorial
      ? '<div class="ls-row ls-tut-row"><span>Eğitim bölümü</span><span class="ls-meta">Tatlıları burada öğreneceksin; ışıldayan ipuçlarını izle.</span></div>'
      : '<div class="ls-row"><span>Başlangıç jokeri</span><span class="ls-meta" id="preHint">' +
          (st ? 'En iyi: ' + A.fmt(best) : 'İsteğe bağlı · 1 adet harcanır') + '</span></div>' +
        '<div class="ls-boosters">' + boosters + '</div>';

    A.openModal(
      badge +
      '<div class="level-sheet' + (isTutorial ? ' is-tutorial' : '') + '">' +
        '<div class="ls-head">' +
          '<span class="ls-world">Dünya ' + cfg.region.index + ' · ' + cfg.region.name + '</span>' +
          '<div class="ls-numrow"><span class="ls-num">' + n + '</span>' +
            '<div class="ls-title"><b>' + cfg.name + '</b>' +
              (isTutorial
                ? '<span class="ls-diff easy ls-tut-badge">' + (UI && UI.has('sparkle') ? UI.icon('sparkle') : '') + 'Eğitim</span>'
                : '<span class="ls-diff ' + diff.cls + '">' + diff.label + '</span>') + '</div>' +
          '</div>' +
          '<div class="ls-stars">' + starsHtml(st) + '</div>' +
        '</div>' +
        '<div class="ls-body">' +
          '<div class="ls-row"><span>Hedefler</span><span>' + movesLine + '</span></div>' +
          '<ul class="ls-goals">' + goals + orderRow + '</ul>' +
          boosterRow +
        '</div>' +
        '<div class="ls-actions">' +
          '<button class="btn wide" id="lsStart">' + bic('play') + (st ? 'Tekrar Oyna' : 'Bölümü Başlat') + '</button>' +
          '<button class="btn soft wide" id="lsShop">' + bic('shop') + 'Joker Dükkânı</button>' +
          '<button class="btn ghost wide" id="lsClose">' + bic('close') + 'Kapat</button>' +
        '</div>' +
      '</div>', 'level'
    );

    /* başlangıç jokeri seçimi */
    prePick = null;
    var hint = A.el.modal.querySelector('#preHint');
    Array.prototype.forEach.call(A.el.modal.querySelectorAll('.pre-boost'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-pre');
        if ((s.inventory[id] || 0) <= 0) { A.toast('Bu jokerden elinde yok.', 1400); return; }
        if (prePick === id) { prePick = null; btn.classList.remove('sel'); btn.setAttribute('aria-pressed', 'false'); }
        else {
          prePick = id;
          Array.prototype.forEach.call(A.el.modal.querySelectorAll('.pre-boost'), function (x) {
            x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('sel'); btn.setAttribute('aria-pressed', 'true');
        }
        if (hint) {
          if (prePick) {
            var pb = (A.D.boosters || []).filter(function (x) { return x.id === prePick; })[0];
            var how = prePick === 'kahve' ? '+3 hamle' : prePick === 'kahve5' ? '+5 hamle' : 'tahtaya özel tatlı';
            hint.textContent = pb ? pb.short + ' ile başla · ' + how : '';
          } else hint.textContent = st ? 'En iyi: ' + A.fmt(best) : 'İsteğe bağlı · 1 adet harcanır';
        }
        A.Sound.click();
      });
    });

    A.bindModal('lsStart', function () {
      if (prePick && (s.inventory[prePick] || 0) > 0) s.startBooster = prePick;
      prePick = null;
      A.closeModal();
      A.startLevel(n);
    });
    A.bindModal('lsShop', function () { A.closeModal(); if (A.openShop) A.openShop(); });
    A.bindModal('lsClose', function () { A.closeModal(); });
  };

  /* ------------------------------------------------------ gizli bonus bölüm */
  Map.openBonus = function (after) {
    var s = A.state;
    var bonus = D.bonusFor(after);
    if (!bonus) return;

    if (!(s.bonusUnlocked && s.bonusUnlocked[bonus.id])) {
      A.toast('Gizli bölüm! ' + after + '. bölümü 3 yıldızla bitir.', 2600);
      return;
    }

    var cfg = D.generateBonus(after);
    var st = (s.bonusStars && s.bonusStars[bonus.id]) || 0;

    var UIb = global.BaklavaUI;
    var dbadge = UIb && UIb.has('sparkle') ? '<span class="menu-badge" aria-hidden="true">' + UIb.icon('sparkle') + '</span>' : '';
    A.openModal(
      dbadge +
      '<div class="level-sheet bonus-sheet">' +
        '<div class="ls-head">' +
          '<span class="ls-world">Gizli Bölüm · Sultan Sevgisi</span>' +
          '<div class="ls-numrow">' +
            '<span class="ls-num bonus-medal">✦</span>' +
            '<div class="ls-title"><b>' + cfg.name + '</b>' +
              '<span class="ls-diff diff-boss">Ödül Bölümü</span></div>' +
          '</div>' +
          '<div class="ls-stars">' + starsHtml(st) + '</div>' +
        '</div>' +
        '<div class="ls-body">' +
          '<p class="bonus-note">Sultanın özel ikramı: bol hamle, cömert yıldızlar. ' +
            'Her oynanışta saray altını kazandırır.</p>' +
          '<div class="ls-row"><span>Hedef</span><span>Hamle: <b>' + cfg.moves + '</b></span></div>' +
          '<ul class="ls-goals">' +
            '<li class="ls-goal"><span class="ls-ico">★</span>' +
              '<span class="ls-lbl">Puan hedefi</span><b>' + A.fmt(cfg.target) + '</b></li>' +
          '</ul>' +
        '</div>' +
        '<div class="ls-actions">' +
          '<button class="btn wide" id="bnStart">' + (UIb && UIb.has('play') ? '<span class="btn-ic" aria-hidden="true">' + UIb.icon('play') + '</span>' : '') + (st ? 'Yeniden Oyna' : 'Bonusu Oyna') + '</button>' +
          '<button class="btn ghost wide" id="bnClose">Kapat</button>' +
        '</div>' +
      '</div>', 'level'
    );
    A.bindModal('bnStart', function () { A.closeModal(); A.startBonus(after); });
    A.bindModal('bnClose', function () { A.closeModal(); });
  };

  Map.shakeNode = function (n) {
    var el = document.querySelector('.lvl[data-level="' + n + '"]');
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(function () { el.classList.remove('shake'); }, 600);
  };

  /* Yeni dünya açıldığında kutlama. onGo verilirse buton onu çalıştırır. */
  Map.announceWorld = function (level, onGo) {
    var r = D.regionOf(level);
    if (r.from !== level) { if (onGo) onGo(); return; }
    /* Hikâye varsa diyara giriş parşömeni gösterilir (js/story.js). */
    if (global.BaklavaStory) { global.BaklavaStory.openChapter(r, onGo); return; }
    var UIw = global.BaklavaUI;
    A.openModal(
      '<div class="world-unlock">' +
        '<span class="menu-badge" aria-hidden="true">' + (UIw && UIw.has('castle') ? UIw.icon('castle') : '✦') + '</span>' +
        '<div class="eyebrow">Yeni diyar açıldı</div>' +
        '<h2>Dünya ' + r.index + '</h2>' +
        '<p class="wu-name">' + r.name + '</p>' +
        '<p class="lede">' + r.desc + '</p>' +
        '<div class="actions">' +
          '<button class="btn wide" id="wuGo">' + (UIw && UIw.has('map') ? '<span class="btn-ic" aria-hidden="true">' + UIw.icon('map') + '</span>' : '') + 'Keşfetmeye Başla</button>' +
        '</div>' +
      '</div>', 'world-unlock-modal'
    );
    A.Sound.win();
    A.Nida.say('win');
    A.bindModal('wuGo', function () {
      A.closeModal();
      if (typeof onGo === 'function') { onGo(); return; }
      A.Map.show();
      setTimeout(function () {
        if (WM) WM.focusWorld(r.index);
      }, 140);
    });
  };

  Map.show = function () {
    A.showScreen('map');
    Map.render();
  };

  global.BaklavaMap = Map;
  A.Map = Map;
})(window);
