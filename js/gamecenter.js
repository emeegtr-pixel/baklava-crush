/* ==========================================================================
   Baklava Crush — Game Center köprüsü (iOS / Capacitor)
   ---------------------------------------------------------------------------
   Web'de tamamen sessizdir (available() false döner).
   Native eklenti (GameCenterPlugin.swift) yoksa da sessizce devre dışı kalır,
   böylece oyun her durumda çalışır.

   Akış (js/save.js içinden çağrılır):
     authenticate() → Game Center oturumu
     load()         → iCloud KV'den snapshot
     save(snap)     → iCloud KV'ye yaz
     submitScore(n) → lider tablosu
   ========================================================================== */
(function (global) {
  'use strict';

  var CFG = (global.BAKLAVA_SAVE && global.BAKLAVA_SAVE.gameCenter) || {};
  var GC = {};
  var cachedUser = null;
  var lastScore = null;

  function plugin() {
    var C = global.Capacitor;
    if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return null;
    var P = C.Plugins || {};
    return P.GameCenter || null;
  }

  GC.available = function () {
    return !!(CFG.enabled !== false && plugin());
  };

  GC.authenticate = function () {
    var p = plugin();
    if (!p) return Promise.resolve(null);
    if (cachedUser && cachedUser.authenticated) return Promise.resolve(cachedUser);

    return p.authenticate().then(function (r) {
      r = r || {};
      if (!r.authenticated) {
        cachedUser = null;
        return null;
      }
      cachedUser = {
        authenticated: true,
        displayName: r.displayName || r.alias || 'Oyuncu',
        playerID: r.playerID || ''
      };
      return cachedUser;
    }).catch(function () {
      cachedUser = null;
      return null;
    });
  };

  GC.user = function () { return cachedUser; };

  GC.load = function () {
    var p = plugin();
    if (!p || !p.load) return Promise.resolve(null);
    return p.load().then(function (r) {
      if (!r || !r.snapshot) return null;
      try { return JSON.parse(r.snapshot); } catch (e) { return null; }
    }).catch(function () { return null; });
  };

  GC.save = function (snapshot) {
    var p = plugin();
    if (!p || !p.save) return Promise.resolve(false);
    var json;
    try { json = JSON.stringify(snapshot); } catch (e) { return Promise.resolve(false); }
    return p.save({ snapshot: json }).then(function (r) {
      return !!(r && r.saved !== false);
    }).catch(function () { return false; });
  };

  GC.submitScore = function (score) {
    var p = plugin();
    if (!p || !p.submitScore) return Promise.resolve(false);
    if (lastScore != null && score <= lastScore) return Promise.resolve(true);
    return p.submitScore({
      score: Math.round(score),
      leaderboardId: CFG.leaderboardId || 'baklava_crush_total_score'
    }).then(function (r) {
      if (r && r.submitted) lastScore = score;
      return !!(r && r.submitted);
    }).catch(function () { return false; });
  };

  GC.showLeaderboard = function () {
    var p = plugin();
    if (!p || !p.showBoard) return Promise.resolve(false);
    return p.showBoard({
      leaderboardId: CFG.leaderboardId || 'baklava_crush_total_score'
    }).then(function (r) { return !!(r && r.shown); }).catch(function () { return false; });
  };

  global.BaklavaGameCenter = GC;
})(window);
