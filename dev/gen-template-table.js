/* DESIGN.md için ilk 50 bölümün şablon tablosunu üretir */
'use strict';
const fs = require('fs');
const path = require('path');
global.window = global;
eval(fs.readFileSync(path.join(__dirname, '..', 'js', 'data.js'), 'utf8'));
const D = global.BaklavaData;

const GOAL_NAMES = { jelly: 'jöle', chain: 'zincir', caramel: 'karamel', rock: 'kaya', ingredient: 'malzeme' };
const SHAPE_NAMES = { full: 'tam', cross: 'çapraz', diamond: 'elmas', donut: 'halka', towers: 'kule', hourglass: 'kumsaati', gates: 'kapı', ring: 'yüzük' };

const rows = [];
D.templates.forEach((t, i) => {
  const goals = Object.entries(t.goals || {}).map(([k, v]) => (GOAL_NAMES[k] || k) + ' ' + v).join(', ') || 'puan';
  const o = t.obstacles || {};
  const obs = [];
  if (o.jellyTier === 2) obs.push('çift kat');
  if (t.goals && t.goals.chain) obs.push('zincir');
  if (t.goals && t.goals.rock) obs.push('kaya');
  if (t.goals && t.goals.caramel) obs.push('karamel');
  const mark = (t.hard ? ' ☠' : '') + (t.boss ? ' 👑' : '');
  rows.push('| ' + (i + 1) + ' | ' + t.moves + ' | ' + t.target + ' | ' +
    (SHAPE_NAMES[t.board[0]] || t.board[0]) + ' ' + t.board[1] + '×' + t.board[2] +
    ' | ' + t.types + ' | ' + goals + ' | ' + (obs.join(', ') || '—') + ' |' + (mark || ' ') + ' |');
});
console.log(rows.join('\n'));
