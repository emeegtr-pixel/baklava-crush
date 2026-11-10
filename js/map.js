/* ==========================================================================
   Baklava Crush — Saray Haritası
   500 bölüm, 5 bölge; yılan biçiminde kıvrılan bir yol üzerinde ilerler.
   Her bölge kendi Osmanlı saray mimarisi sahnesiyle bezelidir.
   Çizim dili: altın siluet katmanları + krem oyma detaylar (tuğra levha hissi).
   Tuval: 1200 × 220. Kompozisyon MERKEZ ağırlıklıdır.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  var D = global.BaklavaData;
  var Map = {};
  var scrollTarget = null;

  /* ---------------------------------------------------------- yardımcılar */
  /* Sivri (Osmanlı) kemer oyması */
  function niches(count, x0, yBase, w, gap, depth, r) {
    var out = '';
    for (var i = 0; i < count; i++) {
      var x = x0 + i * (w + gap);
      out += '<path class="sc-niche" d="M' + x + ',' + yBase +
        ' L' + x + ',' + (yBase - depth + r) +
        ' Q' + (x + w / 2) + ',' + (yBase - depth - r * 0.9) + ' ' + (x + w) + ',' + (yBase - depth + r) +
        ' L' + (x + w) + ',' + yBase + ' Z"/>';
    }
    return out;
  }

  /* Servi ağacı — dolgun, uçları yumuşak */
  function cypress(x, base, h) {
    var w = h * 0.24;
    return '<path class="sc-tree" d="M' + x + ',' + base +
      ' C' + (x - w) + ',' + (base - h * 0.34) + ' ' + (x - w * 0.86) + ',' + (base - h * 0.76) + ' ' + x + ',' + (base - h) +
      ' C' + (x + w * 0.86) + ',' + (base - h * 0.76) + ' ' + (x + w) + ',' + (base - h * 0.34) + ' ' + x + ',' + base + ' Z"/>' +
      '<rect class="sc-trunk" x="' + (x - 2.5) + '" y="' + (base - 10) + '" width="5" height="12" rx="2"/>';
  }

  /* Kubbe (sivri tepeli), altın siluet. h = tabandan tepeye toplam yükseklik */
  function dome(cx, baseY, r, h) {
    var apex = baseY - h;
    return '<path class="sc-dome" d="M' + (cx - r) + ',' + baseY +
      ' C' + (cx - r) + ',' + (baseY - h * 0.52) + ' ' + (cx - r * 0.52) + ',' + (baseY - h * 0.86) + ' ' + cx + ',' + apex +
      ' C' + (cx + r * 0.52) + ',' + (baseY - h * 0.86) + ' ' + (cx + r) + ',' + (baseY - h * 0.52) + ' ' + (cx + r) + ',' + baseY + ' Z"/>';
  }

  /* Minare: külah + şerefe + gövde + hilal */
  function minaret(x, baseY, height, w) {
    var topY = baseY - height;
    var balc = topY + height * 0.2;
    return '' +
      '<path class="sc-dome" d="M' + (x - w) + ',' + topY + ' L' + x + ',' + (topY - w * 2.1) + ' L' + (x + w) + ',' + topY + ' Z"/>' +
      '<rect class="sc-main" x="' + (x - w * 0.55) + '" y="' + topY + '" width="' + (w * 1.1) + '" height="' + (baseY - topY) + '" rx="' + (w * 0.4) + '"/>' +
      '<rect class="sc-light" x="' + (x - w * 1.05) + '" y="' + balc + '" width="' + (w * 2.1) + '" height="' + (w * 0.5) + '" rx="2"/>' +
      '<rect class="sc-light" x="' + (x - w * 0.7) + '" y="' + (topY + height * 0.55) + '" width="' + (w * 1.4) + '" height="' + (w * 0.34) + '" rx="2" opacity=".8"/>' +
      '<path class="sc-crescent" d="M' + x + ',' + (topY - w * 3.1) +
        ' a' + (w * 0.85) + ',' + (w * 0.85) + ' 0 1,1 0,' + (w * 1.7) +
        ' a' + (w * 0.62) + ',' + (w * 0.62) + ' 0 1,0 0,' + (-w * 1.7) + ' Z"/>';
  }

  /* Basamaklı duvar üstü (mazgallı) */
  function crenels(x0, x1, y, step, h) {
    var d = 'M' + x0 + ',' + y;
    for (var x = x0; x < x1; x += step) {
      d += ' L' + x + ',' + (y - h) + ' L' + (x + step * 0.55) + ',' + (y - h) + ' L' + (x + step * 0.55) + ',' + y + ' L' + (x + step) + ',' + y;
    }
    return '<path class="sc-main" d="' + d + ' Z"/>';
  }

  /* ------------------------------------------------------- bölge sahneleri */
  var SCENES = {
    /* — Saray Bahçesi: köşk, serviler, havuz, gül tarhları — */
    bahce: function () {
      var out = '<path class="sc-back" d="M0,220 L0,140 Q300,104 600,120 Q900,136 1200,116 L1200,220 Z"/>';

      /* uzak servi sırası */
      [70, 150, 1050, 1130].forEach(function (x, i) {
        out += '<g opacity=".35">' + cypress(x, 146, i % 2 ? 70 : 88) + '</g>';
      });

      /* arkad duvar */
      out += '<rect class="sc-main" x="0" y="146" width="1200" height="54"/>';
      out += niches(20, 26, 146, 34, 26, 30, 7);

      /* ortada köşk: gövde + kubbe + iki yan kanat */
      out += '<rect class="sc-main" x="430" y="96" width="340" height="104"/>' +
        dome(600, 96, 108, 52) +
        '<path class="sc-light" d="M470,200 L470,150 Q492,124 514,150 L514,200 Z"/>' +
        '<path class="sc-light" d="M686,200 L686,150 Q708,124 730,150 L730,200 Z"/>' +
        '<rect class="sc-light" x="560" y="140" width="80" height="60" rx="6" opacity=".85"/>' +
        '<path class="sc-niche" d="M560,200 L560,172 Q600,148 640,172 L640,200 Z"/>' +
        '<rect class="sc-main" x="596" y="46" width="8" height="54" rx="4"/>' +
        '<circle class="sc-crescent" cx="600" cy="40" r="7"/>';

      /* ön plan serviler */
      [266, 356, 844, 934].forEach(function (x, i) {
        out += cypress(x, 206, i % 2 ? 84 : 104);
      });

      /* havuz */
      out += '<ellipse class="sc-light" cx="600" cy="206" rx="118" ry="16"/>' +
        '<ellipse class="sc-water" cx="600" cy="203" rx="98" ry="10"/>';

      /* gül tarhları */
      out += '<g class="sc-rose">' +
        [452, 508, 692, 748].map(function (x, i) {
          return '<circle cx="' + x + '" cy="' + (210 + (i % 2) * 4) + '" r="' + (6 + (i % 2) * 2) + '"/>';
        }).join('') + '</g>';

      out += '<rect class="sc-ground" x="0" y="212" width="1200" height="8"/>';
      return out;
    },

    /* — Şerbet Odası: kemerli divanhane, kandiller, ortada şerbet çeşmesi — */
    serbet: function () {
      var out = '<rect class="sc-back" x="0" y="0" width="1200" height="220"/>';

      /* üst korniş */
      out += '<rect class="sc-main" x="0" y="4" width="1200" height="8"/>' +
        '<rect class="sc-main" x="0" y="16" width="1200" height="3" opacity=".45"/>';

      /* arka kemer dizisi (yüksek, revak hissi) */
      var arch = '';
      for (var i = 0; i < 9; i++) {
        var x = -20 + i * 140;
        arch += '<path class="sc-main" d="M' + x + ',214 L' + x + ',96 Q' + (x + 62) + ',42 ' + (x + 124) + ',96 L' + (x + 124) + ',214 ' +
          'L' + (x + 102) + ',214 L' + (x + 102) + ',102 Q' + (x + 62) + ',62 ' + (x + 22) + ',102 L' + (x + 22) + ',214 Z"/>';
      }
      out += arch;

      /* kandiller */
      for (var j = 0; j < 7; j++) {
        var lx = 100 + j * 150;
        var ly = 30 + (j % 2) * 16;
        out += '<path class="sc-hanger" d="M' + lx + ',22 L' + lx + ',' + ly + '"/>' +
          '<path class="sc-lamp" d="M' + (lx - 10) + ',' + (ly + 18) + ' L' + lx + ',' + ly + ' L' + (lx + 10) + ',' + (ly + 18) + ' Z"/>' +
          '<ellipse class="sc-glow" cx="' + lx + '" cy="' + (ly + 9) + '" r="17"/>';
      }

      /* orta havuz + fıskiye */
      out += '<ellipse class="sc-light" cx="600" cy="206" rx="106" ry="15"/>' +
        '<ellipse class="sc-water" cx="600" cy="203" rx="86" ry="9"/>' +
        '<rect class="sc-main" x="582" y="168" width="36" height="36" rx="4"/>' +
        '<path class="sc-water" d="M600,168 q-11,-30 0,-52 q11,22 0,52"/>';

      out += '<rect class="sc-ground" x="0" y="212" width="1200" height="8"/>';
      return out;
    },

    /* — Baklava Atölyesi: büyük tandır kubbesi, baca, tepsiler, oklava — */
    atolye: function () {
      var out = '<path class="sc-back" d="M0,220 L0,132 L1200,132 L1200,220 Z"/>';

      /* baca + duman */
      out += '<rect class="sc-main" x="286" y="36" width="32" height="112" rx="4"/>' +
        '<path class="sc-smoke" d="M302,32 q-22,-20 0,-38 q22,-18 2,-32"/>';

      /* tepsiler: iki raf */
      out += '<rect class="sc-main" x="84" y="196" width="212" height="10" rx="4"/>' +
        '<ellipse class="sc-tray" cx="190" cy="190" rx="62" ry="11"/>' +
        '<ellipse class="sc-light" cx="190" cy="187" rx="42" ry="6" opacity=".65"/>' +
        '<rect class="sc-main" x="110" y="166" width="160" height="5" rx="2" opacity=".55"/>' +
        '<ellipse class="sc-tray" cx="190" cy="160" rx="46" ry="9"/>' +
        '<ellipse class="sc-light" cx="190" cy="157" rx="30" ry="4.5" opacity=".6"/>';

      /* büyük tandır kubbesi */
      out += dome(600, 206, 156, 132);
      out += '<path class="sc-niche" d="M600,206 q-40,-28 -40,-64 q40,15 40,-27 q0,42 40,27 q0,36 -40,64 Z"/>';
      out += '<rect class="sc-light" x="556" y="190" width="88" height="7" rx="3" opacity=".5"/>';

      /* oklava */
      out += '<rect class="sc-main" x="946" y="146" width="176" height="12" rx="6" transform="rotate(-14 1034 152)"/>';

      out += '<rect class="sc-ground" x="0" y="206" width="1200" height="14"/>';
      return out;
    },

    /* — Kervansaray Yolu: mazgallı sur, revaklar, kule, deve kervanı — */
    kervan: function () {
      var out = '<path class="sc-back" d="M0,220 Q300,170 600,186 Q900,202 1200,170 L1200,220 Z"/>';

      /* sur + mazgallı üst */
      out += '<rect class="sc-main" x="0" y="88" width="900" height="118"/>';
      out += crenels(0, 900, 88, 46, 24);

      /* revak kemerleri */
      var arch = '';
      for (var i = 0; i < 8; i++) {
        var x = 20 + i * 112;
        arch += '<path class="sc-niche" d="M' + x + ',206 L' + x + ',140 Q' + (x + 40) + ',98 ' + (x + 80) + ',140 L' + (x + 80) + ',206 ' +
          'L' + (x + 64) + ',206 L' + (x + 64) + ',144 Q' + (x + 40) + ',116 ' + (x + 16) + ',144 L' + (x + 16) + ',206 Z"/>';
      }
      out += arch;

      /* gözetleme kulesi */
      out += '<rect class="sc-main" x="900" y="40" width="150" height="166"/>' +
        crenels(900, 1050, 40, 34, 22) +
        '<path class="sc-niche" d="M946,206 L946,158 Q975,128 1004,158 L1004,206 Z"/>' +
        '<rect class="sc-light" x="962" y="88" width="26" height="32" rx="13" opacity=".9"/>';

      /* deve kervanı */
      out += '<path class="sc-camel" d="M1078,206 q14,-30 36,-30 q14,-22 30,-10 q17,12 17,30 M1078,206 l-10,14 M1161,206 l10,14"/>' +
        '<circle class="sc-camel" cx="1152" cy="154" r="8"/>';

      out += '<rect class="sc-ground" x="0" y="206" width="1200" height="14"/>';
      return out;
    },

    /* — Sultanın Sofrası: ulu kubbe, iki minare, hilal — */
    sultan: function () {
      var out = '<path class="sc-back" d="M0,220 L0,146 L1200,146 L1200,220 Z"/>';

      /* yan minareler */
      out += minaret(128, 216, 158, 14) + minaret(1072, 216, 158, 14);

      /* yarım kubbeler */
      out += dome(340, 168, 88, 54) + dome(860, 168, 88, 54);

      /* ulu kubbe */
      out += '<rect class="sc-main" x="436" y="110" width="328" height="58" rx="6"/>' +
        '<path class="sc-light" d="M484,148 L484,124 Q500,112 516,124 L516,148 Z"/>' +
        '<path class="sc-light" d="M584,148 L584,124 Q600,112 616,124 L616,148 Z"/>' +
        '<path class="sc-light" d="M684,148 L684,124 Q700,112 716,124 L716,148 Z"/>' +
        dome(600, 110, 208, 78) +
        '<rect class="sc-main" x="595" y="20" width="10" height="18" rx="5"/>' +
        '<circle class="sc-crescent" cx="600" cy="20" r="8"/>';

      /* cephe + kemerler */
      out += '<rect class="sc-main" x="0" y="164" width="1200" height="56"/>' +
        niches(24, 26, 164, 32, 20, 34, 8) +
        '<rect class="sc-ground" x="0" y="212" width="1200" height="8"/>';
      return out;
    }
  };

  function sceneSvg(key) {
    var body = (SCENES[key] || SCENES.bahce)();
    return '<svg class="region-scene-svg" viewBox="0 0 1200 190" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<linearGradient id="scsky-' + key + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#fffdf8"/>' +
          '<stop offset="55%" stop-color="#fdf8ec"/>' +
          '<stop offset="100%" stop-color="#f9f0dc"/>' +
        '</linearGradient>' +
        '<linearGradient id="scgold-' + key + '" x1="0" y1="0" x2="0.28" y2="1">' +
          '<stop offset="0" stop-color="#e9cb74"/>' +
          '<stop offset="38%" stop-color="#c9a227"/>' +
          '<stop offset="100%" stop-color="#8a6812"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect x="0" y="0" width="1200" height="220" fill="url(#scsky-' + key + ')"/>' +      '<g class="sc-art">' + body + '</g>' +
    '</svg>';
  }

  /* --------------------------------------------------------------- çizim */
  Map.render = function () {
    var wrap = A.el.mapPath;
    if (!wrap) return;
    var s = A.state;
    var html = '';

    D.regions.forEach(function (region) {
      var levels = region.to - region.from + 1;
      var done = 0, stars = 0;
      for (var n = region.from; n <= region.to; n++) {
        if (s.stars[n]) done++;
        stars += s.stars[n] || 0;
      }
      var lockedRegion = s.unlocked < region.from;

      html += '<section class="region' + (lockedRegion ? ' locked' : '') + '" data-region="' + region.key + '">';

      /* köşe işlemeleri */
      html += '<i class="orn-c tl" aria-hidden="true"></i><i class="orn-c tr" aria-hidden="true"></i>' +
        '<i class="orn-c bl" aria-hidden="true"></i><i class="orn-c br" aria-hidden="true"></i>';

      /* bölge başlığı: mimari sahne + kemer plaket */
      html += '<header class="region-head">' +
        '<div class="region-scene" aria-hidden="true">' + sceneSvg(region.key) + '</div>' +
        '<div class="region-plaque">' +
          '<svg class="region-arch" viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true">' +
            '<path d="M12,119 L12,64 Q12,26 110,10 Q208,26 208,64 L208,119" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".5"/>' +
            '<path d="M20,119 L20,66 Q20,32 110,17 Q200,32 200,66 L200,119" fill="none" stroke="currentColor" stroke-width=".6" opacity=".28"/>' +
            '<circle cx="110" cy="9" r="2.6" fill="currentColor" opacity=".55"/>' +
          '</svg>' +
          '<div class="region-plaque-inner">' +
            '<span class="region-badge">' + region.from + '–' + region.to + '</span>' +
            '<h2>' + region.name + '</h2>' +
            '<p>' + region.desc + '</p>' +
            '<div class="region-stats">' +
              '<span>★ ' + stars + ' / ' + (levels * 3) + '</span>' +
              '<span>' + done + ' bölüm</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</header>';

      /* çini kuşağı */
      html += '<div class="tile-band" aria-hidden="true"></div>';

      /* yol */
      var perRow = 6;
      var rowCount = Math.ceil(levels / perRow);
      html += '<ol class="path">';
      for (var rowIdx = 0; rowIdx < rowCount; rowIdx++) {
        html += '<li class="path-row' + (rowIdx % 2 === 0 ? ' ltr' : ' rtl') + '">';
        for (var colIdx = 0; colIdx < perRow; colIdx++) {
          var i = rowIdx * perRow + colIdx;
          if (i >= levels) break;
          var n2 = region.from + i;
          var visualCol = (rowIdx % 2 === 0) ? colIdx : (perRow - 1 - colIdx);
          var left = (visualCol + 0.5) / perRow * 100;

          var st = s.stars[n2] || 0;
          var unlocked = n2 <= s.unlocked;
          var current = n2 === s.unlocked;
          var cfg = D.generateLevel(n2);

          var cls = 'node';
          if (st > 0) cls += ' done';
          if (current) cls += ' current';
          if (!unlocked) cls += ' locked';
          if (cfg.hard) cls += ' hard';
          if (cfg.boss) cls += ' boss';

          var label = '<span class="node-num">' + n2 + '</span>';
          if (cfg.hard) label += '<span class="node-skull" aria-hidden="true">☠</span>';
          if (cfg.boss) label += '<span class="node-crown" aria-hidden="true">♛</span>';

          var starsHtml = '<span class="node-stars">' +
            (st >= 1 ? '★' : '☆') + (st >= 2 ? '★' : '☆') + (st >= 3 ? '★' : '☆') +
            '</span>';

          html += '<div class="' + cls + '" style="left:' + left + '%" data-level="' + n2 + '">' +
            '<button type="button" ' + (unlocked ? '' : 'disabled') + ' aria-label="Bölüm ' + n2 + ' — ' + cfg.name + '">' +
              label + starsHtml +
            '</button></div>';
        }
        html += '</li>';
      }
      html += '</ol>';
      html += '<div class="path-tip">' + region.subtitle + '</div>';
      html += '</section>';
    });

    wrap.innerHTML = html;

    Array.prototype.forEach.call(wrap.querySelectorAll('.node button'), function (btn) {
      btn.addEventListener('click', function () {
        var li = btn.parentNode;
        var level = parseInt(li.dataset.level, 10);
        A.Sound.click();
        A.startLevel(level);
      });
    });

    A.updateChrome();
    scrollTarget = wrap.querySelector('.node.current');
    if (scrollTarget) {
      setTimeout(function () {
        scrollTarget.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 60);
    }
    if (A.Ads) A.Ads.mountSlots(document.getElementById('adSlotMap'));
  };

  Map.show = function () {
    A.showScreen('map');
    Map.render();
  };

  global.BaklavaMap = Map;
  A.Map = Map;
})(window);
