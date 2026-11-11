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
        }      }
    }

    /* Jöle */
    if (cfg.goals.jelly) {
      var tier = obs.jellyTier || 1;
      var cells = this._pickCells(obs.jelly || 'all', cfg.goals.jelly);
      cells.forEach(function (p) {
        var cell = self.grid[p.r][p.c];
        if (cell) cell.jelly = tier;
      });
    }

    /* Zincir */
    if (cfg.goals.chain) {
      var chained = this._pickCells(obs.chain || 'random', cfg.goals.chain);
      chained.forEach(function (p) {
        var cell = self.grid[p.r][p.c];
        if (cell && !cell.fixed) cell.chain = 1;
      });
    }

    /* Kaya şekeri: taşınmaz, 2 vuruş */
    if (cfg.goals.rock) {
      var rocks = this._pickCells(obs.rock || 'random', cfg.goals.rock);
      rocks.forEach(function (p) {
        self.grid[p.r][p.c] = {
          id: 'r' + (++self.counter), type: -1, special: null,
          jelly: 0, chain: 0, rock: 2, ingredient: false, fixed: true, caramel: 0
        };
      });
    }

    /* Karamel barikat */
    if (cfg.goals.caramel) {
      var car = this._pickCells('patches', cfg.goals.caramel);
      car.forEach(function (p) {
        self.grid[p.r][p.c] = {
          id: 'm' + (++self.counter), type: -1, special: null,
          jelly: 0, chain: 0, rock: 0, ingredient: false, fixed: true, caramel: 1
        };
      });
    }

    /* Malzeme: tahtanın orta sıralarına, dağınık sütunlara yerleştir.
       En üstten doğarsa yol çok uzundur; orta sıralar + yatay kaydırma
       ile oyuncu uygun sütunu seçebilir. */
    if (cfg.goals.ingredient) {
      var placed = 0;
      var spots = [];
      /* orta sütunlar: kenar sütunlarda yatay eşleşme seçeneği azdır,
         malzeme orada sıkışır */
      for (r = 2; r <= 4; r++) {
        for (c = 2; c <= this.cols - 3; c++) {
          if (this.playable(r, c) && this.grid[r][c] && !this.grid[r][c].fixed) spots.push({ r: r, c: c });
        }
      }
      /* dar tahtalarda orta sütunlar yetersizse tüm sütunlara aç */
      if (spots.length < cfg.goals.ingredient * 3) {
        spots.length = 0;
        for (r = 2; r <= 4; r++) {
          for (c = 0; c < this.cols; c++) {
            if (this.playable(r, c) && this.grid[r][c] && !this.grid[r][c].fixed) spots.push({ r: r, c: c });
          }
        }
      }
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
      /* yetersizse üst sıraları tara */
      var topRow = 0;
      while (placed < cfg.goals.ingredient && topRow < 2) {
        for (c = 0; c < this.cols && placed < cfg.goals.ingredient; c++) {
          if (!this.playable(topRow, c)) continue;
          if (this.grid[topRow][c] && !this.grid[topRow][c].fixed) {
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

    /* Hedef sayaçlarını başlat ve bölüm tanımıyla eşitle */
    this.caramelMax = cfg.goals.caramel || 0;
    this.recount();
    this.syncCfgGoals();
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
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        if (!cell) continue;
        if (cell.jelly > 0) g.jelly++;
        if (cell.chain) g.chain++;
        if (cell.caramel) g.caramel++;
        if (cell.rock) g.rock++;
      }
    }
    g.ingredient = this.cfg.goals.ingredient || 0;
    this.goals = g;
    return g;
  };

  /* Hedef hücreleri seç */
  Board.prototype._pickCells = function (mode, count) {
    var cells = [];
    var self = this;
    var midR = (this.rows - 1) / 2, midC = (this.cols - 1) / 2;

    /* 'all' ve 'random' kipleri: kümelenmiş yerleşim. Dağınık hedeflerin
       temizlik kuyruğu uzun sürer; kümeler eşleşmelerle birlikte kırılır. */
    var seeds = [];
    {
      var seedCount = 1 + Math.floor(this.rnd() * 2);
      for (var q = 0; q < seedCount; q++) {
        seeds.push({ r: 1 + this.rnd() * (this.rows - 2), c: 1 + this.rnd() * (this.cols - 2) });
      }
    }

    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        if (!this.playable(r, c)) continue;
        var cell = this.grid[r][c];
        if (!cell || cell.fixed) continue;
        var score = 0;
        if (mode === 'center') score = -(Math.abs(r - midR) + Math.abs(c - midC));
        else if (mode === 'half') score = r * 2 + this.rnd() * 5;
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
    return false;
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
    if (!runs.length) return null;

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

    this.expand(clear);
    Object.keys(specials).forEach(function (key) { delete clear[key]; });

    return {
      clear: clear,
      specials: Object.keys(specials).map(function (key) { return specials[key]; }),
      runs: runs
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

  /* İki özel tatlı yan yana: ikisinin de etkisi */
  Board.prototype.activate = function (keys) {
    var clear = {};
    keys.forEach(function (key) { clear[key] = true; });
    this.expand(clear);
    return { clear: clear, specials: [], runs: [] };
  };

  /* ------------------------------------------------------- temizlik & düşme */
  /* Temizlenen hücrelerde jöle/zincir/kaya/karamel etkilerini uygular. */
  Board.prototype.applyClear = function (clear) {
    var res = { jelly: 0, chain: 0, caramel: 0, rock: 0, sugar: 0 };
    var self = this;

    Object.keys(clear).forEach(function (key) {
      var p = parse(key);
      /* komşu kaya/karamel varsa hasar alır */
      self._damageNeighbours(p.r, p.c, res);

      var cell = self.grid[p.r][p.c];
      if (!cell) return;

      if (cell.caramel) { res.caramel++; self.grid[p.r][p.c] = null; return; }
      if (cell.rock) {
        cell.rock--;
        if (cell.rock <= 0) { res.rock++; self.grid[p.r][p.c] = null; }
        return;
      }
      if (cell.ingredient) return;

      if (cell.jelly > 0) {
        cell.jelly--;
        if (cell.jelly === 0) res.jelly++;
      }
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
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
      var nr = r + d[0], nc = c + d[1];
      var cell = self.at(nr, nc);
      if (!cell || !cell.fixed) return;
      if (cell.caramel) { res.caramel++; self.grid[nr][nc] = null; }
      else if (cell.rock) {
        cell.rock--;
        if (cell.rock <= 0) { res.rock++; self.grid[nr][nc] = null; }
      }
    });
  };

  /* Yerçekimi: sabit engeller yerinde kalır, tatlılar ve malzemeler düşer.
     Sabit engeller ve tahta boşlukları sütunu bölmelere ayırır. */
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
    return collected;
  };

  /* Karamel yayılması — kökler sınırlıdır: karamel sayısı başlangıçtaki
     hedefin üzerine çıkmaz. Temizlenen geri büyür ama tahtı boğamaz. */
  Board.prototype.spreadCaramel = function (limit) {
    if (this.caramelMax && this.goals.caramel >= this.caramelMax) return 0;
    var targets = [];
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        if (!cell || !cell.caramel) continue;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
          var nr = r + d[0], nc = c + d[1];
          var t = this.at(nr, nc);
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
    this.recount();
    return n;
  };

  /* -------------------------------------------------------------- hamleler */
  Board.prototype.hasMoves = function () {
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        var cell = this.grid[r][c];
        if (cell && cell.special) return true;
        if (c + 1 < this.cols) {
          if (!this.playable(r, c + 1)) continue;
          if (!this._swappable(r, c) || !this._swappable(r, c + 1)) continue;
          this.swap({ r: r, c: c }, { r: r, c: c + 1 });
          var ok = this.runs().length > 0;
          this.swap({ r: r, c: c }, { r: r, c: c + 1 });
          if (ok) return true;
        }
        if (r + 1 < this.rows) {
          if (!this.playable(r + 1, c)) continue;
          if (!this._swappable(r, c) || !this._swappable(r + 1, c)) continue;
          this.swap({ r: r, c: c }, { r: r + 1, c: c });
          var ok2 = this.runs().length > 0;
          this.swap({ r: r, c: c }, { r: r + 1, c: c });
          if (ok2) return true;
        }
      }
    }
    return false;
  };

  Board.prototype._swappable = function (r, c) {
    var cell = this.grid[r][c];
    return !!cell && !cell.fixed && !cell.ingredient && !cell.chain;
  };

  Board.prototype.canSwap = function (a, b) {
    /* Malzeme yatay kaydırılabilir (dikey değil) — eşleşme gerekmez. */
    if (a.r === b.r && Math.abs(a.c - b.c) === 1) {
      var ia = this.grid[a.r] && this.grid[a.r][a.c];
      var ib = this.grid[b.r] && this.grid[b.r][b.c];
      if (ia && ib && !ia.fixed && !ib.fixed && !ia.chain && !ib.chain &&
          (ia.ingredient || ib.ingredient)) return true;
    }
    if (!this._swappable(a.r, a.c) || !this._swappable(b.r, b.c)) return false;
    var ca = this.grid[a.r][a.c], cb = this.grid[b.r][b.c];
    if (!ca || !cb) return false;
    if (ca.special === 'color' || cb.special === 'color') return true;
    if (ca.special || cb.special) return true;
    this.swap(a, b);
    var ok = this.runs().length > 0;
    this.swap(a, b);
    return ok;
  };

  Board.prototype.findHint = function () {
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        if (!this._swappable(r, c)) continue;
        var dirs = [[0, 1], [1, 0]];
        for (var d = 0; d < dirs.length; d++) {
          var nr = r + dirs[d][0], nc = c + dirs[d][1];
          if (!this.playable(nr, nc) || !this._swappable(nr, nc)) continue;
          this.swap({ r: r, c: c }, { r: nr, c: nc });
          var ok = this.runs().length > 0;
          this.swap({ r: r, c: c }, { r: nr, c: nc });
          if (ok) return [{ r: r, c: c }, { r: nr, c: nc }];
        }
      }
    }
    return null;
  };

  Board.prototype.shuffle = function () {
    var guard = 0;
    do {
      var candies = [];
      for (var r = 0; r < this.rows; r++) {
        for (var c = 0; c < this.cols; c++) {
          var cell = this.grid[r][c];
          if (cell && this.isCandy(cell) && !cell.special) candies.push(cell);
        }
      }
      var idx = 0;
      for (var r2 = 0; r2 < this.rows; r2++) {
        for (var c2 = 0; c2 < this.cols; c2++) {
          var cell2 = this.grid[r2][c2];
          if (!cell2 || !this.isCandy(cell2) || cell2.special) continue;
          var other = candies[Math.floor(this.rnd() * candies.length)];
          var tmp = cell2.type;
          cell2.type = other.type;
          other.type = tmp;
        }
      }
      guard++;
    } while ((this.runs().length > 0 || !this.hasMoves()) && guard < 60);
    return this.runs().length === 0;
  };

  Board.prototype.countGoal = function (type) {
    return this.goals[type] || 0;
  };

  global.BaklavaBoard = Board;
})(window);
