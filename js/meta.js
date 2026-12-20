/* ==========================================================================
   Baklava Crush — META KATMANI (js/meta.js)
   --------------------------------------------------------------------------
   Tutundurma ve günlük dönüş özellikleri (hepsi çevrimdışı, tek dosyada):
     • 7 günlük giriş takvimi (günlük ödül düğmesi)
     • Saray Şöleni — haftalık puan çubuğu + 5 kademe ödül
     • Lokum Avı — günlük yan etkinlik (büyük kaskadlarda altın lokum)
     • Günün Meydan Okuması — tarih tohumlu, 24 hamleli sabit bölüm
     • Tatlı Albümü — 3 yıldızla kazanılan 7 tatlı kartı + koleksiyon ödülü
     • Renk körü modu bayrağı
   Görünüm: css/ui.css (meta bölümü).
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  var D = global.BaklavaData;
  if (!A || !D) return;
  var M = {};
  A.Meta = M;
  global.BaklavaMeta = M;

  function pad(n) { return ('0' + n).slice(-2); }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function weekKey(d) {
    d = d || new Date();
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() - (day - 1));
    return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate());
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  M.dayKey = dayKey;
  M.weekKey = weekKey;

  function ic(name) {
    var UI = global.BaklavaUI;
    return UI && UI.has(name) ? UI.icon(name) : '';
  }
  function bic(name) {
    var s = ic(name);
    return s ? '<span class="btn-ic" aria-hidden="true">' + s + '</span>' : '';
  }
  function badge(name, variant) {
    var UI = global.BaklavaUI;
    if (!UI || !UI.has(name)) return '';
    return '<span class="menu-badge' + (variant ? ' ' + variant : '') + '" aria-hidden="true">' + UI.icon(name) + '</span>';
  }

  function meta() {
    var s = A.state;
    if (!s.meta || typeof s.meta !== 'object') s.meta = {};
    var m = s.meta;
    m.calendar = m.calendar || { lastClaim: '', streak: 0 };
    if (!m.festival || typeof m.festival !== 'object') m.festival = { week: weekKey(), points: 0, claimed: [] };
    if (m.festival.week !== weekKey()) m.festival = { week: weekKey(), points: 0, claimed: [] };
    if (!m.hunt || typeof m.hunt !== 'object') m.hunt = { day: dayKey(), count: 0, claimed: [] };
    if (m.hunt.day !== dayKey()) m.hunt = { day: dayKey(), count: 0, claimed: [] };
    if (!m.album || typeof m.album !== 'object') m.album = { owned: {}, bonusClaimed: false };
    m.album.owned = m.album.owned || {};
    if (!m.challenge || typeof m.challenge !== 'object') m.challenge = { day: '', best: 0, done: false };
    m.cb = !!m.cb;
    return m;
  }
  M.meta = meta;

  /* ------------------------------------------------------------ 7 gün takvim */
  var CAL = [
    { coins: 50 }, { hearts: 1, coins: 20 }, { booster: 'merdane', coins: 30 },
    { coins: 80 }, { booster: 'kahve', coins: 40 }, { hearts: 1, coins: 60 },
    { coins: 200, booster: 'tepsi' }
  ];
  var BOOSTER_NAME = {};
  D.boosters.forEach(function (b) { BOOSTER_NAME[b.id] = b.short; });

  function calState() {
    var m = meta();
    var today = dayKey();
    var y = new Date();
    y.setDate(y.getDate() - 1);
    var claimedToday = m.calendar.lastClaim === today;
    var nextStreak = m.calendar.lastClaim === dayKey(y) ? (m.calendar.streak % 7) + 1 : 1;
    return { m: m, today: today, claimedToday: claimedToday, nextStreak: nextStreak };
  }

  function rewardText(r) {
    var parts = [];
    if (r.coins) parts.push('+' + r.coins + ' altın');
    if (r.hearts) parts.push('+' + r.hearts + ' can');
    if (r.booster) parts.push(BOOSTER_NAME[r.booster] || r.booster);
    return parts.join(' · ');
  }

  function grantReward(r) {
    var s = A.state;
    if (r.coins) s.coins += r.coins;
    if (r.hearts) s.lives = Math.min(A.MAX_LIVES, s.lives + r.hearts);
    if (r.booster) s.inventory[r.booster] = (s.inventory[r.booster] || 0) + 1;
    A.save();
    A.updateChrome();
  }

  M.calendarDue = function () { return !calState().claimedToday; };

  M.openCalendar = function () {
    var c = calState();
    var m = c.m;
    var current = c.claimedToday ? ((m.calendar.streak - 1) % 7) + 1 : c.nextStreak;
    var cells = '';
    for (var i = 0; i < 7; i++) {
      var day = i + 1;
      var r = CAL[i];
      var state = 'future';
      if (c.claimedToday) state = day <= ((m.calendar.streak - 1) % 7) + 1 ? 'done' : 'future';
      else if (day < c.nextStreak) state = 'done';
      else if (day === c.nextStreak) state = 'today';
      cells += '<div class="cal-day ' + state + (day === current ? ' cur' : '') + '">' +
        '<span class="cal-n">' + day + '. gün</span>' +
        '<span class="cal-ic">' + (r.booster ? '<span class="joker-art sm"><span>' + boosterIcon(r.booster) + '</span></span>'
          : r.hearts ? ic('heart') : '<span class="coin-ico"></span>') + '</span>' +
        '<span class="cal-r">' + rewardText(r).replace(/\s·\s/g, '<br>') + '</span>' +
        (state === 'done' ? '<i class="cal-tick">' + ic('check') + '</i>' : '') +
        '</div>';
    }
    var btn = c.claimedToday
      ? '<button class="btn soft wide" id="calClose">' + bic('close') + 'Yarın Görüşürüz</button>'
      : '<button class="btn reward wide" id="calClaim">' + bic('gift') + 'Bugünkü İkramı Al</button>' +
        '<button class="btn ghost wide" id="calLater">Sonra</button>';
    A.openModal(
      badge('calendarStar') +
      '<div class="eyebrow">Günlük İkram</div>' +
      '<h2>7 Günlük Sofra</h2>' +
      '<p class="lede">Her gün bir ikram; seri bozulmazsa 7. gün büyük tepsi seni bekler.</p>' +
      '<div class="cal-grid">' + cells + '</div>' +
      '<div class="actions">' + btn + '</div>',
      'calendar'
    );
    A.bindModal('calClaim', function () {
      var st = calState();
      if (st.claimedToday) { A.closeModal(); return; }
      var idx = st.nextStreak;
      var reward = CAL[idx - 1];
      st.m.calendar.lastClaim = st.today;
      st.m.calendar.streak = idx;
      grantReward(reward);
      A.Sound.reward();
      A.Nida.say('reward');
      A.toast('Gün ' + idx + ': ' + rewardText(reward) + '!', 2200);
      M.openCalendar();
    });
    A.bindModal('calLater', function () { A.closeModal(); });
    A.bindModal('calClose', function () { A.closeModal(); });
  };

  function boosterIcon(id) {
    var b = D.boosters.filter(function (x) { return x.id === id; })[0];
    return b ? b.icon : '★';
  }

  /* ------------------------------------------------------- Saray Şöleni */
  var FEST = [
    { at: 30, coins: 100, label: '100 altın' },
    { at: 70, coins: 150, booster: 'merdane', label: '150 altın + Merdane' },
    { at: 120, coins: 200, booster: 'serbet', label: '200 altın + Şerbet' },
    { at: 180, coins: 260, booster: 'tepsi', label: '260 altın + Tepsi' },
    { at: 260, coins: 420, booster: 'havan', label: '420 altın + Havan' }
  ];
  M.festivalMax = FEST[FEST.length - 1].at;

  function festState() { return meta().festival; }

  function festHtml() {
    var f = festState();
    var pct = Math.min(100, Math.round(f.points / M.festivalMax * 100));
    var tiers = FEST.map(function (t, i) {
      var ready = f.points >= t.at;
      var claimed = f.claimed.indexOf(i) !== -1;
      var mark = claimed ? 'done' : (ready ? 'ready' : '');
      return '<div class="tier ' + mark + '" style="left:' + (t.at / M.festivalMax * 100).toFixed(1) + '%">' +
        '<span class="tier-dot">' + (claimed ? ic('check') : t.at) + '</span>' +
        '<span class="tier-lbl">' + t.label + '</span>' +
        (ready && !claimed ? '<button class="tier-take" data-fest="' + i + '" type="button">Al</button>' : '') +
        '</div>';
    }).join('');
    return '<section class="meta-card fest">' +
      '<div class="meta-head"><span class="meta-ico">' + ic('event') + '</span>' +
        '<div><b>Saray Şöleni</b><i>Haftalık etkinlik · Pazartesi yenilenir · ' + f.points + ' / ' + M.festivalMax + ' puan</i></div></div>' +
      '<div class="fest-track"><i style="width:' + pct + '%"></i></div>' +
      '<div class="fest-tiers">' + tiers + '</div>' +
    '</section>';
  }

  function claimFest(i) {
    var f = festState();
    var t = FEST[i];
    if (!t || f.points < t.at || f.claimed.indexOf(i) !== -1) return;
    f.claimed.push(i);
    grantReward(t);
    A.Sound.reward();
    A.toast('Şölen ödülü: ' + t.label + '!', 2000);
  }

  /* ------------------------------------------------------ Lokum Avı */
  var HUNT = [
    { at: 6, coins: 60, label: '60 altın' },
    { at: 12, booster: 'kahve', coins: 40, label: '40 altın + Kahve' },
    { at: 20, coins: 120, booster: 'tepsi', label: '120 altın + Tepsi' }
  ];
  M.huntMax = HUNT[HUNT.length - 1].at;

  function huntState() { return meta().hunt; }

  function huntHtml() {
    var h = huntState();
    var pct = Math.min(100, Math.round(h.count / M.huntMax * 100));
    var rows = HUNT.map(function (t, i) {
      var ready = h.count >= t.at;
      var claimed = h.claimed.indexOf(i) !== -1;
      return '<div class="hunt-row' + (claimed ? ' done' : '') + '">' +
        '<span class="hunt-dot">' + (claimed ? ic('check') : (i + 1) + '.') + '</span>' +
        '<span class="hunt-lbl">' + (claimed ? 'Alındı' : Math.min(h.count, t.at) + '/' + t.at) + ' · ' + t.label + '</span>' +
        (ready && !claimed ? '<button class="q-take" data-hunt="' + i + '" type="button">Al</button>' : '') +
      '</div>';
    }).join('');
    return '<section class="meta-card hunt">' +
      '<div class="meta-head"><span class="meta-ico locum">' + ic('sparkle') + '</span>' +
        '<div><b>Lokum Avı</b><i>Bugünkü yan etkinlik · büyük eşleşmelerde altın lokum düşer · ' + h.count + ' / ' + M.huntMax + '</i></div></div>' +
      '<div class="hunt-track"><i style="width:' + pct + '%"></i></div>' +
      '<div class="hunt-rows">' + rows + '</div>' +
    '</section>';
  }

  function claimHunt(i) {
    var h = huntState();
    var t = HUNT[i];
    if (!t || h.count < t.at || h.claimed.indexOf(i) !== -1) return;
    h.claimed.push(i);
    grantReward(t);
    A.Sound.reward();
    A.toast('Lokum avı ödülü: ' + t.label + '!', 2000);
  }

  /* -------------------------------------------------- Günün Meydan Okuması */
  M.challengeCfg = function (day) {
    day = day || dayKey();
    var h = hash('bc-challenge-' + day);
    var n = 1 + (h % D.maxLevel);
    var base = D.generateLevel(n);
    var cfg = {};
    for (var k in base) cfg[k] = base[k];
    cfg.goals = {};
    cfg.obstacles = {};
    cfg.goalList = [{ type: 'score' }];
    cfg.moves = 24;
    cfg.seconds = 0;
    cfg.timed = false;
    cfg.hard = true;
    cfg.boss = false;
    cfg.bonus = false;
    var types = D.sweetsForLevel(base);
    var sweet = types[h % types.length];
    cfg.order = { type: sweet, count: 14 };
    cfg.target = Math.max(4000, Math.round(base.stars[0] * 0.9));
    cfg.stars = [cfg.target, Math.round(cfg.target * 1.2), Math.round(cfg.target * 1.45)];
    cfg.region = base.region;
    cfg.types = base.types;
    cfg.challenge = true;
    cfg.boost = 1;
    cfg.tutorial = false;
    cfg.grid = null;
    cfg.number = n;
    cfg.name = 'Günün Meydan Okuması';
    return cfg;
  };

  M.challengeDoneToday = function () { return meta().challenge.day === dayKey(); };

  M.startChallenge = function () {
    var s = A.state;
    var cfg = M.challengeCfg();
    s.pendingCfg = cfg;
    s.challenge = true;
    A.startLevel(cfg.number);
  };

  function challengeHtml() {
    var m = meta();
    var cfg = M.challengeCfg();
    var sweet = D.sweets[cfg.order.type];
    var done = m.challenge.day === dayKey();
    return '<section class="meta-card chal">' +
      '<div class="meta-head"><span class="meta-ico">' + ic('hourglass') + '</span>' +
        '<div><b>Günün Meydan Okuması</b><i>Herkes aynı tahtayı oynar · 24 hamle · ' + sweet.name + ' siparişi</i></div></div>' +
      '<div class="chal-row">' +
        '<span class="chal-info">' + (done ? 'Bugün tamamlandı · en iyi puan <b>' + A.fmt(m.challenge.best) + '</b>' : 'Bugün henüz oynanmadı') + '</span>' +
        '<button class="btn small wide" id="metaChalGo" type="button">' + (done ? 'Tekrar Oyna' : 'Başla') + '</button>' +
      '</div>' +
    '</section>';
  }

  /* ------------------------------------------------------- Tatlı Albümü */
  function albumOwnedCount(m) {
    var n = 0;
    for (var i = 0; i < D.sweets.length; i++) if ((m.album.owned[i] || 0) > 0) n++;
    return n;
  }
  M.albumComplete = function () { return albumOwnedCount(meta()) >= D.sweets.length; };

  function albumHtml() {
    var m = meta();
    var owned = albumOwnedCount(m);
    var canBonus = owned >= D.sweets.length && !m.album.bonusClaimed;
    return '<section class="meta-card album">' +
      '<div class="meta-head"><span class="meta-ico">' + ic('album') + '</span>' +
        '<div><b>Tatlı Albümü</b><i>Bir bölümü 3 yıldızla bitirince o bölümün tatlısı albüme girer · ' + owned + ' / ' + D.sweets.length + '</i></div></div>' +
      '<div class="album-row">' +
        D.sweets.map(function (sw, i) {
          var st = m.album.owned[i] || 0;
          return '<span class="album-card' + (st ? ' owned' : '') + '" title="' + sw.name + '">' +
            '<img src="assets/sweets/' + sw.photo + '.png" alt="' + sw.name + '" loading="lazy">' +
            (st ? '<i class="album-tick">' + ic('check') + '</i>' : '') + '</span>';
        }).join('') +
      '</div>' +
      (canBonus ? '<button class="btn wide" id="metaAlbumBonus" type="button">' + bic('gift') + 'Koleksiyon Ödülünü Al · 300 altın + Tepsi</button>'
        : (m.album.bonusClaimed ? '<span class="chal-info">Koleksiyon tamamlandı, ödül alındı.</span>'
          : '<span class="chal-info">Tamamlayınca: 300 altın + Altın Tepsi</span>')) +
    '</section>';
  }

  function openAlbum() {
    A.openModal(
      badge('album') +
      '<div class="eyebrow">Koleksiyon</div>' +
      '<h2>Tatlı Albümü</h2>' +
      '<p class="lede">Yedi tatlının her biri, bir bölümü 3 yıldızla bitirince albüm defterine işlenir.</p>' +
      '<div class="album-grid">' +
        D.sweets.map(function (sw, i) {
          var st = meta().album.owned[i] || 0;
          return '<div class="album-big' + (st ? ' owned' : '') + '">' +
            '<div class="album-art"><img src="assets/sweets/' + sw.photo + '.png" alt="' + sw.name + '"></div>' +
            '<b>' + sw.name + '</b>' +
            '<span>' + (st ? '★ Albümde' : 'Henüz yok') + '</span>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div class="actions"><button class="btn soft wide" id="albClose">' + bic('close') + 'Kapat</button></div>',
      'album'
    );
    A.bindModal('albClose', function () { A.closeModal(); });
  }

  /* ------------------------------------------------------------- quests */
  /* Meta pencerelerinin kullandığı kademe tabloları */
  M.FEST_TIERS = FEST;
  M.FEST_MAX = M.festivalMax;
  M.HUNT_TIERS = HUNT;
  M.HUNT_MAX = M.huntMax;

  M.questsHtml = function () {
    return '<div class="meta-stack">' + festHtml() + huntHtml() + challengeHtml() + albumHtml() + '</div>' +
      '<div class="meta-links">' +
        '<button class="btn soft small" id="metaFestOpen" type="button">' + bic('event') + 'Şölen</button>' +
        '<button class="btn soft small" id="metaHuntOpen" type="button">' + bic('sparkle') + 'Lokum Avı</button>' +
        '<button class="btn soft small" id="metaAlbumOpen" type="button">' + bic('album') + 'Albüm</button>' +
      '</div>';
  };

  M.bindQuests = function (root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('[data-fest]'), function (b) {
      b.addEventListener('click', function () {
        claimFest(parseInt(b.getAttribute('data-fest'), 10));
        A.openQuests && A.openQuests();
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-hunt]'), function (b) {
      b.addEventListener('click', function () {
        claimHunt(parseInt(b.getAttribute('data-hunt'), 10));
        A.openQuests && A.openQuests();
      });
    });
    var go = root.querySelector('#metaChalGo');
    if (go) go.addEventListener('click', function () { A.closeModal(); M.startChallenge(); });
    var alb = root.querySelector('#metaAlbumOpen');
    if (alb) alb.addEventListener('click', function () { A.closeModal(); if (A.openAlbum) A.openAlbum(); });
    var fo = root.querySelector('#metaFestOpen');
    if (fo) fo.addEventListener('click', function () { A.closeModal(); if (A.openFestival) A.openFestival(); });
    var ho = root.querySelector('#metaHuntOpen');
    if (ho) ho.addEventListener('click', function () { A.closeModal(); if (A.openHunt) A.openHunt(); });
    var bon = root.querySelector('#metaAlbumBonus');
    if (bon) bon.addEventListener('click', function () {
      var m = meta();
      if (m.album.bonusClaimed || albumOwnedCount(m) < D.sweets.length) return;
      m.album.bonusClaimed = true;
      grantReward({ coins: 300, booster: 'tepsi' });
      A.Sound.reward();
      A.toast('Albüm tamamlandı! 300 altın + Altın Tepsi.', 2400);
      A.openQuests && A.openQuests();
    });
  };

  /* ------------------------------------------------------------- hooks */
  M.hooks = {
    /* Normal bölüm kazanıldı: şölen puanı, albüm, lokum */
    onWin: function (stars, cfg) {
      var m = meta();
      /* Saray Şöleni puanı: yıldız + zor bölüm bonusu */
      var pts = Math.max(1, stars) * 10 + (cfg.hard || cfg.boss ? 6 : 0) + (cfg.timed ? 4 : 0);
      m.festival.points = Math.min(M.festivalMax, m.festival.points + pts);
      /* Lokum Avı: her kazanılan bölüm 2 lokum */
      m.hunt.count = Math.min(M.huntMax, m.hunt.count + 2);
      /* Albüm: bölümde kullanılan tatlılar yıldıza göre deftere girer */
      if (stars >= 3 && cfg.types && cfg.types.length) {
        cfg.types.forEach(function (t) {
          if (!D.sweets[t]) return;
          m.album.owned[t] = 3;
        });
      }
    },
    /* Kaskad adımı: 6+ karo temizlenirse bir altın lokum (Lokum Avı) */
    onCascade: function (count) {
      if (count >= 6) {
        var m = meta();
        if (m.hunt.count < M.huntMax) {
          m.hunt.count++;
          if (m.hunt.count >= HUNT[0].at && m.hunt.claimed.indexOf(0) === -1) {
            A.toast('Lokum Avı: ödül hazır! Görevler penceresinden al.', 1900);
          }
        }
      }
    },
    onChallengeWin: function (stars, score) {
      var m = meta();
      var today = dayKey();
      var first = m.challenge.day !== today;
      if (first) { m.challenge.day = today; m.challenge.best = score; }
      else m.challenge.best = Math.max(m.challenge.best || 0, score);
      var reward = 40 + Math.max(0, stars - 1) * 20;
      A.state.coins += reward;
      A.save();
      A.updateChrome();
      A.openModal(
        badge('hourglass') +
        '<div class="eyebrow">Günün Meydan Okuması</div>' +
        '<h2>Meydan Okuma Tamam!</h2>' +
        '<p class="lede">Bugünün tahtası senin için de açıldı. Yarın yeni bir tahta gelir.</p>' +
        '<div class="stat-grid">' +
          '<div class="stat"><span>Puan</span><strong>' + A.fmt(score) + '</strong></div>' +
          '<div class="stat"><span>Kazanç</span><strong>+' + reward + '<span class="coin-ico" aria-hidden="true"></span></strong></div>' +
        '</div>' +
        '<div class="actions">' +
          '<button class="btn soft wide" id="chalAgain">Tekrar Dene</button>' +
          '<button class="btn wide" id="chalMap">' + bic('map') + 'Haritaya Dön</button>' +
        '</div>', 'challenge'
      );
      A.bindModal('chalAgain', function () { A.closeModal(); M.startChallenge(); });
      A.bindModal('chalMap', function () { A.closeModal(); A.Map.show(); });
    }
  };

  /* ------------------------------------------------------- renk körü modu */
  M.applyColorBlind = function () {
    var on = !!(meta().cb);
    document.body.classList.toggle('cb', on);
    document.documentElement.classList.toggle('cb', on);
  };

  function ico(name) { var UI = global.BaklavaUI; return UI && UI.has(name) ? UI.icon(name) : ''; }
  function btnIc(name) { return ico(name); }

  M.init = function () {
    meta();
    M.applyColorBlind();
  };

  /* erken çağrı (game.js init sonrası tekrar çağırır) */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { M.init(); } catch (e) {} });
  else try { M.init(); } catch (e) {}
})(window);
