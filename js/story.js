/* ==========================================================================
   Baklava Crush — Hikâye ("Sarayın Büyülü Lezzetleri")
   --------------------------------------------------------------------------
   Veri: js/data.js → STORY (on perde, önsöz, karakterler, son söz).
   Bu dosya yalnızca anlatıyı arayüze taşır:
     • Açılış önsözü (ilk ziyarette üç sayfalık anlatı)
     • Diyara giriş parşömeni (Map.announceWorld → openChapter)
     • Diyarı bitirince parşömen töreni (openClosing)
     • Hikâye Defteri (10 parşömen, karakterler, ilerleme)
   İlerleme A.state.story içinde tutulur: { seen: {}, done: {}, prologue }.
   ========================================================================== */
(function (global) {
  'use strict';

  var A = global.BaklavaApp;
  if (!A) return;
  var D = global.BaklavaData;
  var ST = D && D.story;
  if (!ST) return;

  var Story = {};

  function ic(name) {
    var U = global.BaklavaUI;
    return U && U.has(name) ? U.icon(name) : '';
  }

  function st() {
    var s = A.state;
    if (!s.story) s.story = { seen: {}, done: {}, prologue: false };
    if (!s.story.seen) s.story.seen = {};
    if (!s.story.done) s.story.done = {};
    return s.story;
  }

  Story.state = st;
  Story.total = ST.chapters.length;
  Story.chapterOf = function (level) {
    var r = D.regionOf(level || 1);
    return ST.chapters[(r.index || 1) - 1] || ST.chapters[0];
  };
  Story.regionChapter = function (region) {
    return ST.chapters[((region && region.index) || 1) - 1] || ST.chapters[0];
  };
  Story.isSeen = function (index) { return !!st().seen[index]; };
  Story.isDone = function (index) { return !!st().done[index]; };
  Story.collected = function () {
    var d = st().done;
    return ST.chapters.filter(function (c) { return !!d[c.index]; }).length;
  };

  function pips(count) {
    var out = '';
    for (var i = 1; i <= Story.total; i++) {
      out += '<i class="' + (i <= count ? 'on' : '') + '"></i>';
    }
    return '<span class="story-pips" aria-hidden="true">' + out + '</span>';
  }

  /* ------------------------------------------------------------- önsöz */
  function prologueHtml(page) {
    var p = ST.prologue[page];
    var last = page === ST.prologue.length - 1;
    var dots = ST.prologue.map(function (_, i) {
      return '<i class="' + (i === page ? 'on' : '') + '"></i>';
    }).join('');
    return '<div class="modal-brand"><img src="assets/brand/logo-192.png" alt="Baklava Crush" width="92" height="92"></div>' +
      '<div class="eyebrow">' + ST.title + '</div>' +
      '<h2>' + p.title + '</h2>' +
      '<p class="story-text">' + p.text + '</p>' +
      '<div class="story-dots" aria-hidden="true">' + dots + '</div>' +
      '<div class="actions">' +
        (page > 0 ? '<button class="btn soft" id="proPrev">' + ic('back') + 'Geri</button>' : '') +
        (last
          ? '<button class="btn wide" id="proGo">' + ic('map') + 'Saray Haritasına Git</button>'
          : '<button class="btn wide" id="proNext">Devam ' + ic('next') + '</button>') +
        (last ? '<button class="btn soft wide" id="proHelp">' + ic('book') + 'Önce Kuralları Göreyim</button>' : '') +
      '</div>';
  }

  Story.openPrologue = function (onDone, onHelp) {
    var page = 0;
    function show() {
      A.openModal(prologueHtml(page), 'story story-prologue');
      A.bindModal('proPrev', function () {
        A.Sound.click();
        page = Math.max(0, page - 1);
        show();
      });
      A.bindModal('proNext', function () {
        A.Sound.click();
        page = Math.min(ST.prologue.length - 1, page + 1);
        show();
      });
      A.bindModal('proGo', function () {
        A.Sound.click();
        st().prologue = true;
        A.save();
        A.closeModal();
        if (onDone) onDone();
      });
      A.bindModal('proHelp', function () {
        A.Sound.click();
        st().prologue = true;
        A.save();
        if (onHelp) onHelp();
      });
    }
    show();
  };

  /* ------------------------------------------------- diyara giriş parşömeni */
  Story.openChapter = function (region, onGo) {
    var ch = Story.regionChapter(region);
    var first = region.index === 1;
    var s2 = st();
    s2.seen[ch.index] = true;
    A.save();
    var U = global.BaklavaUI;
    A.openModal(
      '<div class="story-scroll">' +
        '<span class="story-seal" aria-hidden="true">' + (U && U.has('scroll') ? U.icon('scroll') : (ic('scroll') || '§')) + '</span>' +
        '<div class="eyebrow">' + (first ? 'Yolculuk başlıyor' : 'Yeni diyar açıldı') + ' · Dünya ' + region.index + '</div>' +
        '<h2>' + ch.title + '</h2>' +
        '<p class="wu-name">' + region.name + ' — ' + region.subtitle + '</p>' +
        '<p class="story-text">' + ch.text + '</p>' +
        '<blockquote class="story-quote">“' + ch.quote + '”<cite>' + ST.guide + '</cite></blockquote>' +
        '<div class="story-progress">' + pips(Story.collected()) + '<span>Parşömen ' + ch.index + ' / ' + Story.total + '</span></div>' +
        '<div class="actions">' +
          '<button class="btn wide" id="chGo">' + (first ? 'İlk Tarife Başla' : 'Yolculuğa Devam') + ' ' + ic('next') + '</button>' +
          '<button class="btn soft wide" id="chBook">' + ic('book') + 'Hikâye Defteri</button>' +
        '</div>' +
      '</div>', 'story story-unlock');
    A.bindModal('chGo', function () {
      A.Sound.click();
      A.closeModal();
      if (onGo) onGo();
    });
    A.bindModal('chBook', function () {
      A.Sound.click();
      Story.openJournal();
    });
  };

  /* -------------------------------------------- diyarı bitirince parşömen */
  function closingHtml(ch) {
    var final = ch.index === Story.total;
    return '<span class="story-seal" aria-hidden="true">' + (ic('scroll') || '§') + '</span>' +
      '<div class="eyebrow">Parşömen ' + ch.index + ' / ' + Story.total + ' toplandı</div>' +
      '<h2>' + (final ? 'Yüzyıl Sofrası Kuruldu!' : ch.title) + '</h2>' +
      '<p class="story-text">' + ch.closing + '</p>' +
      (final ? '<p class="story-epilogue">' + ST.epilogue + '</p>' : '') +
      '<blockquote class="story-quote">“' + ch.quote + '”<cite>' + ST.guide + '</cite></blockquote>' +
      '<div class="story-progress">' + pips(Story.collected()) + '<span>' + Story.collected() + ' / ' + Story.total + ' parşömen</span></div>' +
      '<div class="actions">' +
        (final
          ? '<button class="btn wide" id="clClose">' + ic('crown') + 'Sarayın Sofrasına Dön</button>'
          : '<button class="btn wide" id="clClose">' + ic('next') + 'Yolculuğa Devam</button>') +
        '<button class="btn soft wide" id="clBook">' + ic('book') + 'Hikâye Defteri</button>' +
      '</div>';
  }

  Story.openClosing = function (ch, onClose) {
    if (typeof ch === 'number') ch = ST.chapters[ch - 1];
    if (!ch) return;
    st().done[ch.index] = true;
    A.save();
    A.openModal(closingHtml(ch), 'story story-closing' + (ch.index === Story.total ? ' story-final' : ''));
    A.bindModal('clClose', function () {
      A.Sound.click();
      A.closeModal();
      if (onClose) onClose();
    });
    A.bindModal('clBook', function () {
      A.Sound.click();
      Story.openJournal();
    });
  };

  /* ----------------------------------------------------- Hikâye Defteri */
  function chapterItem(ch) {
    var done = Story.isDone(ch.index);
    var open = ch.from <= (A.state.unlocked || 1);
    if (!open) {
      return '<div class="story-ch is-locked">' +
        '<span class="sch-no">' + ch.index + '</span>' +
        '<span class="sch-body"><b>Bölüm ' + ch.from + ' ile açılır</b>' +
        '<i>' + ic('lock') + ' Parşömen hâlâ Tarçın Rüzgârı’nın elinde.</i></span>' +
        '<span class="sch-tag">' + ic('lock') + '</span>' +
      '</div>';
    }
    return '<details class="story-ch' + (done ? ' is-done' : ' is-open') + '"' + (done ? '' : ' open') + '>' +
      '<summary>' +
        '<span class="sch-no">' + ch.index + '</span>' +
        '<span class="sch-body"><b>' + ch.title + '</b>' +
        '<i>Dünya ' + ch.index + ' · Bölüm ' + ch.from + '–' + ch.to + '</i></span>' +
        '<span class="sch-tag">' + (done ? ic('check') + ' Toplandı' : 'Yolda') + '</span>' +
      '</summary>' +
      '<div class="sch-text">' +
        '<p>' + ch.text + '</p>' +
        (done ? '<p class="sch-closing">' + ch.closing + '</p>' : '') +
        '<blockquote class="story-quote">“' + ch.quote + '”</blockquote>' +
      '</div>' +
    '</details>';
  }

  Story.openJournal = function () {
    var got = Story.collected();
    var all = got >= Story.total;
    var chapters = ST.chapters.map(function (ch) {
      var r = D.regions[ch.index - 1] || {};
      var copy = {};
      for (var k in ch) copy[k] = ch[k];
      copy.from = r.from || ch.index;
      copy.to = r.to || ch.index;
      return chapterItem(copy);
    }).join('');
    var people = ST.characters.map(function (c) {
      return '<div class="story-person">' +
        '<span class="sp-ico" aria-hidden="true">' + ic(c.icon) + '</span>' +
        '<b>' + c.name + '</b>' +
        '<em>' + c.role + '</em>' +
        '<span>' + c.text + '</span>' +
      '</div>';
    }).join('');
    A.openModal(
      '<span class="story-seal" aria-hidden="true">' + ic('book') + '</span>' +
      '<div class="eyebrow">Hikâye Defteri</div>' +
      '<h2>' + ST.title + '</h2>' +
      '<p class="story-text">' + ST.premise + '</p>' +
      '<div class="story-progress story-progress-big">' + pips(got) +
        '<span><b>' + got + '</b> / ' + Story.total + ' parşömen toplandı</span></div>' +
      (all ? '<p class="story-epilogue">' + ST.epilogue + '</p>' : '') +
      '<h3 class="story-h">Parşömenler</h3>' +
      '<div class="story-list">' + chapters + '</div>' +
      '<h3 class="story-h">Sofranın Yüzleri</h3>' +
      '<div class="story-people">' + people + '</div>' +
      '<div class="actions"><button class="btn soft wide" id="storyClose">' + ic('close') + 'Kapat</button></div>',
      'story story-journal'
    );
    A.bindModal('storyClose', function () { A.closeModal(); });
  };

  global.BaklavaStory = Story;
  A.Story = Story;
})(window);
