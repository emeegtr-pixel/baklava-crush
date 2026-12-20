/* ==========================================================================
   Baklava Crush — tahta motoru
   Şekilli tahtalar, jöle, zincir, kaya şekeri, karamel, malzeme düşürme,
   çizgili / bomba / renk bombası özel tatlıları ve yerçekimi.
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.BaklavaData;

  function k(r, c) { return r + ',' + c; }
  function parse(key) {
    var p = key.split(',');
    return { r: parseInt(p[0], 10), c: parseInt(p[1], 10) };
  }

  function Board(cfg, sweetTypes, seed) {
    this.cfg = cfg;
    this.rows = cfg.rows;
    this.cols = cfg.cols;
    this.mask = cfg.mask;
    this.types = sweetTypes.slice();
    this.seed = seed >>> 0;
    this.rnd = mulberry(this.seed || 1);
    this.counter = 0;
    this.grid = [];
    this.goals = {
      jelly: 0, chain: 0, caramel: 0, rock: 0, ingredient: 0
    };
    this.build();
  }

  function mulberry(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  Board.prototype.playable = function (r, c) {
    return r >= 0 && r < this.rows && c >= 0 && c < this.cols && this.mask[r][c] === 1;
  };
  Board.prototype.at = function (r, c) {
    return this.playable(r, c) ? this.grid[r][c] : null;
  };
  Board.prototype.isCandy = function (cell) {
    return !!cell && !cell.fixed && !cell.ingredient && cell.type >= 0;
  };
  /* Renk dengesi: aşırı baskın renk doğmasın (belgedeki spawn balancing).
     Hafif müdahale: seçilen renk ortalamanın %40 üstündeyse bir kez yeniden seç. */
  Board.prototype.pickType = function () {
    var n = this.types.length;
    if (!n) return 0;
    if (!this.colorCount) this.colorCount = {};
    var total = 0, i, t;
    for (i = 0; i < n; i++) total += (this.colorCount[this.types[i]] || 0);
    var mean = total / n;

    var pick = this.types[Math.floor(this.rnd() * n)];
    if (total > n * 6) {
      var guard = 0;
      while (guard++ < 3 && (this.colorCount[pick] || 0) > mean * 1.4) {
        pick = this.types[Math.floor(this.rnd() * n)];
      }
    }
    this.colorCount[pick] = (this.colorCount[pick] || 0) + 1;
    return pick;
  };

  Board.prototype.newCandy = function (type) {
    var t = type == null ? this.pickType() : type;
    if (type != null) {
      if (!this.colorCount) this.colorCount = {};
      this.colorCount[t] = (this.colorCount[t] || 0) + 1;
    }
    return {
      id: 'c' + (++this.counter),
      type: t,
      special: null,
      jelly: 0,
      chain: 0,
      ingredient: false,
      fixed: false
    };
  };

  /* -------------------------------------------------------------- kurulum */
  Board.prototype.build = function () {
    var r, c, cfg = this.cfg, obs = cfg.obstacles || {}, self = this;

    this.grid = [];
    if (cfg.grid) {
      /* Sabit tahta (Bölüm 1 eğitimi): türler elle dizilmiştir; rastgele
         doldurma ve eşleşme temizliği atlanır (test/tutorial.test.js doğrular). */
      for (r = 0; r < this.rows; r++) {
        var frow = [];
        for (c = 0; c < this.cols; c++) {
          var ft = cfg.grid[r] && cfg.grid[r][c];
          frow.push(this.playable(r, c) ? this.newCandy(typeof ft === 'number' ? ft : undefined) : null);
        }
        this.grid.push(frow);
      }
    } else {
      for (r = 0; r < this.rows; r++) {
        var row = [];
        for (c = 0; c < this.cols; c++) row.push(this.playable(r, c) ? this.newCandy() : null);
        this.grid.push(row);
      }

      /* Aynı renk üçlüsü doğmasın */
      for (r = 0; r < this.rows; r++) {
        for (c = 0; c < this.cols; c++) {
          if (!this.playable(r, c)) continue;
          var guard = 0;
          while (guard++ < 40 && this._createsMatch(r, c)) {
            var old = this.grid[r][c].type;
            if (this.colorCount && this.colorCount[old]) this.colorCount[old]--;
            this.grid[r][c].type = this.pickType();
          }
        }
      }
    }

    /* Malzeme: orta sıralara, sütunun AŞAĞISI AÇIK olan yerlere yerleştir.
       En üstten doğarsa yol çok uzundur; orta sıralar + yatay kaydırma ile
       oyuncu uygun sütunu seçebilir.

       Kritik: gates/donut/ring gibi oymalı tahtalarda sütunun altında delik
       olabilir. Oraya konan malzeme asla aşağı inemez → bölüm bitmez
       (ölçüldü: gates bölümleri 70 hamlede bile bitmiyordu). */
    if (cfg.goals.ingredient) {
      var selfIng = this;
      /* Sütunun en alt oynanabilir satırı (ring/donut'ta son satır delik!) */
      var bottomRow = function (col) {
        for (var rr = selfIng.rows - 1; rr >= 0; rr--) if (selfIng.playable(rr, col)) return rr;
        return -1;
      };
      var canFall = function (r, c) {
        var bottom = bottomRow(c);
        if (bottom < 0) return false;
        for (var rr = r + 1; rr <= bottom; rr++) {
          if (!selfIng.playable(rr, c)) return false;
          var cc = selfIng.grid[rr][c];
          if (cc && (cc.fixed || cc.ingredient)) return false;
        }
        /* satırda en az 5 oynanabilir hücre olsun: dar geçitlerde malzemenin
           yanında eşleşme kurulamıyor ve malzeme yerinden oynamıyor
           (ölçüldü: gates bölümünde malzeme 30 hamlede hiç kımıldamadı). */
        var open = 0;
        for (var cc2 = 0; cc2 < selfIng.cols; cc2++) if (selfIng.playable(r, cc2)) open++;
        return open >= 5;
      };

      var placed = 0;
      var spots = [];
      var selfQ = this;
      /* Kalite: malzemenin altındaki sütunda kaç hücre eşleşmeye girebiliyor?
         Eşleşme kurulamayan sütunda malzeme asla aşağı inemez (ölçüldü:
         donut'ta malzemeyi etkileyen tek hamle vardı). */
      var quality = function (r, c) {
        var q = 0, bottom = bottomRow(c);
        for (var rr = r + 1; rr <= bottom; rr++) {
          if (selfQ.canBeMatched(rr, c)) q += 2;
        }
        /* yatay hareket alanı */
        for (var cc = 0; cc < selfQ.cols; cc++) if (selfQ.playable(r, cc)) q += 0.2;
        return q;
      };

      /* orta sütunlar: kenar sütunlarda yatay eşleşme seçeneği azdır */
      for (r = 2; r <= 4; r++) {
        for (c = 2; c <= this.cols - 3; c++) {
          if (this.playable(r, c) && this.grid[r][c] && !this.grid[r][c].fixed &&
              canFall(r, c)) spots.push({ r: r, c: c, q: quality(r, c) });
        }
      }
      /* dar tahtalarda orta sütunlar yetersizse tüm sütunlara aç */
      if (spots.length < cfg.goals.ingredient * 3) {
        spots.length = 0;
        for (r = 2; r <= 4; r++) {
          for (c = 0; c < this.cols; c++) {
            if (this.playable(r, c) && this.grid[r][c] && !this.grid[r][c].fixed &&
                canFall(r, c)) spots.push({ r: r, c: c, q: quality(r, c) });
          }
        }
      }
      /* hâlâ yoksa daha geniş satır aralığı (ama yine düşebilir olmalı) */
      if (!spots.length) {
        for (r = 1; r < this.rows - 1; r++) {
          for (c = 0; c < this.cols; c++) {
            if (this.playable(r, c) && this.grid[r][c] && !this.grid[r][c].fixed &&
                canFall(r, c)) spots.push({ r: r, c: c, q: quality(r, c) });
          }
        }
      }
      /* en iyi sütunlardan rastgele seç (her oyun aynı olmasın) */
      spots.sort(function (a, b) { return b.q - a.q; });
      var keepTop = Math.max(cfg.goals.ingredient * 2, Math.ceil(spots.length * 0.6));
      spots.length = Math.min(spots.length, keepTop);
      for (var sh = spots.length - 1; sh > 0; sh--) {
        var jx = Math.floor(this.rnd() * (sh + 1));
        var tx = spots[sh]; spots[sh] = spots[jx]; spots[jx] = tx;
      }
      for (var si = 0; si < spots.length && placed < cfg.goals.ingredient; si++) {
        var sp = spots[si];
        this.grid[sp.r][sp.c] = {
          id: 'i' + (++this.counter), type: -1, special: null,
          jelly: 0, chain: 0, rock: 0, ingredient: true, fixed: false, caramel: 0
        };
        placed++;
      }
      /* yetersizse üst sıraları tara (yine düşebilirlik şartıyla) */
      var topRow = 0;
      while (placed < cfg.goals.ingredient && topRow < 2) {
        for (c = 0; c < this.cols && placed < cfg.goals.ingredient; c++) {
          if (!this.playable(topRow, c)) continue;
          if (this.grid[topRow][c] && !this.grid[topRow][c].fixed && canFall(topRow, c)) {
            this.grid[topRow][c] = {
              id: 'i' + (++this.counter), type: -1, special: null,
              jelly: 0, chain: 0, rock: 0, ingredient: true, fixed: false, caramel: 0
            };
            placed++;
          }
        }
        topRow++;
      }
    }

    /* Kaya şekeri: taşınmaz, 2 vuruş.
       Kaya ancak yanındaki bir eşleşme patlarsa hasar alır. Etrafı kapalı
       bir hücreye konursa bölüm sürünür (ölçüldü: donut'ta 2 hamlede
       vurulabilen kaya). Bu yüzden EN AZ 2, tercihen 3 açık komşusu olan
       hücreler seçilir. */
    if (cfg.goals.rock) {
      var selfR = this;
      var openNbrs = function (r, c) {
        var n = 0;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
          if (selfR.playable(r + d[0], c + d[1])) n++;
        });
        return n;
      };
      var rockPool = [];
      for (var rr0 = 1; rr0 <= this.rows - 2; rr0++) {
        for (var rc0 = 1; rc0 <= this.cols - 2; rc0++) {
          if (!this.playable(rr0, rc0)) continue;
          var rcell = this.grid[rr0][rc0];
          if (!rcell || rcell.fixed) continue;
          if (openNbrs(rr0, rc0) < 3) continue;
          /* satırı dar geçitse kaya da zor vurulur */
          var rowOpen = 0;
          for (var rcc = 0; rcc < this.cols; rcc++) if (this.playable(rr0, rcc)) rowOpen++;
          if (rowOpen < 5) continue;
          rockPool.push({ r: rr0, c: rc0 });
        }
      }
      if (rockPool.length < cfg.goals.rock) {
        rockPool = this._pickCells(obs.rock || 'random', cfg.goals.rock);
      }
      for (var rsh = rockPool.length - 1; rsh > 0; rsh--) {
        var rx = Math.floor(this.rnd() * (rsh + 1));
        var rt = rockPool[rsh]; rockPool[rsh] = rockPool[rx]; rockPool[rx] = rt;
      }
      rockPool.slice(0, cfg.goals.rock).forEach(function (p) {
        self.grid[p.r][p.c] = {
          id: 'r' + (++self.counter), type: -1, special: null,
          jelly: 0, chain: 0, rock: 2, ingredient: false, fixed: true, caramel: 0
        };
      });
    }

    /* Karamel barikat — bloklar ARALIKLI yerleştirilir.
       Yan yana konan blokları tek bir eşleşme birlikte kırıyordu (ölçüm:
       2 blokluk bölüm tek dokunuşta bitti). Aralık sayesinde her blok ayrı
       hamle ister. */
    if (cfg.goals.caramel) {
      var selfCar = this;
      var carPool = [];
      for (var cr0 = 1; cr0 <= this.rows - 2; cr0++) {
        for (var cc0 = 1; cc0 <= this.cols - 2; cc0++) {
          if (!this.playable(cr0, cc0)) continue;
          var ccell = this.grid[cr0][cc0];
          if (!ccell || ccell.fixed || ccell.ingredient) continue;
          var openC = 0;
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
            if (selfCar.playable(cr0 + d[0], cc0 + d[1])) openC++;
          });
          if (openC < 3) continue;
          carPool.push({ r: cr0, c: cc0 });
        }
      }
      if (carPool.length < cfg.goals.caramel) {
        carPool = this._pickCells('patches', cfg.goals.caramel);
      }
      for (var cs4 = carPool.length - 1; cs4 > 0; cs4--) {
        var cj = Math.floor(this.rnd() * (cs4 + 1));
        var ct = carPool[cs4]; carPool[cs4] = carPool[cj]; carPool[cj] = ct;
      }

      var minGap = cfg.goals.caramel <= 3 ? 3 : 2;
      var carPicked = [];
      var farEnough = function (pt, gap) {
        for (var q = 0; q < carPicked.length; q++) {
          var d0 = Math.max(Math.abs(pt.r - carPicked[q].r), Math.abs(pt.c - carPicked[q].c));
          if (d0 < gap) return false;
        }
        return true;
      };

      var gapPasses = [minGap, minGap - 1, 1];
      for (var gp = 0; gp < gapPasses.length && carPicked.length < cfg.goals.caramel; gp++) {
        for (var ci2 = 0; ci2 < carPool.length && carPicked.length < cfg.goals.caramel; ci2++) {
          var pt2 = carPool[ci2];
          if (carPicked.indexOf(pt2) !== -1) continue;
          if (!farEnough(pt2, gapPasses[gp])) continue;
          carPicked.push(pt2);
        }
      }

      carPicked.forEach(function (p2) {
        self.grid[p2.r][p2.c] = {
          id: 'm' + (++self.counter), type: -1, special: null,
          jelly: 0, chain: 0, rock: 0, ingredient: false, fixed: true, caramel: 1
        };
      });
    }

    /* Zincir: KOMPAKT küme — bir eşleşme 2-3 zinciri birden kırar.
       Dağınık yerleşim denendi: kaydırılamayan zincir tek başına kalınca
       kırılması 60+ hamle sürüyordu (ölçüldü). Küme, eşleşmeye girebilen
       ve satırı yeterince açık hücrelerde kurulur. */
    if (cfg.goals.chain) {
      var self2 = this;
      var maxOpen = 0;
      for (var ro = 0; ro < this.rows; ro++) {
        var ocount = 0;
        for (var oc = 0; oc < this.cols; oc++) if (this.playable(ro, oc)) ocount++;
        if (ocount > maxOpen) maxOpen = ocount;
      }
      var needOpen = Math.max(3, Math.min(5, maxOpen));
      var chained = this._blobCells(cfg.goals.chain, function (cl, r, c) {
        if (cl.fixed || cl.ingredient) return false;
        if (r < 2 || r > self2.rows - 3) return false;
        if (!self2.canBeMatched(r, c)) return false;
        var open = 0;
        for (var cc3 = 0; cc3 < self2.cols; cc3++) if (self2.playable(r, cc3)) open++;
        return open >= needOpen;
      });
      chained.forEach(function (p) {
        var cell = self2.grid[p.r][p.c];
        if (cell && !cell.fixed) cell.chain = 1;
      });
    }

    /* Jöle — engeller ve malzemeden SONRA yerleştirilir.
       Önce yerleştirilince kaya/karamel hücresi jöleyi eziyor (hedef
       sessizce küçülüyordu); malzeme hücresindeki jöle ise applyClear'da
       erken dönüş yüzünden hiç temizlenemiyordu.

       ÖNEMLİ: jöle TAHTAYA aittir, tatlıya değil. jellyMap konum başına
       tutulur ve her yerçekimi sonrası karolara yansıtılır. Eskiden jöle
       karo nesnesine bağlıydı: düşen tatlıyla birlikte geziyor, 2 katmanlı
       jöle ise tek vuruşta yok oluyordu. */
    this.jellyMap = this.jellyMap || {};
    if (cfg.goals.jelly) {
      var tier = obs.jellyTier || 1;
      var self3 = this;
      /* Kompakt küme: bir eşleşme 3-4 jöleyi birden indirir. Dağınık
         yerleşimde tek hücreyi vurmak ~14 hamle sürüyordu (ölçüldü). */
      var jcells = this._blobCells(cfg.goals.jelly, function (cl, r, c) {
        return !cl.ingredient && !cl.fixed && self3.canBeMatched(r, c) && r <= self3.rows - 3;
      });
      jcells.forEach(function (p) {
        var jcell = self.grid[p.r][p.c];
        if (!jcell || jcell.fixed || jcell.ingredient) return;
        self.jellyMap[k(p.r, p.c)] = tier;
        jcell.jelly = tier;
      });
    }

    /* Hedef sayaçlarını başlat ve bölüm tanımıyla eşitle */
    this.caramelMax = cfg.goals.caramel || 0;
    /* Hedef "kaç karamel BLOĞU kırıldı"dır; tahtada kaç tane durduğu değil.
       Eskiden hedef kalan blok sayısıydı ve karamel yeniden yayıldıkça
       hedef asla sıfırlanmıyordu (bölüm bitirilemiyordu — simülatörle
       ölçüldü). Artık kırılan her blok hedeften düşer. */
    this.caramelLeft = cfg.goals.caramel || 0;
    this.recount();
    this.syncCfgGoals();

    /* Kurulum hamlesiz ya da HAMLE FAKİRİ düşerse karıştır.
       (Tek hamle yetmiyor: düz tahta oyuncuyu sıkıştırıyor.) */
    for (var shuf = 0; shuf < 3 && this.moveCount(this.minMoves()) < this.minMoves(); shuf++) {
      this.shuffle();
    }
  };

  /* Yerleşim sırasında bazı hücreler kaya/karamel/malzemeye dönüştüğü için
     gerçek engel sayısı hedeften farklı olabilir; hedefleri gerçeğe göre yaz. */
  Board.prototype.syncCfgGoals = function () {
    var cfg = this.cfg, g = this.goals;
    if (!cfg.goalList) return;
    var self = this;
    var keep = [];
    cfg.goalList.forEach(function (goal) {
      if (goal.type === 'score') { keep.push(goal); return; }
      var actual = g[goal.type];
      if (goal.type === 'ingredient') {
        goal.count = cfg.goals.ingredient;
        keep.push(goal);
        return;
      }
      goal.count = actual;
      if (actual > 0) keep.push(goal);
    });
    cfg.goalList = keep;
    /* egzersiz hedefi yoksa puan hedefi tek başına yeter */
    if (keep.length <= 1 && cfg.goalList[0] && cfg.goalList[0].type === 'score') {
      cfg.goalList = [{ type: 'score' }];
    }
    return self.goals;
  };

  Board.prototype.recount = function () {
    var g = { jelly: 0, chain: 0, caramel: 0, rock: 0, ingredient: 0 };
    /* jöle sayısı konum haritasından: tatlı hareket etse de hedef değişmez */
    if (this.jellyMap) {
      var keys = Object.keys(this.jellyMap);
      for (var j = 0; j < keys.length; j++) if (this.jellyMap[keys[j]] > 0) g.jelly++;
    }
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        if (!cell) continue;
        if (!this.jellyMap && cell.jelly > 0) g.jelly++;
        if (cell.chain) g.chain++;
        if (cell.rock) g.rock++;
      }
    }
    /* karamel: hedef "kırılacak blok" — kalan blok sayısı değil */
    g.caramel = this.caramelLeft || 0;
    g.ingredient = this.cfg.goals.ingredient || 0;
    this.goals = g;
    return g;
  };

  /* Kompakt hedef kümesi: rastgele bir oynanabilir hücreden başlayıp
     komşulara yayılarak `count` hücre toplar. Jöle/zincir gibi "vurulması
     gereken" hedefler için doğru yerleşim: eşleşmeler kümeye denk geldiğinde
     bir hamlede 3-4 hedef birden temizlenir. Dağınık yerleşimde tek bir
     hücreyi vurabilmek ~14 hamle sürüyordu (ölçüldü: towers tahtasında
     7 jöle 100 hamlede bitti). */
  /* Hedefleri KOMPAKT KÜMELER halinde seç.
     Tek küme sakıncalı: büyük bir kaskad tüm hedefi tek hamlede süpürüyor
     ve bölüm 1-2 dokunuşta bitiyordu (ölçüldü). 2-3 küme hem hâlâ
     ulaşılabilir (her küme açık bölgede, eşleşmeye girebilen hücreler)
     hem de oyuncuya birkaç hamle bırakır.

     Dönen dizi: {r, c} listesi. */
  Board.prototype._blobCells = function (count, accept) {
    var self = this;
    var taken = {};

    var pool = [];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        if (!this.playable(r, c)) continue;
        var cell = this.grid[r][c];
        if (!cell || cell.fixed) continue;
        if (accept && !accept(cell, r, c)) continue;
        pool.push({ r: r, c: c });
      }
    }
    if (!pool.length) return [];

    /* tohum kalitesi: merkeze yakın + etrafı açık (dar boğazda hedef
       koymak bölümü 50+ hamleye çıkarıyordu) */
    var midR = (this.rows - 1) / 2, midC = (this.cols - 1) / 2;
    var freedom = {};
    pool.forEach(function (pt) {
      var h = 1, v = 1, i;
      for (i = pt.c - 1; i >= 0 && self.playable(pt.r, i); i--) h++;
      for (i = pt.c + 1; i < self.cols && self.playable(pt.r, i); i++) h++;
      for (i = pt.r - 1; i >= 0 && self.playable(i, pt.c); i--) v++;
      for (i = pt.r + 1; i < self.rows && self.playable(i, pt.c); i++) v++;
      freedom[pt.r + ',' + pt.c] = Math.min(h, 9) + Math.min(v, 9);
    });
    pool.sort(function (a, b) {
      var fa = freedom[a.r + ',' + a.c] - (Math.abs(a.r - midR) + Math.abs(a.c - midC)) * 0.6;
      var fb = freedom[b.r + ',' + b.c] - (Math.abs(b.r - midR) + Math.abs(b.c - midC)) * 0.6;
      return fb - fa;
    });

    /* kaç küme? 4'e kadar tek küme, sonra 2-3 küme */
    var clusters = count <= 4 ? 1 : (count <= 8 ? 2 : 3);
    var perCluster = Math.ceil(count / clusters);
    var out = [];

    for (var ci = 0; ci < clusters && out.length < count; ci++) {
      /* her küme için havuzun farklı bir bölgesinden tohum seç */
      var candidates = pool.filter(function (pt) {
        return !taken[pt.r + ',' + pt.c];
      });
      if (!candidates.length) break;
      var seedSpan = Math.max(1, Math.round(candidates.length * 0.5));
      var seedIdx = Math.floor(this.rnd() * seedSpan);
      var seed = candidates[seedIdx];

      /* BFS: tohumdan büyüyen kompakt küme */
      var queue = [seed];
      var localSeen = {};
      var want = Math.min(perCluster, count - out.length);
      var added = 0;
      while (queue.length && added < want) {
        var pt2 = queue.shift();
        var key = k(pt2.r, pt2.c);
        if (localSeen[key]) continue;
        localSeen[key] = true;
        if (taken[key]) continue;
        if (!this.playable(pt2.r, pt2.c)) continue;
        var cell2 = this.grid[pt2.r][pt2.c];
        if (!cell2 || cell2.fixed) continue;
        if (accept && !accept(cell2, pt2.r, pt2.c)) continue;

        taken[key] = true;
        out.push(pt2);
        added++;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
          var nr = pt2.r + d[0], nc = pt2.c + d[1];
          if (!self.playable(nr, nc)) return;
          if (!localSeen[k(nr, nc)]) queue.push({ r: nr, c: nc });
        });
      }
    }

    /* eksik kaldıysa havuzdan tamamla (kümeleri bozmadan) */
    for (var i = 0; i < pool.length && out.length < count; i++) {
      var q = pool[i], qk = k(q.r, q.c);
      if (taken[qk]) continue;
      taken[qk] = true;
      out.push(q);
    }
    return out;
  };

  /* Bir konum eşleşmeye girebilir mi? (jöle/zincir için şart)
     İnce koridorlarda 3'lü dizi kuramayan hücreye hedef koymak, bölümü
     pratikte bitirilemez yapıyordu — ölçüldü. */
  Board.prototype.canBeMatched = function (r, c) {
    var i, h = 1, v = 1;
    for (i = c - 1; i >= 0 && this.playable(r, i); i--) h++;
    for (i = c + 1; i < this.cols && this.playable(r, i); i++) h++;
    if (h >= 3) return true;
    for (i = r - 1; i >= 0 && this.playable(i, c); i--) v++;
    for (i = r + 1; i < this.rows && this.playable(i, c); i++) v++;
    return v >= 3;
  };

  /* Hedef hücreleri seç */
  Board.prototype._pickCells = function (mode, count, exclude, requireMatch) {
    var cells = [];
    var self = this;
    var midR = (this.rows - 1) / 2, midC = (this.cols - 1) / 2;

    /* 'all' ve 'random' kipleri: kümelenmiş yerleşim. Dağınık hedeflerin
       temizlik kuyruğu uzun sürer; kümeler eşleşmelerle birlikte kırılır.
       Tohumlar alt sıradan uzak tutulur: yerçekimi yüzünden alt iki sıra
       çok seyrek eşleşiyor (ölçüldü: 40 hamlede üst sıra 78, alt sıra 1
       temizlik). Oraya hedef koymak bölümü kazanılamaz yapıyordu. */
    var seeds = [];
    {
      var seedCount = 1 + Math.floor(this.rnd() * 2);
      var seedMaxR = Math.max(1, this.rows - 3);
      for (var q = 0; q < seedCount; q++) {
        seeds.push({ r: 1 + this.rnd() * seedMaxR, c: 1 + this.rnd() * (this.cols - 2) });
      }
    }
    /* 'half' = rastgele bir yatay kuşak (alt iki sıra hariç). Eskiden hep ALT
       yarıya yerleşiyordu; orada eşleşme neredeyse hiç oluşmuyor. */
    var bandRow = 1 + Math.floor(this.rnd() * Math.max(1, this.rows - 3));

    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        if (!this.playable(r, c)) continue;
        var cell = this.grid[r][c];
        if (!cell || cell.fixed) continue;
        if (exclude && exclude(cell, r, c)) continue;
        if (requireMatch) {
          /* Alt iki sıra: yerçekimi yüzünden neredeyse hiç eşleşmiyor
             (ölçüm: 40 hamlede üst sıra 78 temizlik, alt sıra 1). Oraya
             jöle/zincir koymak bölümü bitirilemez yapıyordu. */
          if (r > this.rows - 3) continue;
          if (!this.canBeMatched(r, c)) continue;
        }
        var score = 0;
        if (mode === 'center') score = -(Math.abs(r - midR) + Math.abs(c - midC));
        else if (mode === 'half') score = -(Math.abs(r - bandRow) * 2.5) + this.rnd() * 5;
        else if (mode === 'all') {
          var best = 1e9;
          for (var w = 0; w < seeds.length; w++) {
            var dd = Math.abs(r - seeds[w].r) + Math.abs(c - seeds[w].c);
            if (dd < best) best = dd;
          }
          score = -best + this.rnd() * 2.5;
        }
        else if (mode === 'edges') score = (r === 0 || c === 0 || r === this.rows - 1 || c === this.cols - 1 ? 20 : 0) + this.rnd();
        else if (mode === 'corners') score = (r < 2 && c < 2) || (r < 2 && c > this.cols - 3) ||
          (r > this.rows - 3 && c < 2) || (r > this.rows - 3 && c > this.cols - 3) ? 20 : this.rnd();
        else if (mode === 'rows') score = (r % 2 === 0 ? 10 : 0) + this.rnd();
        else if (mode === 'cols') score = (c % 2 === 0 ? 10 : 0) + this.rnd();
        else {
          var best2 = 1e9;
          for (var w2 = 0; w2 < seeds.length; w2++) {
            var dd2 = Math.abs(r - seeds[w2].r) + Math.abs(c - seeds[w2].c);
            if (dd2 < best2) best2 = dd2;
          }
          score = -best2 + this.rnd() * 3;
        }
        cells.push({ r: r, c: c, s: score });
      }
    }
    cells.sort(function (a, b) { return b.s - a.s; });
    /* Yerleşimde komşuluk kümeleri olsun: sıralı seçim yeterli */
    return cells.slice(0, Math.min(count, cells.length));
  };

  Board.prototype._createsMatch = function (r, c) {
    var cell = this.grid[r][c];
    if (!cell) return false;
    var t = cell.type;
    if (c >= 2) {
      var a = this.grid[r][c - 1], b = this.grid[r][c - 2];
      if (a && b && a.type === t && b.type === t) return true;
    }
    if (r >= 2) {
      var u = this.grid[r - 1][c], v = this.grid[r - 2][c];
      if (u && v && u.type === t && v.type === t) return true;
    }
    /* 2×2 kare: (r,c)'yi içeren dört pencere */
    for (var rr = r - 1; rr <= r; rr++) {
      for (var cc = c - 1; cc <= c; cc++) {
        if (rr < 0 || cc < 0 || rr + 1 >= this.rows || cc + 1 >= this.cols) continue;
        var q = [this.grid[rr][cc], this.grid[rr][cc + 1], this.grid[rr + 1][cc], this.grid[rr + 1][cc + 1]];
        if (q[0] && q[1] && q[2] && q[3] &&
            this.isCandy(q[0]) && this.isCandy(q[1]) && this.isCandy(q[2]) && this.isCandy(q[3]) &&
            q[0].type === t && q[1].type === t && q[2].type === t && q[3].type === t) return true;
      }
    }
    return false;
  };

  /* Eşleşme var mı? Satır/sütun üçlüleri + 2×2 kareler (tek kaynak) */
  Board.prototype.hasMatch = function () {
    return this.runs().length > 0 || this.squares().length > 0;
  };

  /* ------------------------------------------------------------ eşleşmeler */
  Board.prototype.swap = function (a, b) {
    var t = this.grid[a.r][a.c];
    this.grid[a.r][a.c] = this.grid[b.r][b.c];
    this.grid[b.r][b.c] = t;
  };

  Board.prototype.runs = function () {
    var runs = [], r, c, start;

    for (r = 0; r < this.rows; r++) {
      start = 0;
      for (c = 1; c <= this.cols; c++) {
        var a = this.grid[r][c - 1];
        var b = c < this.cols ? this.grid[r][c] : null;
        var same = a && b && this.isCandy(a) && this.isCandy(b) && a.type === b.type;
        if (!same) {
          if (a && this.isCandy(a) && c - start >= 3) {
            var cells = [];
            for (var i = start; i < c; i++) if (this.isCandy(this.grid[r][i])) cells.push({ r: r, c: i });
            if (cells.length >= 3) runs.push({ dir: 'h', cells: cells });
          }
          start = c;
        }
      }
    }

    for (c = 0; c < this.cols; c++) {
      start = 0;
      for (r = 1; r <= this.rows; r++) {
        var up = this.grid[r - 1][c];
        var dn = r < this.rows ? this.grid[r][c] : null;
        var same2 = up && dn && this.isCandy(up) && this.isCandy(dn) && up.type === dn.type;
        if (!same2) {
          if (up && this.isCandy(up) && r - start >= 3) {
            var vc = [];
            for (var j = start; j < r; j++) if (this.isCandy(this.grid[j][c])) vc.push({ r: j, c: c });
            if (vc.length >= 3) runs.push({ dir: 'v', cells: vc });
          }
          start = r;
        }
      }
    }
    return runs;
  };

  /* Kare dörtlü: 2×2 aynı tatlı bloğu. Satır/sütun dörtlüsünden farklıdır;
     "kare şerbet" doğurur ve 5×5 kare alanı patlatır. Çakışan 2×2'ler
     (ör. 2×3 blok) tek karedir; hücreler bir kez kullanılır. */
  Board.prototype.squares = function () {
    var out = [], used = {}, r, c;
    for (r = 0; r < this.rows - 1; r++) {
      for (c = 0; c < this.cols - 1; c++) {
        var a = this.grid[r][c], b = this.grid[r][c + 1];
        var d = this.grid[r + 1][c], e = this.grid[r + 1][c + 1];
        if (!a || !b || !d || !e) continue;
        if (!this.isCandy(a) || !this.isCandy(b) || !this.isCandy(d) || !this.isCandy(e)) continue;
        if (a.type !== b.type || a.type !== d.type || a.type !== e.type) continue;
        if (used[k(r, c)] || used[k(r, c + 1)] || used[k(r + 1, c)] || used[k(r + 1, c + 1)]) continue;
        used[k(r, c)] = used[k(r, c + 1)] = used[k(r + 1, c)] = used[k(r + 1, c + 1)] = true;
        out.push({
          type: a.type,
          cells: [{ r: r, c: c }, { r: r, c: c + 1 }, { r: r + 1, c: c }, { r: r + 1, c: c + 1 }]
        });
      }
    }
    return out;
  };

  Board.prototype._pickHost = function (run, preferred, taken) {
    var i, j;
    if (preferred) {
      for (i = 0; i < preferred.length; i++) {
        for (j = 0; j < run.cells.length; j++) {
          var p = run.cells[j];
          if (preferred[i].r === p.r && preferred[i].c === p.c && !taken[k(p.r, p.c)]) return p;
        }
      }
    }
    var mid = run.cells[Math.floor(run.cells.length / 2)];
    if (!taken[k(mid.r, mid.c)]) return mid;
    return run.cells[0];
  };

  Board.prototype.effectCells = function (r, c, special) {
    var out = [], i, j;
    if (special === 'row') {
      for (i = 0; i < this.cols; i++) if (this.playable(r, i)) out.push({ r: r, c: i });
    } else if (special === 'col') {
      for (i = 0; i < this.rows; i++) if (this.playable(i, c)) out.push({ r: i, c: c });
    } else if (special === 'burst') {
      for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) {
        if (this.playable(r + i, c + j)) out.push({ r: r + i, c: c + j });
      }
    } else if (special === 'square') {
      /* kare şerbet: 5×5 kare alan (merkez + 2 halka) */
      for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) {
        if (this.playable(r + i, c + j)) out.push({ r: r + i, c: c + j });
      }
    } else if (special === 'color') {
      /* rengi çağıran tarafından belirlenir; burada sadece kendisi */
      out.push({ r: r, c: c });
    }
    return out;
  };

  /* Zincirleme özel tatlı patlamaları */
  Board.prototype.expand = function (clear, seeds) {
    var queue = seeds ? seeds.slice() : Object.keys(clear);
    var seen = {};
    while (queue.length) {
      var key = queue.shift();
      if (seen[key]) continue;
      seen[key] = true;
      var pos = parse(key);
      var cell = this.at(pos.r, pos.c);
      if (!cell || !cell.special) continue;
      var cells = this.effectCells(pos.r, pos.c, cell.special);
      for (var i = 0; i < cells.length; i++) {
        var kk = k(cells[i].r, cells[i].c);
        if (!clear[kk]) { clear[kk] = true; queue.push(kk); }
      }
      /* Bomba: ikinci dalga */
      if (cell.special === 'burst') {
        var second = this.effectCells(pos.r, pos.c, 'burst');
        for (var j = 0; j < second.length; j++) {
          var k2 = k(second[j].r, second[j].c);
          if (!clear[k2]) { clear[k2] = true; queue.push(k2); }
        }
      }
    }
  };

  Board.prototype.resolve = function (preferred) {
    var runs = this.runs();
    var squares = this.squares();
    if (!runs.length && !squares.length) return null;

    var clear = {};
    var dirs = {};
    var self = this;

    runs.forEach(function (run) {
      run.cells.forEach(function (p) {
        var key = k(p.r, p.c);
        clear[key] = true;
        if (!dirs[key]) dirs[key] = {};
        dirs[key][run.dir] = true;
      });
    });

    var specials = {};

    /* L / T kesişimi → bomba */
    Object.keys(dirs).forEach(function (key) {
      if (dirs[key].h && dirs[key].v) {
        var p = parse(key);
        specials[key] = { r: p.r, c: p.c, type: self.grid[p.r][p.c].type, special: 'burst' };
      }
    });

    /* Dörtlü → çizgili, beşli → renk bombası */
    runs.forEach(function (run) {
      var sp = run.cells.length >= 5 ? 'color'
        : (run.cells.length === 4 ? (run.dir === 'h' ? 'row' : 'col') : null);
      if (!sp) return;
      var host = self._pickHost(run, preferred, specials);
      var key = k(host.r, host.c);
      if (!specials[key]) {
        specials[key] = { r: host.r, c: host.c, type: self.grid[host.r][host.c].type, special: sp };
      }
    });

    /* Kare dörtlü (2×2) → kare şerbet. Bir satır/sütun eşleşmesiyle
       kesişen kare yeni özel doğurmaz (çift ödül olmasın), yalnız temizlenir. */
    squares.forEach(function (sq) {
      var overlap = false;
      sq.cells.forEach(function (p) {
        var key = k(p.r, p.c);
        clear[key] = true;
        if (dirs[key] || specials[key]) overlap = true;
      });
      if (overlap) return;
      var host = sq.cells[0];
      if (preferred) {
        var picked = false;
        for (var i = 0; i < preferred.length && !picked; i++) {
          for (var j = 0; j < sq.cells.length; j++) {
            if (preferred[i].r === sq.cells[j].r && preferred[i].c === sq.cells[j].c) {
              host = sq.cells[j];
              picked = true;
              break;
            }
          }
        }
      }
      specials[k(host.r, host.c)] = { r: host.r, c: host.c, type: sq.type, special: 'square' };
    });

    this.expand(clear);
    Object.keys(specials).forEach(function (key) { delete clear[key]; });

    return {
      clear: clear,
      specials: Object.keys(specials).map(function (key) { return specials[key]; }),
      runs: runs,
      squares: squares
    };
  };

  /* Renk bombası: bir tatlıyla değiştirildiğinde o türün tamamını siler */
  Board.prototype.colorBomb = function (pos, targetType) {
    var clear = {};
    var cell = this.at(pos.r, pos.c);
    if (cell) clear[k(pos.r, pos.c)] = true;
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var o = this.grid[r][c];
        if (o && this.isCandy(o) && o.type === targetType) clear[k(r, c)] = true;
      }
    }
    this.expand(clear);
    return { clear: clear, specials: [], runs: [] };
  };

  /* İki özel tatlı yan yana: ikisinin de etkisi.
     ÖZEL DURUM (gerçek hata): renk bombası + başka özel tatlı buraya
     düşüyordu ve `effectCells('color')` yalnızca kendini döndürdüğü için
     oyuncunun en güçlü hamlesi neredeyse hiçbir şey yapmıyordu.
     Artık gerçek davranış:
       • renk + renk   → tüm tahta
       • renk + çizgili→ o rengin tamamı + her biri şerit etkisi
       • renk + bomba  → o rengin tamamı + her biri 3×3 patlama
       • diğer çiftler → ikisinin kendi etkisi (cross / iki satır) */
  Board.prototype.activate = function (keys) {
    var a = parse(keys[0]), b = parse(keys[1]);
    var ca = this.at(a.r, a.c), cb = this.at(b.r, b.c);
    var clear = {};

    var colorA = ca && ca.special === 'color';
    var colorB = cb && cb.special === 'color';

    if (colorA && colorB) {
      /* tüm tahta */
      for (var r = 0; r < this.rows; r++) {
        for (var c = 0; c < this.cols; c++) {
          if (this.playable(r, c) && this.grid[r][c]) clear[k(r, c)] = true;
        }
      }
      this.expand(clear);
      return { clear: clear, specials: [], runs: [], mega: 'board' };
    }

    if (colorA || colorB) {
      var colorPos = colorA ? a : b;
      var otherPos = colorA ? b : a;
      var other = colorA ? cb : ca;
      var otherSpecial = other ? other.special : null;
      /* hedef renk: öteki özel tatlı da bir renge sahiptir (çizgili/bomba) */
      var targetType = other && other.type >= 0 ? other.type : -1;

      clear[k(colorPos.r, colorPos.c)] = true;
      clear[k(otherPos.r, otherPos.c)] = true;

      /* aynı renkteki tüm tatlılar */
      if (targetType >= 0) {
        for (var rr = 0; rr < this.rows; rr++) {
          for (var cc = 0; cc < this.cols; cc++) {
            var o = this.grid[rr][cc];
            if (o && this.isCandy(o) && o.type === targetType) clear[k(rr, cc)] = true;
          }
        }
      }

      /* renk bombası + özel: eşleşen her tatlı o etkiyi de tetikler */
      if (otherSpecial === 'row' || otherSpecial === 'col' || otherSpecial === 'burst' || otherSpecial === 'square') {
        var seeds = Object.keys(clear);
        seeds.forEach(function (key) {
          var p = parse(key);
          var cell = this.at(p.r, p.c);
          if (!cell || cell.special) return;      /* zaten tetiklenmiş */
          cell.special = otherSpecial;             /* etkiyi kopyala */
        }, this);
      }

      this.expand(clear);
      return {
        clear: clear, specials: [], runs: [],
        mega: otherSpecial === 'burst' ? 'bomb'
          : (otherSpecial === 'square' ? 'square' : (otherSpecial ? 'striped' : 'color'))
      };
    }

    /* ---- İki özel tatlı (renk bombası hariç): TATLI KOMBOLARI ----
       Her eşleşmenin kendi "tarifi" ve adı var (arayüz aynı adı gösterir):
         şerbet + şerbet (satır/sütun)  → Şerbet Kavşağı: satır + sütun
         şerbet + şerbet (aynı yön)     → Çifte Şerbet: iki komşu satır/sütun
         künefe + künefe                → Közde Şölen: 5×5 alan
         kare + kare                    → Baklava Sofrası: 7×7 alan
         şerbet + künefe                → Şerbet Fışkırması: 3 şeritli hat
         şerbet + kare                  → Baklava Fıskiyesi: 3 şeritli hat + 5×5
         künefe + kare                  → Saray Ziyafeti: iki 5×5 alan
       Kombine giren iki taş tüketilir; zincirleme patlamalar (expand) yine
       çalışır, böylece alana düşen diğer özel tatlılar da tetiklenir. */
    var sa = ca ? ca.special : null;
    var sb = cb ? cb.special : null;
    var self = this;
    var mega = null;

    function addSquare(cr, cc, rad) {
      for (var i = -rad; i <= rad; i++) {
        for (var j = -rad; j <= rad; j++) {
          if (self.playable(cr + i, cc + j)) clear[k(cr + i, cc + j)] = true;
        }
      }
    }
    function addRow(rr) {
      if (rr < 0 || rr >= self.rows) return;
      for (var c = 0; c < self.cols; c++) if (self.playable(rr, c)) clear[k(rr, c)] = true;
    }
    function addCol(cc) {
      if (cc < 0 || cc >= self.cols) return;
      for (var r = 0; r < self.rows; r++) if (self.playable(r, cc)) clear[k(r, cc)] = true;
    }
    function band(dir, rr, cc) {
      /* dir: 'row' → 3 satırlık kuşak, 'col' → 3 sütunluk kuşak */
      for (var d = -1; d <= 1; d++) {
        if (dir === 'row') addRow(rr + d); else addCol(cc + d);
      }
    }

    if (sa && sb) {
      var isStripeA = sa === 'row' || sa === 'col';
      var isStripeB = sb === 'row' || sb === 'col';

      if (isStripeA && isStripeB) {
        if (sa !== sb) {
          /* kavşak: satır + sütun (hangi taş hangi yöndeyse) */
          addRow(sa === 'row' ? a.r : b.r);
          addCol(sa === 'col' ? a.c : b.c);
          /* iki taşın bulunduğu satır/sütun da kapsanır */
          addRow(a.r); addRow(b.r); addCol(a.c); addCol(b.c);
          mega = 'cross';
        } else {
          /* çifte şerbet: aynı yönde iki komşu hat */
          if (sa === 'row') {
            var r0 = Math.min(a.r, b.r);
            addRow(r0); addRow(r0 + 1 >= this.rows ? r0 - 1 : r0 + 1);
          } else {
            var c0 = Math.min(a.c, b.c);
            addCol(c0); addCol(c0 + 1 >= this.cols ? c0 - 1 : c0 + 1);
          }
          mega = 'double';
        }
      } else if (sa === 'burst' && sb === 'burst') {
        addSquare(a.r, a.c, 2);
        mega = 'grand';
      } else if (sa === 'square' && sb === 'square') {
        addSquare(a.r, a.c, 3);
        mega = 'feast';
      } else if ((isStripeA && sb === 'burst') || (isStripeB && sa === 'burst')) {
        var st = isStripeA ? sa : sb;
        band(st, a.r, a.c);
        mega = 'flood';
      } else if ((isStripeA && sb === 'square') || (isStripeB && sa === 'square')) {
        var st2 = isStripeA ? sa : sb;
        var sqp = isStripeA ? b : a;
        band(st2, a.r, a.c);
        addSquare(sqp.r, sqp.c, 2);
        mega = 'baklava';
      } else if ((sa === 'burst' && sb === 'square') || (sa === 'square' && sb === 'burst')) {
        addSquare(a.r, a.c, 2);
        addSquare(b.r, b.c, 2);
        mega = 'royal';
      }

      if (mega) {
        keys.forEach(function (key) {
          var p = parse(key);
          var cell = self.at(p.r, p.c);
          if (cell) cell.special = null;      /* tüketildi: expand yeniden tetiklemesin */
        });
        this.expand(clear);
        return { clear: clear, specials: [], runs: [], mega: mega };
      }
    }

    keys.forEach(function (key) { clear[key] = true; });
    this.expand(clear);
    return { clear: clear, specials: [], runs: [] };
  };

  /* ------------------------------------------------------- temizlik & düşme */
  /* Temizlenen hücrelerde jöle/zincir/kaya/karamel etkilerini uygular. */
  Board.prototype.applyClear = function (clear) {
    var res = { jelly: 0, chain: 0, caramel: 0, rock: 0, sugar: 0, _hit: {} };
    var self = this;

    Object.keys(clear).forEach(function (key) {
      var p = parse(key);
      /* komşu kaya/karamel varsa hasar alır */
      self._damageNeighbours(p.r, p.c, res);

      var cell = self.grid[p.r][p.c];
      if (!cell) return;

      if (cell.caramel) {
        res.caramel++;
        self.caramelLeft = Math.max(0, (self.caramelLeft || 0) - 1);
        self.grid[p.r][p.c] = null;
        return;
      }
      if (cell.rock) {
        cell.rock--;
        if (cell.rock <= 0) { res.rock++; self.grid[p.r][p.c] = null; }
        return;
      }
      if (cell.ingredient) return;

      /* Jöle konumda durur: her vuruş bir katman indirir. */
      var left = self.jellyMap ? self.jellyMap[key] : 0;
      if (left > 0) {
        if (left > 1) self.jellyMap[key] = left - 1;
        else { delete self.jellyMap[key]; res.jelly++; }
      }
      cell.jelly = 0;
      if (cell.chain) { cell.chain = 0; res.chain++; }
      if (cell.special === 'color') res.sugar++;
      self.grid[p.r][p.c] = null;
    });

    /* şerbet momentumu: malzemenin hemen altı bu turda temizlendiyse
       işaretle — collapse'ta bir kademe ekstra kayar */
    for (var mr = 0; mr < this.rows; mr++) {
      for (var mc = 0; mc < this.cols; mc++) {
        var mcell = this.grid[mr][mc];
        if (mcell && mcell.ingredient && this.playable(mr + 1, mc) && this.grid[mr + 1][mc] === null) {
          mcell.momentum = true;
        }
      }
    }

    this.recount();
    return res;
  };

  Board.prototype._damageNeighbours = function (r, c, res) {
    var self = this;
    if (!res._hit) res._hit = {};
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
      var nr = r + d[0], nc = c + d[1];
      var cell = self.at(nr, nc);
      if (!cell || !cell.fixed) return;
      /* Aynı engel bir temizlik turunda yalnızca bir kez hasar alır.
         Eskiden iki komşusu birlikte temizlenince çift hasar yiyordu. */
      var hk = nr + ',' + nc;
      if (res._hit[hk]) return;
      res._hit[hk] = true;
      if (cell.caramel) {
        res.caramel++;
        self.caramelLeft = Math.max(0, (self.caramelLeft || 0) - 1);
        self.grid[nr][nc] = null;
      } else if (cell.rock) {
        cell.rock--;
        if (cell.rock <= 0) { res.rock++; self.grid[nr][nc] = null; }
      }
    });
  };

  /* Yerçekimi: sabit engeller yerinde kalır, tatlılar ve malzemeler düşer.
     Sabit engeller ve tahta boşlukları sütunu bölmelere ayırır. */
  /* Jöleyi konumlardan karolara yansıt. Yerçekimi/karıştırma sonrası
     çağrılır; böylece jöle tahtada sabit kalır, tatlıyla gezmez. */
  Board.prototype.syncJelly = function () {
    if (!this.jellyMap) this.jellyMap = {};
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        if (!cell) continue;
        var tier = this.jellyMap[k(r, c)] || 0;
        if (cell.fixed || cell.ingredient) {
          /* engel/malzeme hücresinde jöle olamaz: konumdan düşür */
          if (tier) delete this.jellyMap[k(r, c)];
        } else {
          cell.jelly = tier;
        }
      }
    }
  };

  Board.prototype.collapse = function () {
    for (var c = 0; c < this.cols; c++) {
      var segment = [];

      var flush = function () {
        if (!segment.length) return;
        /* segment: yukarıdan aşağıya sıralı oynanabilir satırlar */
        var stack = [];
        for (var i = 0; i < segment.length; i++) {
          var rr = segment[i];
          var cell = this.grid[rr][c];
          if (cell) stack.push(cell);
          this.grid[rr][c] = null;
        }
        /* en alttan başlayarak yerleştir */
        var w = segment.length - 1;
        for (var s = stack.length - 1; s >= 0; s--) {
          this.grid[segment[w]][c] = stack[s];
          w--;
        }
        /* kalan üst boşluklara yeni tatlı */
        while (w >= 0) {
          this.grid[segment[w]][c] = this.newCandy();
          w--;
        }

        /* momentum: altı yeni temizlenmiş malzeme bir kademe daha kayar
           (şerbet yolu) — sadece altındaki normal tatlıysa */
        for (var mi = segment.length - 2; mi >= 0; mi--) {
          var cellI = this.grid[segment[mi]][c];
          var cellB = this.grid[segment[mi + 1]][c];
          if (cellI && cellI.ingredient && cellI.momentum &&
              cellB && !cellB.fixed && !cellB.ingredient) {
            this.grid[segment[mi]][c] = cellB;
            this.grid[segment[mi + 1]][c] = cellI;
          }
          if (cellI) cellI.momentum = false;
        }
        segment = [];
      }.bind(this);

      for (var r = this.rows - 1; r >= -1; r--) {
        if (r < 0) { flush(); break; }
        if (!this.playable(r, c)) { flush(); continue; }
        var cell = this.grid[r][c];
        if (cell && cell.fixed) { flush(); continue; }
        segment.unshift(r);
      }
    }
    /* jöle konumda kalır: yeni dizilime göre karolara yansıt */
    this.syncJelly();
  };

  /* Malzemeleri alt sıraya indiğinde topla. */
  Board.prototype.collectIngredients = function () {
    var collected = 0;
    for (var c = 0; c < this.cols; c++) {
      /* sütunun en alt oynanabilir satırı */
      var br = -1;
      for (var r = this.rows - 1; r >= 0; r--) {
        if (this.playable(r, c)) { br = r; break; }
      }
      if (br < 0) continue;
      var cell = this.grid[br][c];
      if (cell && cell.ingredient) {
        this.grid[br][c] = null;
        collected++;
      }
    }
    if (collected) this.recount();
    return collected;
  };

  /* Karamel yayılması — tahtadaki blok sayısı başlangıç hedefini aşmaz.
     (Hedef artık "kırılan blok" sayısıdır; yayılma hedefi kilitlemez.) */
  Board.prototype.spreadCaramel = function (limit) {
    if (!this.caramelMax) return 0;
    var onBoard = 0;
    for (var br = 0; br < this.rows; br++) {
      for (var bc = 0; bc < this.cols; bc++) {
        var cb = this.grid[br][bc];
        if (cb && cb.caramel) onBoard++;
      }
    }
    if (onBoard >= this.caramelMax) return 0;
    var targets = [];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        if (!cell || !cell.caramel) continue;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
          var nr = r + d[0], nc = c + d[1];
          var t = this.at(nr, nc);
          /* jöleli konuma karamel yayılmaz: jöle hedefi sessizce kaybolmasın */
          if (this.jellyMap && this.jellyMap[k(nr, nc)]) return;
          if (t && !t.fixed && !t.ingredient) targets.push({ r: nr, c: nc });
        }, this);
      }
    }
    if (!targets.length) return 0;
    var n = Math.min(limit || 2, targets.length);
    for (var i = 0; i < n; i++) {
      var pickIdx = Math.floor(this.rnd() * targets.length);
      var p = targets.splice(pickIdx, 1)[0];
      this.grid[p.r][p.c] = {
        id: 'm' + (++this.counter), type: -1, special: null,
        jelly: 0, chain: 0, rock: 0, ingredient: false, fixed: true, caramel: 1
      };
    }
    this.syncJelly();
    this.recount();
    return n;
  };

  /* Geçerli hamle SAYISI. Tek bir hamle yetmiyor: tahta "düz" doğduğunda
     oyuncu sürekli aynı 3-4 hamleye sıkışıyor ve toplama hedefleri
     bitmiyordu (ölçüldü: 52 hücreli tahtada 9 hamle). */
  Board.prototype.moveCount = function (limit) {
    var n = 0;
    var dirs = [[0, 1], [1, 0]];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        for (var d = 0; d < 2; d++) {
          var nr = r + dirs[d][0], nc = c + dirs[d][1];
          if (!this.playable(nr, nc)) continue;
          if (this.canSwap({ r: r, c: c }, { r: nr, c: nc })) {
            n++;
            if (limit && n >= limit) return n;
          }
        }
      }
    }
    return n;
  };

  /* İstenen hamle zenginliği: tahta büyüdükçe artar */
  Board.prototype.minMoves = function () {
    var cells = 0;
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) if (this.playable(r, c)) cells++;
    }
    if (cells < 30) return 6;
    if (cells < 45) return 9;
    return 12;
  };

  /* -------------------------------------------------------------- hamleler */
  /* Geçerli bir hamle var mı? Kurallar artık canSwap'ta tek yerde:
     malzeme yatay kaydırma ve özel tatlı eşleştirmeleri de hamledir.
     (Eskiden "hücrede özel tatlı varsa hamle var" deniyordu; hiçbir işe
     yaramayan renk bombası tahtayı kilitli bırakabiliyordu.) */
  Board.prototype.hasMoves = function () {
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        if (c + 1 < this.cols && this.canSwap({ r: r, c: c }, { r: r, c: c + 1 })) return true;
        if (r + 1 < this.rows && this.canSwap({ r: r, c: c }, { r: r + 1, c: c })) return true;
      }
    }
    return false;
  };

  Board.prototype._swappable = function (r, c) {
    var cell = this.grid[r][c];
    return !!cell && !cell.fixed && !cell.ingredient && !cell.chain;
  };

  /* Kuralların TEK kaynağı. attemptSwap (game.js) ile birebir aynı olmalı:
       • malzeme yatay kaydırılabilir (eşleşme gerekmez)
       • renk bombası herhangi bir tatlıyla değişir
       • iki özel tatlı yan yana değişir
       • tek özel tatlı ancak eşleşme oluşturuyorsa geçerlidir
     Eskiden "tek özel tatlı" koşulsuz geçerli sayılıyordu; oysa oyun
     eşleşme olmayınca değişimi geri alıyordu. İpucu ve ölü kilit denetimi
     bu yüzden yanlış sonuç veriyordu. */
  Board.prototype.canSwap = function (a, b) {
    var ca = this.at(a.r, a.c), cb = this.at(b.r, b.c);
    if (!ca || !cb) return false;

    if (a.r === b.r && Math.abs(a.c - b.c) === 1) {
      if (!ca.fixed && !cb.fixed && !ca.chain && !cb.chain &&
          (ca.ingredient || cb.ingredient)) return true;
    }
    if (!this._swappable(a.r, a.c) || !this._swappable(b.r, b.c)) return false;
    if (ca.special === 'color' || cb.special === 'color') return true;
    if (ca.special && cb.special) return true;

    this.swap(a, b);
    var ok = this.hasMatch();
    this.swap(a, b);
    return ok;
  };

  Board.prototype.findHint = function () {
    var dirs = [[0, 1], [1, 0]], r, c, d, nr, nc, ok;
    /* 1) Eşleşme doğuran hamle — oyuncu için en anlamlı ipucu */
    for (r = 0; r < this.rows; r++) {
      for (c = 0; c < this.cols; c++) {
        if (!this._swappable(r, c)) continue;
        for (d = 0; d < 2; d++) {
          nr = r + dirs[d][0]; nc = c + dirs[d][1];
          if (!this.playable(nr, nc) || !this._swappable(nr, nc)) continue;
          this.swap({ r: r, c: c }, { r: nr, c: nc });
          ok = this.hasMatch();
          this.swap({ r: r, c: c }, { r: nr, c: nc });
          if (ok) return [{ r: r, c: c }, { r: nr, c: nc }];
        }
      }
    }
    /* 2) Eşleşme yoksa geçerli başka bir hamle (özel çift / malzeme kaydırma).
       Böylece ipucu "hiç hamle yok" derken oyuncuyu boş bırakmaz. */
    for (r = 0; r < this.rows; r++) {
      for (c = 0; c < this.cols; c++) {
        for (d = 0; d < 2; d++) {
          nr = r + dirs[d][0]; nc = c + dirs[d][1];
          if (this.canSwap({ r: r, c: c }, { r: nr, c: nc })) {
            return [{ r: r, c: c }, { r: nr, c: nc }];
          }
        }
      }
    }
    return null;
  };

  /* Karıştırma: rastgele permütasyonlarla hem eşleşmesiz hem HAMLE ZENGİNİ
     tahta arar. Eskiden tek ölçüt "en az bir hamle"ydi; düz tahtada oyuncu
     sıkışıyordu. Hiçbiri tutmazsa desen + garantili hamle (son çare). */
  Board.prototype.shuffle = function () {
    var i, need = this.minMoves();
    var best = null, bestMoves = -1;
    for (i = 0; i < 200; i++) {
      this._permuteTypes();
      if (this.hasMatch()) continue;
      var m = this.moveCount(need);
      if (m >= need) return true;
      if (m > bestMoves) { bestMoves = m; best = this._typeSnapshot(); }
    }
    if (best) this._applyTypes(best);

    /* Son çare: desen + garantili hamle (dar tahta, çok az renk) */
    this._fillPattern();
    if (!this.hasMatch() && this._plantMove()) return true;
    this._fillPattern();
    return !this.hasMatch() && this.hasMoves();
  };

  /* Tüm tatlı tiplerinin anlık görüntüsü (karıştırma için) */
  Board.prototype._typeSnapshot = function () {
    var out = [];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        out.push(cell ? cell.type : null);
      }
    }
    return out;
  };
  Board.prototype._applyTypes = function (snap) {
    var i = 0;
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        if (cell && snap[i] !== null) cell.type = snap[i];
        i++;
      }
    }
  };

  /* (r*2 + c) mod n deseni: yatayda adım 1, dikeyde adım 2 olduğu için
     üç aynı renk yan yana/dikey gelmez (n >= 3). */
  Board.prototype._fillPattern = function () {
    var n = this.types.length || 3;
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        if (cell && this.isCandy(cell) && !cell.special) cell.type = (r * 2 + c) % n;
      }
    }
  };

  /* Tatlı türlerini rastgele karıştır (özel tatlılar yerinde kalır). */
  Board.prototype._permuteTypes = function () {
    var candies = [], r, c, cell;
    for (r = 0; r < this.rows; r++) {
      for (c = 0; c < this.cols; c++) {
        cell = this.grid[r][c];
        if (cell && this.isCandy(cell) && !cell.special) candies.push(cell);
      }
    }
    if (candies.length < 2) return;
    for (r = 0; r < this.rows; r++) {
      for (c = 0; c < this.cols; c++) {
        cell = this.grid[r][c];
        if (!cell || !this.isCandy(cell) || cell.special) continue;
        var other = candies[Math.floor(this.rnd() * candies.length)];
        var tmp = cell.type;
        cell.type = other.type;
        other.type = tmp;
      }
    }
  };

  /* [t][t][u][t] kalıbı: u ile t yer değiştirince [t][t][t] doğar.
     Yani tahtada her zaman en az bir geçerli hamle bulunur. */
  Board.prototype._plantMove = function () {
    var self = this;
    var dirs = [[0, 1], [1, 0]];
    for (var d = 0; d < 2; d++) {
      var dr = dirs[d][0], dc = dirs[d][1];
      for (var r = 0; r < this.rows; r++) {
        for (var c = 0; c < this.cols; c++) {
          var pts = [];
          for (var i = 0; i < 4; i++) {
            var nr = r + dr * i, nc = c + dc * i;
            if (!this.playable(nr, nc)) { pts = null; break; }
            var cell = this.grid[nr][nc];
            if (!cell || !this.isCandy(cell) || cell.special) { pts = null; break; }
            pts.push(cell);
          }
          if (!pts) continue;

          var backup = pts.map(function (p) { return p.type; });
          var t = pts[0].type;
          var u = -1;
          for (var k = 0; k < this.types.length; k++) {
            if (this.types[k] !== t) { u = this.types[k]; break; }
          }
          if (u < 0) continue;

          pts[0].type = t; pts[1].type = t; pts[2].type = u; pts[3].type = t;
          var clean = !this.hasMatch();
          var playable = clean && this.canSwap(
            { r: (d === 0 ? r : r + 2), c: (d === 0 ? c + 2 : c) },
            { r: (d === 0 ? r : r + 3), c: (d === 0 ? c + 3 : c) }
          );
          if (clean && playable) return true;

          for (var b = 0; b < 4; b++) pts[b].type = backup[b];
        }
      }
    }
    return false;
  };

  Board.prototype.countGoal = function (type) {
    return this.goals[type] || 0;
  };

  global.BaklavaBoard = Board;
})(window);
