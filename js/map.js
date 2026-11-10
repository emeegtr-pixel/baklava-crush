/* ==========================================================================
   Baklava Crush — Saray Haritası
   500 bölüm, 5 bölge; yılan biçiminde kıvrılan bir yol üzerinde ilerler.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  var D = global.BaklavaData;
  var Map = {};
  var scrollTarget = null;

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

      /* bölge başlığı */
      html += '<header class="region-head">' +
        '<span class="region-badge">' + region.from + '–' + region.to + '</span>' +
        '<h2>' + region.name + '</h2>' +
        '<p>' + region.desc + '</p>' +
        '<div class="region-stats">' +
          '<span>★ ' + stars + ' / ' + (levels * 3) + '</span>' +
          '<span>' + done + ' bölüm</span>' +
        '</div>' +
      '</header>';

      /* yol: her satır kendi kesikli çizgisiyle */
      var perRow = 6;
      var rowCount = Math.ceil(levels / perRow);
      html += '<ol class="path">';
      for (var rowIdx = 0; rowIdx < rowCount; rowIdx++) {
        html += '<li class="path-row' + (rowIdx % 2 === 0 ? ' ltr' : ' rtl') + '">';
        for (var colIdx = 0; colIdx < perRow; colIdx++) {
          var i = rowIdx * perRow + colIdx;
          if (i >= levels) break;
          var n2 = region.from + i;
          /* yılan düzeni: tek satırlar soldan sağa, çift satırlar sağdan sola */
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
    /* sayfa içi reklam alanı (yapılandırılmışsa) */
    if (A.Ads) A.Ads.mountSlots(document.getElementById('adSlotMap'));
  };

  Map.show = function () {
    A.showScreen('map');
    Map.render();
  };

  global.BaklavaMap = Map;
  A.Map = Map;
})(window);
