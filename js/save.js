/* ==========================================================================
   Baklava Crush — hesap ve bulut kayıt (SaveManager)
   ---------------------------------------------------------------------------
   Amaç: oyun hafızası cihaz değişse bile kaybolmasın.

   Üç katman:
     1) YEREL      — localStorage (her zaman çalışır)
     2) BULUT      — /api/save + Redis (opsiyonel, hesap kodu ile)
     3) GAME CENTER— iOS: Game Center kimliği + iCloud anahtar-değer deposu

   Çakışma çözümü: "daha çok ilerleme kazanır". Yıldız/puan/joker için
   seviye bazında MAKS alınır; böylece hiçbir cihazdaki ilerleme ezilmez.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  var CFG = global.BAKLAVA_SAVE || {};
  var ACC_KEY = 'baklavaCrash.account';
  var SAVE_KEY = 'baklavaCrash.v2';
  var SNAP_VERSION = 2;

  var S = {};
  var account = null;
  var pushTimer = null;
  var syncing = false;
  var lastSyncAt = 0;
  var lastError = '';
  var providerState = { local: 'ok', cloud: 'idle', gamecenter: 'idle' };

  /* ------------------------------------------------------------- yardımcı */
  function now() { return Date.now(); }

  function uuid() {
    /* 32 hex — güvenli rastgele (kripto varsa onu kullan) */
    var bytes = new Uint8Array(16);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var out = '';
    for (var j = 0; j < 16; j++) out += ('0' + bytes[j].toString(16)).slice(-2);
    return out;
  }

  function readJSON(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }

  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }

  /* --------------------------------------------------------------- hesap */
  function loadAccount() {
    account = readJSON(ACC_KEY);
    if (account && account.id) return account;
    account = null;
    return null;
  }

  function saveAccount() { if (account) writeJSON(ACC_KEY, account); }

  S.account = function () { return account; };

  function makeLocalCode() {
    var A2 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var i = 0; i < 8; i++) out += A2.charAt(Math.floor(Math.random() * A2.length));
    return out;
  }

  S.createAccount = function (name) {
    account = {
      id: uuid(),
      /* çevrimdışıyken de bir kod gösterilsin; sunucu bağlanınca güncellenir */
      code: makeLocalCode(),
      name: (name || 'Tatlı Dostu').slice(0, 24),
      createdAt: now(),
      updatedAt: now()
    };
    providerState.cloud = 'signing';
    saveAccount();
    return S.push().then(function () {
      providerState.cloud = 'ok';
      return account;
    }).catch(function (e) {
      providerState.cloud = 'offline';
      lastError = String(e && e.message || e);
      /* çevrimdışı olsa da hesap cihazda kalır */
      return account;
    });
  };

  /* İkinci cihazda: kodu gir → aynı hesaba bağlan */
  S.linkByCode = function (code) {
    var clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 6) return Promise.reject(new Error('Kod çok kısa'));
    return cloudFetch('resolve', null, { code: clean }).then(function (r) {
      if (!r || !r.id) throw new Error('Kod bulunamadı');
      account = {
        id: r.id,
        code: clean,
        name: r.name || 'Tatlı Dostu',
        createdAt: r.createdAt || now(),
        updatedAt: now()
      };
      saveAccount();
      return S.sync();
    });
  };

  /* ------------------------------------------------------------ snapshot */
  S.snapshot = function () {
    var s = A.state;
    return {
      v: SNAP_VERSION,
      savedAt: now(),
      player: account ? { id: account.id, name: account.name } : null,
      data: {
        level: s.level,
        unlocked: s.unlocked,
        stars: s.stars || {},
        best: s.best || {},
        coins: s.coins,
        lives: s.lives,
        lastLifeAt: s.lastLifeAt,
        inventory: s.inventory || {},
        sound: s.sound,
        voice: s.voice,
        adDaily: s.adDaily || null,
        dailyGift: s.dailyGift || null,
        daily: s.daily || null,
        taught: s.taught || null,
        bonusUnlocked: s.bonusUnlocked || {},
        bonusStars: s.bonusStars || {},
        seenIntro: !!s.seenIntro
      }
    };
  };

  /* localStorage'dan ham snapshot (henüz state'e uygulanmadan) */
  function localSnapshot() {
    var d = readJSON(SAVE_KEY) || readJSON('baklavaCrash.v1');
    if (!d) return null;
    return {
      v: SNAP_VERSION,
      savedAt: d.savedAt || 0,
      player: null,
      data: {
        level: d.level || 1,
        unlocked: d.unlocked || d.level || 1,
        stars: d.stars || {},
        best: d.best || {},
        coins: typeof d.coins === 'number' ? d.coins : 300,
        lives: typeof d.lives === 'number' ? d.lives : 5,
        lastLifeAt: d.lastLifeAt || now(),
        inventory: d.inventory || {},
        sound: d.sound !== false,
        voice: d.voice !== false,
        adDaily: d.adDaily || null,
        dailyGift: d.dailyGift || null,
        daily: d.daily || null,
        taught: d.taught || null,
        bonusUnlocked: d.bonusUnlocked || {},
        bonusStars: d.bonusStars || {},
        seenIntro: !!d.seenIntro
      }
    };
  }

  /* --------------------------------------------------------------- birleştir */
  function maxMap(a, b) {
    var out = {};
    var k;
    a = a || {}; b = b || {};
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
    for (k in b) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) continue;
      var av = out[k], bv = b[k];
      if (typeof av === 'number' && typeof bv === 'number') out[k] = Math.max(av, bv);
      else out[k] = bv;
    }
    return out;
  }

  /* Günlük görev kayıtlarını birleştir: aynı gün ise bölüm/yıldız ilerlemesi
     ve alınan ödüller birleşir; farklı gün ise daha yeni tarih kazanır. */
  function mergeDaily(a, b) {
    var out = {
      date: a.date,
      levels: maxMap(a.levels, b.levels),
      hard: maxMap(a.hard, b.hard),
      claim: maxMap(a.claim, b.claim)
    };
    return out;
  }

  function mergeData(a, b) {
    var newer = (b.savedAt || 0) >= (a.savedAt || 0) ? b.data : a.data;
    var older = newer === b.data ? a.data : b.data;
    return {
      level: Math.max(a.data.level || 1, b.data.level || 1),
      unlocked: Math.max(a.data.unlocked || 1, b.data.unlocked || 1),
      stars: maxMap(older.stars, newer.stars),
      best: maxMap(older.best, newer.best),
      coins: Math.max(a.data.coins || 0, b.data.coins || 0),
      lives: newer.lives,
      lastLifeAt: newer.lastLifeAt,
      inventory: maxMap(older.inventory, newer.inventory),
      sound: newer.sound !== false,
      voice: newer.voice !== false,
      adDaily: newer.adDaily,
      dailyGift: newer.dailyGift,
      daily: (newer.daily && older.daily && newer.daily.date === older.daily.date)
        ? mergeDaily(newer.daily, older.daily)
        : (newer.daily || older.daily || null),
      taught: maxMap(older.taught, newer.taught),
      bonusUnlocked: maxMap(older.bonusUnlocked, newer.bonusUnlocked),
      bonusStars: maxMap(older.bonusStars, newer.bonusStars),
      seenIntro: !!(a.data.seenIntro || b.data.seenIntro)
    };
  }

  S.merge = function (a, b) {
    if (!a) return b;
    if (!b) return a;
    return {
      v: SNAP_VERSION,
      savedAt: Math.max(a.savedAt || 0, b.savedAt || 0),
      player: b.player || a.player || null,
      data: mergeData(a, b)
    };
  };

  /* snapshot'ı oyuna uygula */
  S.apply = function (snap) {
    if (!snap || !snap.data) return false;
    var d = snap.data;
    var s = A.state;

    s.level = Math.min(500, Math.max(1, d.level || 1));
    s.unlocked = Math.min(500, Math.max(s.level, d.unlocked || 1));
    s.stars = d.stars || {};
    s.best = d.best || {};
    s.coins = Math.max(0, d.coins || 0);
    s.lives = Math.min(A.MAX_LIVES, d.lives == null ? A.MAX_LIVES : d.lives);
    s.lastLifeAt = d.lastLifeAt || now();
    s.inventory = d.inventory || {};
    s.sound = d.sound !== false;
    s.voice = d.voice !== false;
    s.adDaily = d.adDaily || null;
    s.dailyGift = d.dailyGift || null;
    s.daily = d.daily || null;
    s.taught = d.taught || null;
    s.bonusUnlocked = d.bonusUnlocked || {};
    s.bonusStars = d.bonusStars || {};

    /* yerel kaydı da güncelle (sayfa yenilenince aynı kalsın) */
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        level: s.level, unlocked: s.unlocked, stars: s.stars, best: s.best,
        coins: s.coins, lives: s.lives, lastLifeAt: s.lastLifeAt,
        inventory: s.inventory, sound: s.sound, voice: s.voice,
        adDaily: s.adDaily, dailyGift: s.dailyGift, daily: s.daily, taught: s.taught,
        bonusUnlocked: s.bonusUnlocked, bonusStars: s.bonusStars,
        seenIntro: s.seenIntro, totalStars: s.totalStars,
        savedAt: snap.savedAt || now()
      }));
    } catch (e) { /* yoksay */ }

    A.regenLives();
    A.updateChrome();
    return true;
  };

  /* ---------------------------------------------------------------- bulut */
  function cloudReady() {
    return !!(CFG.enabled && CFG.endpoint && account && account.id && global.fetch);
  }

  function cloudFetch(action, body, extraParams) {
    var url = CFG.endpoint + '?action=' + encodeURIComponent(action) +
      '&id=' + encodeURIComponent(account ? account.id : '');
    if (extraParams) {
      Object.keys(extraParams).forEach(function (k) {
        url += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(extraParams[k]);
      });
    }
    var opts = { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' } };
    if (body) opts.body = JSON.stringify(body);
    return fetch(url, opts).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (t) {
          var msg = 'HTTP ' + r.status;
          try {
            var j = JSON.parse(t);
            if (j && j.error) msg = j.error;
          } catch (e) { if (t) msg += ' — ' + t.slice(0, 120); }
          throw new Error(msg);
        });
      }
      return r.json();
    });
  }

  S.push = function () {
    if (!cloudReady()) return Promise.reject(new Error('bulut yapılandırılmadı'));
    var snap = S.snapshot();
    providerState.cloud = 'pushing';
    return cloudFetch('save', { snapshot: snap, player: { name: account.name } })
      .then(function (r) {
        providerState.cloud = 'ok';
        lastSyncAt = now();
        lastError = '';
        /* sunucunun kalıcı kodu yerel geçici kodu ezer */
        if (r && r.code) { account.code = r.code; saveAccount(); }
        return r;
      })
      .catch(function (e) {
        providerState.cloud = 'offline';
        lastError = String(e && e.message || e);
        throw e;
      });
  };

  S.pull = function () {
    if (!cloudReady()) return Promise.reject(new Error('bulut yapılandırılmadı'));
    providerState.cloud = 'pulling';
    return cloudFetch('load').then(function (r) {
      providerState.cloud = 'ok';
      lastSyncAt = now();
      lastError = '';
      return r && r.snapshot ? r.snapshot : null;
    }).catch(function (e) {
      providerState.cloud = 'offline';
      lastError = String(e && e.message || e);
      throw e;
    });
  };

  /* ------------------------------------------------------------ eşitleme */
  S.sync = function () {
    if (syncing) return Promise.resolve({ skipped: true });
    if (!cloudReady()) {
      return syncGameCenter().then(function (gc) {
        if (gc) return { provider: 'gamecenter' };
        return { skipped: true, reason: 'bulut yok' };
      });
    }

    syncing = true;
    var local = S.snapshot();

    return S.pull().then(function (remote) {
      var merged = S.merge(remote, local);
      S.apply(merged);
      return S.push().then(function () {
        return { provider: 'cloud', merged: !!remote, changed: !!remote };
      });
    }).catch(function (e) {
      /* bulut yoksa Game Center'i dene */
      return syncGameCenter().then(function (gc) {
        if (gc) return { provider: 'gamecenter' };
        throw e;
      });
    }).then(function (res) {
      syncing = false;
      A.save();
      A.updateChrome();
      return res;
    }, function (err) {
      syncing = false;
      throw err;
    });
  };

  /* Game Center / iCloud */
  function syncGameCenter() {
    var GC = global.BaklavaGameCenter;
    if (!GC || !GC.available || !GC.available()) return Promise.resolve(false);
    providerState.gamecenter = 'syncing';
    return GC.authenticate().then(function (user) {
      if (!user) { providerState.gamecenter = 'off'; return false; }
      if (account && !account.name && user.displayName) account.name = user.displayName;
      return GC.load().then(function (remote) {
        var merged = S.merge(remote, S.snapshot());
        S.apply(merged);
        return GC.save(merged).then(function () {
          providerState.gamecenter = 'ok';
          lastSyncAt = now();
          return true;
        });
      });
    }).catch(function () {
      providerState.gamecenter = 'off';
      return false;
    });
  }
  S.syncGameCenter = syncGameCenter;

  /* ------------------------------------------------------- otomatik itme */
  S.schedulePush = function () {
    if (!cloudReady()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      S.push().catch(function () { /* sessiz */ });
    }, 2500);
  };

  S.startAutoSync = function () {
    var ms = CFG.autoSyncMs || 60000;
    setInterval(function () {
      if (document.hidden) return;
      S.sync().catch(function () { /* sessiz */ });
    }, ms);

    /* sekme kapanırken son itme */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) S.push().catch(function () {});
    });
  };

  /* ------------------------------------------------------- kayıt kodu (metin) */
  /* Hesap olmadan da cihaz taşınabilir: base64 metin kodu */
  S.exportCode = function () {
    var snap = S.snapshot();
    var json = JSON.stringify(snap);
    var b64 = btoa(unescape(encodeURIComponent(json)));
    /* 4'lü gruplar */
    return b64.replace(/(.{64})/g, '$1\n');
  };

  S.importCode = function (text) {
    var clean = String(text || '').replace(/\s+/g, '');
    if (!clean) throw new Error('Kod boş');
    var json = decodeURIComponent(escape(atob(clean)));
    var snap = JSON.parse(json);
    if (!snap || !snap.data) throw new Error('Geçersiz kod');
    var merged = S.merge(snap, S.snapshot());
    S.apply(merged);
    A.save();
    return true;
  };

  /* --------------------------------------------------------------- durum */
  S.status = function () {
    return {
      signedIn: !!(account && account.id),
      code: account ? account.code : '',
      name: account ? account.name : '',
      cloudConfigured: !!(CFG.enabled && CFG.endpoint),
      cloud: providerState.cloud,
      gamecenter: providerState.gamecenter,
      lastSyncAt: lastSyncAt,
      error: lastError
    };
  };

  S.cloudConfigured = function () { return !!(CFG.enabled && CFG.endpoint); };

  /* --------------------------------------------------------------- başlat */
  S.init = function () {
    loadAccount();

    /* yerel snapshot varsa savedAt yaz (harmanlama için) */
    var raw = readJSON(SAVE_KEY);
    if (raw && !raw.savedAt) {
      raw.savedAt = now();
      writeJSON(SAVE_KEY, raw);
    }

    /* Game Center varsa açılışta kimlik doğrula */
    var GC = global.BaklavaGameCenter;
    if (GC && GC.available && GC.available()) {
      GC.authenticate().then(function (u) {
        providerState.gamecenter = u ? 'ok' : 'off';
        if (u && account) { account.name = account.name || u.displayName; saveAccount(); }
      }).catch(function () { providerState.gamecenter = 'off'; });
    }

    /* hesap varsa sessizce eşitle */
    if (account && (cloudReady() || (GC && GC.available && GC.available()))) {
      setTimeout(function () { S.sync().catch(function () {}); }, 1500);
    }

    S.startAutoSync();
    return S;
  };

  global.BaklavaSave = S;
})(window);
