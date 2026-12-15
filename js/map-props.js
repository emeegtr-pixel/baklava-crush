/* ==========================================================================
   Baklava Crush — HARİTA VEKTÖR SÜSLERİ
   ---------------------------------------------------------------------------
   Yolun iki yanına dizilen el çizimi SVG öğeler. Referans sahnelerdeki
   saray sofrası dilini yakalar: künefe kulesi, baklava tepsisi, altın köşk,
   mermer çeşme, fıstık kâsesi, kemerli kapı, bakır cezve, fener, servi,
   gül çalısı, lale.

   Neden ayrı dosya?
     • Her sprite kendi viewBox'ında, yalnızca vektör — çözünürlükten bağımsız,
       retina ekranda net, tek bir dosyada ~14 KB.
     • Yerleşim deterministik: bölüm numarasından türetilir, her açılışta
       aynı sahne görünür (rastgele zıplama yok).

   Yerleşim kuralı
     • Süsler düğümlerin ARASINA yerleşir (madalyonların üstüne binmez).
     • Yolun dışında kalır: ofset, yolun yarı genişliği + pay.
     • Her dünyada 2 "anıt" (köşk, çeşme) + 4-6 küçük süs.
   ========================================================================== */
(function (global) {
  'use strict';

  var P = {};
  var L = global.BaklavaMapLayout;

  /* ------------------------------------------------------------------------
     Yarım tonlar — tüm sprite'lar aynı paleti paylaşır (tutarlı görünüm)
     ------------------------------------------------------------------------ */
  var GOLD_D = '#8a5f14', GOLD = '#c9a227', GOLD_L = '#f3dda0', GOLD_XL = '#fff6d6';
  var MARBLE_D = '#c8bfa8', MARBLE = '#eee7d6', MARBLE_L = '#fbf8ef';
  var GREEN_D = '#4b7a4a', GREEN = '#79a866', GREEN_L = '#a7cd92';
  var PIST_D = '#7d9c2f', PIST = '#a8c246', PIST_L = '#c8dd77';
  var COPPER_D = '#8c4a24', COPPER = '#c87338', COPPER_L = '#e29a5c';
  var WATER_D = '#4fa8b8', WATER = '#8ed6de', WATER_L = '#c8eff3';

  /* Ortak: yumuşak zemin gölgesi */
  function shadow(cx, cy, rx, ry, op) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry +
      '" fill="#6d4a0e" opacity="' + (op || 0.16) + '"/>';
  }

  /* ======================================================================
     1. KÜNEFE KULESİ — tel kadayıf yığını, fıstık ve kaymak
     ====================================================================== */
  P.kunefe =
    '<svg viewBox="0 0 100 92" aria-hidden="true">' +
      shadow(50, 86, 32, 6) +
      /* gümüş tepsi */
      '<ellipse cx="50" cy="80" rx="34" ry="9" fill="' + MARBLE_D + '"/>' +
      '<ellipse cx="50" cy="77.5" rx="34" ry="9" fill="' + MARBLE + '"/>' +
      '<ellipse cx="50" cy="76" rx="27" ry="6.4" fill="' + MARBLE_L + '"/>' +
      /* kadayıf gövdesi: katmanlı teller */
      '<path d="M22 74 Q24 44 50 40 Q76 44 78 74 Q50 82 22 74 Z" fill="#b5701f"/>' +
      '<path d="M25 72 Q27 47 50 43 Q73 47 75 72 Q50 79 25 72 Z" fill="#dd9433"/>' +
      '<g stroke="#f2b45c" stroke-width="1.5" fill="none" opacity=".85">' +
        '<path d="M28 70 Q32 54 50 50 Q68 54 72 70"/>' +
        '<path d="M30 63 Q36 51 50 48 Q64 51 70 63"/>' +
        '<path d="M27 75 Q34 58 50 55 Q66 58 73 75"/>' +
      '</g>' +
      '<g stroke="#a5621a" stroke-width="1" fill="none" opacity=".5">' +
        '<path d="M31 68 Q36 55 50 52 Q64 55 69 68"/>' +
        '<path d="M33 61 Q39 50 50 47 Q61 50 67 61"/>' +
      '</g>' +
      /* üstte kaymak */
      '<ellipse cx="50" cy="45" rx="13" ry="6" fill="#fffdf6"/>' +
      '<ellipse cx="47" cy="43.6" rx="7" ry="3" fill="#ffffff"/>' +
      /* fıstık kırıntısı */
      '<g fill="' + PIST + '">' +
        '<circle cx="41" cy="41" r="1.7"/><circle cx="46" cy="38.6" r="1.5"/>' +
        '<circle cx="52" cy="39.4" r="1.8"/><circle cx="57" cy="42" r="1.4"/>' +
        '<circle cx="44" cy="44.6" r="1.3"/><circle cx="55" cy="45.4" r="1.2"/>' +
      '</g>' +
      '<g fill="' + PIST_D + '" opacity=".85">' +
        '<circle cx="37" cy="44" r="1.2"/><circle cx="60" cy="44.6" r="1.1"/>' +
        '<circle cx="49" cy="36.6" r="1.2"/>' +
      '</g>' +
    '</svg>';

  /* ======================================================================
     2. BAKLAVA TEPSİSİ — altın tepside baklava dilimleri
     ====================================================================== */
  P.baklava =
    '<svg viewBox="0 0 100 88" aria-hidden="true">' +
      shadow(50, 82, 30, 5.5) +
      '<ellipse cx="50" cy="76" rx="32" ry="8.5" fill="' + GOLD_D + '"/>' +
      '<ellipse cx="50" cy="73" rx="32" ry="8.5" fill="' + GOLD + '"/>' +
      '<ellipse cx="50" cy="71.4" rx="26" ry="6.2" fill="' + GOLD_L + '"/>' +
      /* dilimler: arkadan öne */
      '<g>' +
        '<path d="M28 66 L36 46 L46 52 L40 69 Z" fill="#c98a2c"/>' +
        '<path d="M36 46 L46 52 L44 49 Z" fill="#e8b25a"/>' +
        '<path d="M72 66 L64 46 L54 52 L60 69 Z" fill="#c07f24"/>' +
        '<path d="M64 46 L54 52 L56 49 Z" fill="#e0a94f"/>' +
        /* orta dilim (önde, en parlak) */
        '<path d="M50 72 L42 50 L50 45 L58 50 Z" fill="#d99433"/>' +
        '<path d="M50 45 L58 50 L50 55 L42 50 Z" fill="#f0bd66"/>' +
        '<path d="M50 55 L58 50 L58 53 L50 58 Z" fill="#b97a22" opacity=".6"/>' +
        /* bal şerbeti parlaması */
        '<path d="M46 52 L50 50 L54 52 L50 54 Z" fill="#fff1c4" opacity=".8"/>' +
      '</g>' +
      /* fıstık serpintisi */
      '<g fill="' + PIST + '">' +
        '<rect x="48" y="46" width="4" height="1.8" rx=".9"/>' +
        '<rect x="44" y="50" width="3.4" height="1.6" rx=".8"/>' +
        '<rect x="53" y="49" width="3.6" height="1.7" rx=".8"/>' +
      '</g>' +
      '<g fill="' + PIST_D + '" opacity=".8">' +
        '<rect x="38" y="55" width="3" height="1.5" rx=".7"/>' +
        '<rect x="60" y="56" width="3" height="1.5" rx=".7"/>' +
      '</g>' +
    '</svg>';

  /* ======================================================================
     3. ALTIN KÖŞK — kubbeli, sütunlu, kırmızı perdeli gölgelik
     ====================================================================== */
  P.gazebo =
    '<svg viewBox="0 0 110 130" aria-hidden="true">' +
      shadow(55, 122, 38, 7) +
      /* taban */
      '<path d="M18 118 L92 118 L88 108 L22 108 Z" fill="' + MARBLE_D + '"/>' +
      '<path d="M20 111 L90 111 L88 107 L22 107 Z" fill="' + MARBLE_L + '"/>' +
      /* arka perde */
      '<path d="M30 108 L30 62 Q55 52 80 62 L80 108 Z" fill="#8e2b34"/>' +
      '<path d="M34 104 L34 64 Q55 55 76 64 L76 104 Z" fill="#b23a45"/>' +
      /* sütunlar */
      '<g>' +
        '<rect x="24" y="60" width="8" height="48" rx="2" fill="' + MARBLE + '"/>' +
        '<rect x="78" y="60" width="8" height="48" rx="2" fill="' + MARBLE + '"/>' +
        '<rect x="24" y="60" width="3" height="48" fill="' + MARBLE_L + '"/>' +
        '<rect x="78" y="60" width="3" height="48" fill="' + MARBLE_L + '"/>' +
      '</g>' +
      /* saçak */
      '<path d="M20 60 Q55 46 90 60 L90 66 Q55 52 20 66 Z" fill="' + GOLD + '"/>' +
      '<g fill="' + GOLD_L + '">' +
        '<circle cx="28" cy="65" r="2"/><circle cx="39" cy="62" r="2"/>' +
        '<circle cx="50" cy="60" r="2"/><circle cx="61" cy="62" r="2"/>' +
        '<circle cx="72" cy="65" r="2"/>' +
      '</g>' +
      /* kubbe */
      '<path d="M26 56 Q55 12 84 56 Z" fill="' + GOLD_D + '"/>' +
      '<path d="M29 55 Q55 18 81 55 Z" fill="' + GOLD + '"/>' +
      '<path d="M33 52 Q55 26 72 50 Q55 34 36 56 Z" fill="' + GOLD_L + '" opacity=".85"/>' +
      /* dilim çizgileri */
      '<g stroke="' + GOLD_D + '" stroke-width="1" opacity=".45" fill="none">' +
        '<path d="M55 18 L38 55"/><path d="M55 18 L72 55"/><path d="M55 18 L55 56"/>' +
      '</g>' +
      /* tepelik */
      '<rect x="53.6" y="6" width="2.8" height="12" rx="1.4" fill="' + GOLD + '"/>' +
      '<circle cx="55" cy="5" r="3.4" fill="' + GOLD_L + '"/>' +
      '<circle cx="55" cy="5" r="1.5" fill="' + GOLD_XL + '"/>' +
      /* fenerler */
      '<g>' +
        '<circle cx="22" cy="80" r="6" fill="#ffe1a0" opacity=".55"/>' +
        '<path d="M22 74 L27 82 H17 Z" fill="' + GOLD_L + '"/>' +
        '<circle cx="88" cy="80" r="6" fill="#ffe1a0" opacity=".55"/>' +
        '<path d="M88 74 L93 82 H83 Z" fill="' + GOLD_L + '"/>' +
      '</g>' +
    '</svg>';

  /* ======================================================================
     4. MERMER ÇEŞME — turkuaz su, fıskiyeli
     ====================================================================== */
  P.fountain =
    '<svg viewBox="0 0 100 104" aria-hidden="true">' +
      shadow(50, 98, 30, 5.5) +
      /* havuz */
      '<ellipse cx="50" cy="88" rx="32" ry="10" fill="' + MARBLE_D + '"/>' +
      '<ellipse cx="50" cy="85" rx="32" ry="10" fill="' + MARBLE + '"/>' +
      '<ellipse cx="50" cy="83.6" rx="25" ry="7.2" fill="' + WATER_D + '"/>' +
      '<ellipse cx="50" cy="82.6" rx="25" ry="7.2" fill="' + WATER + '"/>' +
      '<ellipse cx="44" cy="80.6" rx="10" ry="3" fill="' + WATER_L + '" opacity=".9"/>' +
      /* gövde */
      '<path d="M44 84 L44 60 L56 60 L56 84 Z" fill="' + MARBLE_D + '"/>' +
      '<path d="M45.5 84 L45.5 61 L50 61 L50 84 Z" fill="' + MARBLE_L + '"/>' +
      '<ellipse cx="50" cy="59" rx="13" ry="4.4" fill="' + MARBLE + '"/>' +
      '<ellipse cx="50" cy="57.6" rx="13" ry="4.4" fill="' + MARBLE_L + '"/>' +
      /* fıskiye */
      '<rect x="48.6" y="44" width="2.8" height="14" rx="1.4" fill="' + MARBLE + '"/>' +
      '<circle cx="50" cy="42" r="3.2" fill="' + MARBLE_L + '"/>' +
      '<g stroke="' + WATER_L + '" stroke-width="1.6" fill="none" opacity=".9" stroke-linecap="round">' +
        '<path d="M50 40 Q40 30 34 44"/><path d="M50 40 Q60 30 66 44"/>' +
        '<path d="M50 40 Q44 34 41 50"/><path d="M50 40 Q56 34 59 50"/>' +
      '</g>' +
      '<g fill="' + WATER_L + '" opacity=".85">' +
        '<circle cx="34" cy="46" r="1.8"/><circle cx="66" cy="46" r="1.8"/>' +
        '<circle cx="41" cy="52" r="1.5"/><circle cx="59" cy="52" r="1.5"/>' +
      '</g>' +
    '</svg>';

  /* ======================================================================
     5. FIRTIK K�SES� � bak�r k�se, ye�il f�st�k
     ====================================================================== */
  P.nuts =
    '<svg viewBox="0 0 80 66" aria-hidden="true">' +
      shadow(40, 60, 24, 4.5) +
      /* kâse */
      '<path d="M12 30 Q40 62 68 30 Z" fill="' + COPPER_D + '"/>' +
      '<path d="M14 30 Q40 58 66 30 Z" fill="' + COPPER + '"/>' +
      '<path d="M20 34 Q40 52 58 33 Q40 44 20 34 Z" fill="' + COPPER_L + '" opacity=".55"/>' +
      '<ellipse cx="40" cy="30" rx="28" ry="6.5" fill="' + COPPER_D + '"/>' +
      /* fıstıklar */
      '<g>' +
        '<ellipse cx="28" cy="28" rx="6" ry="4.4" fill="' + PIST + '" transform="rotate(-16 28 28)"/>' +
        '<ellipse cx="41" cy="26" rx="6.4" ry="4.6" fill="' + PIST_L + '" transform="rotate(8 41 26)"/>' +
        '<ellipse cx="53" cy="28.4" rx="5.6" ry="4.2" fill="' + PIST + '" transform="rotate(-8 53 28)"/>' +
        '<ellipse cx="35" cy="22.6" rx="5.4" ry="4" fill="' + PIST_D + '" transform="rotate(20 35 22)"/>' +
        '<ellipse cx="47" cy="22" rx="5" ry="3.8" fill="' + PIST + '" transform="rotate(-22 47 22)"/>' +
      '</g>' +
      '<g fill="' + PIST_D + '" opacity=".45">' +
        '<ellipse cx="30" cy="27" rx="3" ry="1.4" transform="rotate(-16 30 27)"/>' +
        '<ellipse cx="43" cy="25" rx="3" ry="1.4" transform="rotate(8 43 25)"/>' +
      '</g>' +
    '</svg>';

  /* ======================================================================
     6. KEMERLİ KAPI — mermer kemer, geometrik işleme
     ====================================================================== */
  P.arch =
    '<svg viewBox="0 0 88 116" aria-hidden="true">' +
      shadow(44, 110, 30, 5.5) +
      /* dış gövde */
      '<path d="M10 110 L10 52 Q44 8 78 52 L78 110 Z" fill="' + MARBLE_D + '"/>' +
      '<path d="M13 110 L13 53 Q44 13 75 53 L75 110 Z" fill="' + MARBLE + '"/>' +
      /* kemer boşluğu */
      '<path d="M26 110 L26 58 Q44 34 62 58 L62 110 Z" fill="#6e7d84"/>' +
      '<path d="M28 110 L28 59 Q44 38 60 59 L60 110 Z" fill="#8b9aa2" opacity=".75"/>' +
      /* kemer taşı işlemesi */
      '<path d="M13 53 Q44 13 75 53 L70 55 Q44 20 18 55 Z" fill="' + MARBLE_L + '"/>' +
      '<g stroke="' + MARBLE_D + '" stroke-width="1" opacity=".65" fill="none">' +
        '<path d="M26 56 Q44 34 62 56"/>' +
        '<path d="M13 66 L75 66" opacity=".35"/>' +
      '</g>' +
      /* altın süs */
      '<g fill="' + GOLD + '" opacity=".85">' +
        '<circle cx="44" cy="26" r="2.6"/>' +
        '<circle cx="26" cy="46" r="2"/><circle cx="62" cy="46" r="2"/>' +
      '</g>' +
      /* sütun başlıkları */
      '<rect x="8" y="56" width="8" height="5" rx="1.6" fill="' + MARBLE_L + '"/>' +
      '<rect x="72" y="56" width="8" height="5" rx="1.6" fill="' + MARBLE_L + '"/>' +
    '</svg>';

  /* ======================================================================
     7. BAKIR CEZVE — uzun saplı kahve ibriği, köz üstünde
     ====================================================================== */
  P.cezve =
    '<svg viewBox="0 0 90 74" aria-hidden="true">' +
      shadow(44, 68, 26, 4.5) +
      /* köz mangalı */
      '<ellipse cx="44" cy="64" rx="22" ry="6" fill="' + COPPER_D + '"/>' +
      '<ellipse cx="44" cy="62" rx="22" ry="6" fill="' + COPPER + '"/>' +
      '<g fill="#ff9a3c" opacity=".9">' +
        '<circle cx="34" cy="61" r="1.8"/><circle cx="42" cy="62.4" r="1.6"/>' +
        '<circle cx="50" cy="61.4" r="1.9"/><circle cx="55" cy="62.6" r="1.3"/>' +
      '</g>' +
      /* gövde */
      '<path d="M32 58 Q28 40 34 32 L54 32 Q60 40 56 58 Z" fill="' + COPPER_D + '"/>' +
      '<path d="M34 57 Q31 41 36 33 L50 33 Q56 47 54 57 Z" fill="' + COPPER + '"/>' +
      '<path d="M37 54 Q35 42 38 36 L42 36 Q39 46 40 54 Z" fill="' + COPPER_L + '" opacity=".7"/>' +
      /* ağız */
      '<ellipse cx="44" cy="32" rx="11" ry="3.4" fill="' + COPPER_D + '"/>' +
      '<ellipse cx="44" cy="31.4" rx="8" ry="2.2" fill="#4a2a12"/>' +
      /* sap */
      '<path d="M54 36 L76 22" stroke="' + COPPER_D + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M54 35.4 L76 21.6" stroke="' + COPPER_L + '" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>' +
      /* buhar */
      '<g stroke="#ffffff" stroke-width="1.8" fill="none" opacity=".5" stroke-linecap="round">' +
        '<path d="M40 26 Q36 20 40 14"/><path d="M48 25 Q52 19 48 13"/>' +
      '</g>' +
    '</svg>';

  /* ======================================================================
     8. LALE DEMETİ — bahçe süsü
     ====================================================================== */
  P.tulips =
    '<svg viewBox="0 0 60 64" aria-hidden="true">' +
      shadow(30, 60, 17, 3.6) +
      '<g stroke="' + GREEN_D + '" stroke-width="1.8" fill="none" stroke-linecap="round">' +
        '<path d="M30 58 L30 34"/><path d="M30 58 Q22 44 18 34"/>' +
        '<path d="M30 58 Q38 44 42 34"/>' +
      '</g>' +
      '<g fill="' + GREEN + '">' +
        '<path d="M30 56 Q22 50 19 40 Q27 46 30 54 Z"/>' +
        '<path d="M30 56 Q38 50 41 40 Q33 46 30 54 Z"/>' +
      '</g>' +
      /* laleler */
      '<path d="M26 34 q-6 -10 0 -16 q6 6 0 16 Z" fill="#e2607f"/>' +
      '<path d="M34 34 q-6 -10 0 -17 q6 7 0 17 Z" fill="#ef7d97"/>' +
      '<path d="M30 32 q-7 -11 0 -19 q7 8 0 19 Z" fill="#f28fa6"/>' +
      '<path d="M30 30 q-3 -8 0 -14" stroke="#c9405f" stroke-width="1" fill="none" opacity=".5"/>' +
    '</svg>';

  /* ======================================================================
     9. GÜL ÇALISI — pembe güller (mevcut çalının zenginleştirilmiş hâli)
     ====================================================================== */
  P.roses =
    '<svg viewBox="0 0 72 46" aria-hidden="true">' +
      shadow(36, 42, 24, 4) +
      '<circle cx="20" cy="30" r="11" fill="' + GREEN_D + '"/>' +
      '<circle cx="36" cy="26" r="14" fill="' + GREEN + '"/>' +
      '<circle cx="52" cy="31" r="10" fill="' + GREEN_D + '"/>' +
      '<circle cx="29" cy="21" r="9" fill="' + GREEN_L + '" opacity=".75"/>' +
      /* güller */
      '<g>' +
        '<circle cx="22" cy="26" r="4.6" fill="#f2a7bb"/><circle cx="22" cy="26" r="2.2" fill="#e07d99"/>' +
        '<circle cx="38" cy="20" r="5.2" fill="#f7bccb"/><circle cx="38" cy="20" r="2.6" fill="#e58ba3"/>' +
        '<circle cx="51" cy="27" r="4.2" fill="#f2a7bb"/><circle cx="51" cy="27" r="2" fill="#e07d99"/>' +
        '<circle cx="31" cy="33" r="3.8" fill="#fbd3dd"/><circle cx="31" cy="33" r="1.8" fill="#eea3b6"/>' +
      '</g>' +
      /* küçük beyaz çiçekler */
      '<g fill="#ffffff" opacity=".9">' +
        '<circle cx="15" cy="33" r="1.8"/><circle cx="44" cy="32" r="1.6"/>' +
        '<circle cx="58" cy="33" r="1.5"/><circle cx="27" cy="17" r="1.4"/>' +
      '</g>' +
    '</svg>';

  /* ======================================================================
     10. SERVİ — ince uzun selvi
     ====================================================================== */
  P.cypress =
    '<svg viewBox="0 0 40 96" aria-hidden="true">' +
      shadow(20, 92, 12, 3.4) +
      '<path d="M20 92 C6 68 10 32 20 6 C30 32 34 68 20 92 Z" fill="' + GREEN_D + '"/>' +
      '<path d="M20 90 C9 68 13 34 20 10 C27 34 31 68 20 90 Z" fill="' + GREEN + '"/>' +
      '<path d="M20 88 C14 66 16 38 20 16" fill="none" stroke="' + GREEN_L + '" stroke-width="1.6" opacity=".5"/>' +
    '</svg>';

  /* ======================================================================
     11. FENER — altın sokak lambası
     ====================================================================== */
  /* ======================================================================
     FENER — saray yolu kandili: pirinç direk üzerinde altıgen cam fener,
     içinde sıcak mum ışığı. (Eski üçgen "külah" biçimi parti şapkası gibi
     okunuyordu; kandil silueti referans sahnelerdekiyle aynı dile getirildi.)
     ====================================================================== */
  P.lamp =
    '<svg viewBox="0 0 44 92" aria-hidden="true">' +
      shadow(22, 88, 12, 3.4) +
      /* pirinç direk + taş kaide */
      '<rect x="15" y="80" width="14" height="5" rx="2" fill="' + MARBLE_D + '"/>' +
      '<rect x="19.6" y="46" width="4.8" height="36" rx="2.2" fill="' + GOLD_D + '"/>' +
      '<rect x="20.3" y="46" width="1.6" height="36" fill="' + GOLD_L + '" opacity=".65"/>' +
      '<rect x="17.4" y="44" width="9.2" height="3.2" rx="1.4" fill="' + GOLD + '"/>' +
      /* sıcak ışık halesi */
      '<circle cx="22" cy="31" r="15" fill="#ffd88a" opacity=".3"/>' +
      /* altıgen cam gövde */
      '<path d="M14.5 34 L22 19 L29.5 34 L29.5 41 L14.5 41 Z" fill="' + GOLD_L + '"/>' +
      '<path d="M16.6 33.4 L22 21.6 L27.4 33.4 L27.4 39 L16.6 39 Z" fill="#fff4d2" opacity=".92"/>' +
      '<path d="M22 22.6 L26.4 33.4 L26.4 38.4 L22 38.4 Z" fill="#ffe6a8" opacity=".75"/>' +
      /* camı tutan pirinç çerçeve */
      '<g stroke="' + GOLD + '" stroke-width="1.4" fill="none" stroke-linejoin="round">' +
        '<path d="M14.5 34 L22 19 L29.5 34 L29.5 41 L14.5 41 Z"/>' +
        '<path d="M22 19 L22 41"/>' +
      '</g>' +
      /* külah kapak + tepelik */
      '<path d="M13.4 19.6 L22 12.6 L30.6 19.6 Z" fill="' + GOLD + '"/>' +
      '<path d="M15.2 18.4 L22 13.8 L28.8 18.4 Z" fill="' + GOLD_L + '" opacity=".8"/>' +
      '<circle cx="22" cy="10.4" r="2.6" fill="' + GOLD_L + '"/>' +
      '<circle cx="22" cy="10.4" r="1.1" fill="#fffbe8"/>' +
      /* altlık */
      '<rect x="12.6" y="41" width="18.8" height="3.4" rx="1.6" fill="' + GOLD + '"/>' +
    '</svg>';

  /* ------------------------------------------------------------------------
     Boyutlar (px) — sprite'ın ekranda kaç piksel genişlik kapladığı
     Referans sahnelerdeki gibi: süsler yolu çevreleyen zengin bir şerit
     oluşturacak kadar büyük.
     ------------------------------------------------------------------------ */
  var W = {
    kunefe: 92, baklava: 84, gazebo: 118, fountain: 92, nuts: 64,
    arch: 72, cezve: 58, tulips: 48, roses: 62, cypress: 50, lamp: 48
  };

  /* Anıtlar (büyük, seyrek) ve küçük süsler (sık) */
  var LANDMARKS = ['gazebo', 'fountain', 'arch', 'kunefe', 'baklava'];
  var SMALLS = ['roses', 'cypress', 'lamp', 'tulips', 'nuts', 'cezve'];

  P.width = function (kind) { return W[kind] || 40; };
  P.has = function (kind) { return !!P[kind]; };

  /* ------------------------------------------------------------------------
     Eğri örnekleyici
     Yol Catmull-Rom → kübik bezier ile çiziliyor (js/map-layout.js).
     Süsleri kirişin ortasına değil, GERÇEK eğrinin üzerine koymak için
     aynı matematiği burada da uygulayıp parametrik nokta hesaplıyoruz.
     ------------------------------------------------------------------------ */
  function bezierPoint(p0, p1, p2, p3, t) {
    var c1x = p1.x + (p2.x - p0.x) / 6;
    var c1y = p1.y + (p2.y - p0.y) / 6;
    var c2x = p2.x - (p3.x - p1.x) / 6;
    var c2y = p2.y - (p3.y - p1.y) / 6;
    var u = 1 - t;
    var a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return {
      x: a * p1.x + b * c1x + c * c2x + d * p2.x,
      y: a * p1.y + b * c1y + c * c2y + d * p2.y
    };
  }

  /* i. parçanın t anındaki gerçek eğri noktası */
  function curveAt(points, i, t) {
    var p0 = points[i - 1] || points[i];
    var p1 = points[i];
    var p2 = points[i + 1];
    var p3 = points[i + 2] || p2;
    return bezierPoint(p0, p1, p2, p3, t);
  }

  /* ------------------------------------------------------------------------
     Yerleşim
     Süsler GERÇEK eğri üzerinde örneklenir (parça ortası), yolun dışına
     itilir. Böylece virajlarda bile yola binmez.
     Her parçada iki tarafa birer süs → referanstaki zengin kenar şeridi.
     ------------------------------------------------------------------------ */
  /* Sprite'ların gerçek en-boy oranı (viewBox'tan) — çakışma testi için */
  var AR = {
    kunefe: 0.92, baklava: 0.88, gazebo: 1.18, fountain: 1.04, nuts: 0.83,
    arch: 1.32, cezve: 0.82, tulips: 1.07, roses: 0.64, cypress: 2.4, lamp: 2.09
  };

  P.place = function (points, width, seed) {
    if (!points || points.length < 2) return '';
    var W0 = width || 560;
    var roadPx = L && L.roadPx ? L.roadPx(W0) : W0 * 0.22;
    /* korkuluk (≈16 px) yolun dışında durur; süsler onun da dışına yerleşir */
    var fromCentre = roadPx / 2 + 20;
    var out = '';
    var rand = mulberry(seed * 7919 + 13);

    /* Yerleşmiş süsler — üst üste binmeyi önler */
    var placed = [];

    function overlaps(xPct, y, wPct, hPct) {
      for (var k = 0; k < placed.length; k++) {
        var q = placed[k];
        /* yatayda kesişiyorsa VE dikeyde kesişiyorsa çakışma var */
        var hx = (q.w + wPct) * 0.5;
        var hy = (q.h + hPct) * 0.5;
        if (Math.abs(q.x - xPct) < hx && Math.abs(q.y - y) < hy) return true;
      }
      return false;
    }

    function put(kind, side, cx, cy) {
      if (!P[kind]) return '';
      var wpx = W[kind];
      var wPct = wpx / W0 * 100;
      var hPct = (wpx * (AR[kind] || 1)) / W0 * 100;
      var gap = (fromCentre + wpx / 2) / W0 * 100;
      var x = side === 'right' ? cx + gap : cx - gap;
      var minX = wPct / 2 + 0.5, maxX = 100 - wPct / 2 - 0.5;
      if (x < minX || x > maxX) {
        side = side === 'right' ? 'left' : 'right';
        x = side === 'right' ? cx + gap : cx - gap;
        if (x < minX || x > maxX) return '';
      }
      if (overlaps(x, cy, wPct, hPct)) return '';

      /* Aynı tarafta dikey nefes payı: anıtla fener üst üste binmesin.
         (Farklı yüksekliklerdeki iki süs yan yana yığılınca kalabalık oluyor.) */
      for (var k = 0; k < placed.length; k++) {
        var q = placed[k];
        if (q.side === side && Math.abs(q.y - cy) < 150) return '';
      }

      placed.push({ x: x, y: cy, w: wPct, h: hPct, side: side });
      return '<span class="sc-orn sc-orn-' + kind + (side === 'right' ? ' is-right' : '') +
        '" style="left:' + x.toFixed(2) + '%;top:' + Math.round(cy) +
        'px;width:' + wpx + 'px" aria-hidden="true">' + P[kind] + '</span>';
    }

    /* Süsler seyrek: her parçada TEK süs, taraf dönüşümlü. Yol kenarı
       kalabalık değil, referanstaki gibi ferah bir şerit olur. */
    for (var i = 1; i < points.length - 1; i++) {
      var c = curveAt(points, i, (i % 2) ? 0.42 : 0.58);
      var side = (i + seed) % 2 ? 'right' : 'left';

      if ((i + seed) % 3 === 0) {
        out += put(LANDMARKS[Math.floor(rand() * LANDMARKS.length)], side, c.x, c.y);
      } else {
        out += put(SMALLS[Math.floor(rand() * SMALLS.length)], side, c.x, c.y);
      }
    }
    return out;
  };

  /* küçük deterministik PRNG */
  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  global.BaklavaMapProps = P;
})(window);
