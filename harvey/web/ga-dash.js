/* ga-dash.js 1.0.0 - the Gershon dashboard standard (Olivier, 2027-01-01: "the norm for ALL dashboards").
 * Gives the numbers a page already shows the look of campaign.gershon.ai: raised tiles, numbers that
 * count up, a dial next to a percentage, bars and charts that grow. It reads the page, never the data,
 * and always ends on exactly the text the page wrote.
 * Same file in every platform: change it in gershonconsulting/campaign (docs/dashboard-standard), then copy it.
 *
 * <script src="/ga-dash.js" data-tile=".kpi" data-value=".kpi-value" data-grow=".bar > div" data-rise=".col"></script>
 * or GADash.start({ tile, value, grow, rise }).
 * A tile may say what its percentage is measured against: data-ga-target="30" (green from the target,
 * orange from half of it, red under that). Without a target the dial is blue, no verdict: never invent one.
 * A page that already judges the number says so itself: data-ga-tone="good|near|bad".
 * data-ga-off on a tile leaves it alone. */
(function (root) {
  'use strict';
  if (root.GADash) return;
  var doc = root.document,
    MS = 1100,
    NUM = /^(\s*[+\-\u2212]?\s*[$\u20ac\u00a3]?\s*-?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\s*(?:%|[kKM])?\+?\s*)$/;

  /** "$1,204.50" -> its parts, or null for dates, ratios, ids and anything else that is not one number. */
  function parse(text) {
    var m = NUM.exec(text);
    if (!m || m[2].length > 15) return null;
    return {
      pre: m[1],
      n: Number(m[2].replace(/,/g, '') + (m[3] || '')),
      dec: m[3] ? m[3].length - 1 : 0,
      comma: m[2].indexOf(',') > 0,
      post: m[4],
    };
  }
  function format(p, n) {
    var s = n.toFixed(p.dec);
    if (p.comma) s = s.replace(/^\d+/, function (i) { return i.replace(/\B(?=(\d{3})+$)/g, ','); });
    return p.pre + s + p.post;
  }
  /** The shared colour scale (campaign src/tone.ts). */
  function tone(percent, target) {
    return !(target > 0) ? 'none' : percent >= target ? 'good' : percent >= target / 2 ? 'near' : 'bad';
  }
  /** The whole value as a percentage from 0 to 100, or null. A change ("+12%") is not a level. */
  function percentOf(text) {
    var m = /^\s*(\d{1,3}(?:\.\d+)?)\s*%\s*$/.exec(text);
    return m && Number(m[1]) <= 100 ? Number(m[1]) : null;
  }
  var api = { version: '1.0.0', parse: parse, format: format, tone: tone, percentOf: percentOf };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (!doc) return;
  root.GADash = api;

  var still = function () {
    return !!root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };
  var CSS =
    '.ga-tile{--ga-fill:#0e9bc4;transition:transform .25s,box-shadow .25s,border-color .25s}' +
    '.ga-tile:hover,.ga-tile:focus-visible{transform:translateY(-4px);box-shadow:0 14px 30px -14px var(--ga-fill)}' +
    '.ga-good{--ga-fill:#16a34a}.ga-near{--ga-fill:#f59e0b}.ga-bad{--ga-fill:#dc2626}' +
    '.ga-has-dial{position:relative}' +
    '.ga-dial{position:absolute;top:10px;right:10px;width:54px;height:54px;overflow:visible;pointer-events:none}' +
    '.ga-small>.ga-dial{width:38px;height:38px;top:8px;right:8px}' +
    '.ga-tiny>.ga-dial{width:28px;height:28px;top:auto;bottom:7px;right:8px}' +
    '.ga-dial path{fill:none;stroke-linecap:round;stroke-width:15}' +
    '.ga-dial .t{stroke:#8b93a13b}.ga-dial .v{stroke:var(--ga-fill)}' +
    '.ga-dial .g{stroke:currentColor;stroke-width:4}.ga-dial .h{fill:var(--ga-fill);transform-box:fill-box;transform-origin:center;animation:ga-halo 2.2s ease-in-out infinite}' +
    '.ga-dial .c{fill:#fff}' +
    '.ga-grow{animation:ga-grow .9s cubic-bezier(.2,.9,.2,1) both;transform-origin:left}' +
    '.ga-rise{animation:ga-rise .7s cubic-bezier(.2,.9,.2,1.1) both;transform-origin:bottom;transform-box:fill-box}' +
    '@keyframes ga-halo{50%{transform:scale(1.35);opacity:.55}}' +
    '@keyframes ga-grow{from{transform:scaleX(0)}}@keyframes ga-rise{from{transform:scaleY(0)}}' +
    '@media (prefers-reduced-motion:reduce){.ga-tile,.ga-dial .h,.ga-grow,.ga-rise{animation:none;transition:none}.ga-tile:hover,.ga-tile:focus-visible{transform:none}}' +
    '@media print{.ga-tile{transform:none;box-shadow:none}.ga-grow,.ga-rise{animation:none}}';

  function style() {
    if (doc.getElementById('ga-dash-css')) return;
    var s = doc.createElement('style');
    s.id = 'ga-dash-css';
    s.textContent = CSS;
    doc.head.appendChild(s);
  }

  /* ---- numbers ---- */
  var running = [];
  /** Runs one text node from a number to the text the page wrote. `each` gets the share done, 0 to 1. */
  function run(job) {
    job.start = root.performance.now();
    running.push(job);
    (function step() {
      if (job.done) return;
      var p = Math.min((root.performance.now() - job.start) / MS, 1);
      job.put(1 - Math.pow(1 - p, 4));
      if (p < 1) root.requestAnimationFrame(step);
      else finish(job);
    })();
    root.setTimeout(function () { finish(job); }, MS + 500); // a hidden tab draws no frames
  }
  function finish(job) {
    if (job.done) return;
    job.done = true;
    running.splice(running.indexOf(job), 1);
    job.put(1);
  }
  function firstNumber(el) {
    var w = doc.createTreeWalker(el, 4), n;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) return n;
    return null;
  }

  function Value(el, tile) {
    var self = { node: null, wrote: null, shown: 0, job: null, seen: false },
      dial = null,
      level = 0;
    function look() {
      var node = firstNumber(el);
      // Our own writing comes back here too.
      if (node === self.node && node && node.nodeValue === self.wrote) return;
      if (self.job) { self.job.done = true; running.splice(running.indexOf(self.job), 1); self.job = null; }
      self.node = node;
      var text = node ? node.nodeValue : '', p = parse(text);
      self.wrote = text;
      var pct = percentOf(el.textContent);
      dial = ring(tile, pct, dial);
      if (!p) { self.shown = 0; if (dial) dial(pct || 0); return; }
      var from = self.shown, was = level;
      self.shown = p.n;
      level = pct || 0;
      if (still() || !self.seen || p.n === from) { if (dial) dial(self.seen || still() ? level : was); if (!self.seen && !still()) self.shown = 0; return; }
      self.job = {
        put: function (share) {
          if (node.nodeValue !== self.wrote) return; // the page wrote something newer
          self.wrote = share === 1 ? text : format(p, from + (p.n - from) * share);
          if (node.nodeValue !== self.wrote) node.nodeValue = self.wrote;
          if (dial) dial(was + (level - was) * share);
        },
      };
      run(self.job);
    }
    new root.MutationObserver(look).observe(el, { childList: true, characterData: true, subtree: true });
    look();
    function show() {
      if (self.seen) return;
      self.seen = true;
      self.node = null;
      level = 0;
      look();
    }
    if (still() || !root.IntersectionObserver) self.seen = true;
    else {
      var io = new root.IntersectionObserver(function (list) {
        if (list.some(function (e) { return e.isIntersecting; })) { io.disconnect(); show(); }
      });
      io.observe(el);
    }
  }

  /* ---- dial ---- */
  var R = 40;
  function at(share) {
    var a = ((135 + 270 * share) * Math.PI) / 180;
    return (50 + R * Math.cos(a)).toFixed(2) + ' ' + (50 + R * Math.sin(a)).toFixed(2);
  }
  function arc(share) { return 'M' + at(0) + 'A' + R + ' ' + R + ' 0 ' + (share * 270 > 180 ? 1 : 0) + ' 1 ' + at(share); }
  function part(svg, name, attrs) {
    var e = doc.createElementNS('http://www.w3.org/2000/svg', name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return svg.appendChild(e);
  }
  /** Draws, redraws or removes the dial of a tile; returns what moves it. */
  function ring(tile, pct, old) {
    var target = Number(tile.getAttribute('data-ga-target')) || 0,
      verdict = tile.getAttribute('data-ga-tone') || tone(pct, target);
    ['good', 'near', 'bad'].forEach(function (t) { tile.classList.toggle('ga-' + t, pct !== null && verdict === t); });
    if (pct === null) {
      if (old) { old.svg.remove(); tile.classList.remove('ga-has-dial'); }
      return null;
    }
    var w = tile.clientWidth;
    tile.classList.toggle('ga-small', w >= 135 && w < 170);
    tile.classList.toggle('ga-tiny', w > 0 && w < 135);
    if (old && old.svg.parentNode === tile) return old;
    var svg = part(tile, 'svg', { class: 'ga-dial', viewBox: '0 0 100 100', 'aria-hidden': 'true' }),
      _ = part(svg, 'path', { class: 't', d: arc(1) }),
      v = part(svg, 'path', { class: 'v' }),
      h = part(svg, 'circle', { class: 'h', r: 9 }),
      c = part(svg, 'circle', { class: 'c', r: 4.5 });
    if (target > 0 && target <= 100) {
      var a = ((135 + 2.7 * target) * Math.PI) / 180;
      part(svg, 'path', { class: 'g', d: 'M' + (50 + 29 * Math.cos(a)) + ' ' + (50 + 29 * Math.sin(a)) + 'L' + (50 + 51 * Math.cos(a)) + ' ' + (50 + 51 * Math.sin(a)) });
    }
    if (root.getComputedStyle(tile).position === 'static') tile.classList.add('ga-has-dial');
    var move = function (percent) {
      var s = Math.max(0, Math.min(percent / 100, 1)), xy = at(s).split(' ');
      v.setAttribute('d', s > 0.002 ? arc(s) : '');
      [h, c].forEach(function (e) { e.setAttribute('cx', xy[0]); e.setAttribute('cy', xy[1]); });
    };
    move.svg = svg;
    return move;
  }

  /* ---- charts drawn with Chart.js: columns rise one after the other ---- */
  function charts() {
    var C = root.Chart;
    if (!C || !C.defaults || C.gaDash) return;
    C.gaDash = true;
    if (still()) { C.defaults.animation = false; return; }
    if (!C.defaults.animation) return;
    C.defaults.animation.duration = MS;
    C.defaults.animation.easing = 'easeOutQuart';
    C.defaults.animation.delay = function (x) {
      if (x.type !== 'data' || x.mode !== 'default' || !x.chart || x.chart.config.type !== 'bar' || x.chart.gaDrawn) return 0;
      var n = (x.chart.data.labels || []).length || 1;
      if (x.dataIndex === n - 1) root.setTimeout(function () { x.chart.gaDrawn = true; }, MS);
      return (x.dataIndex * 420) / n;
    };
    if (C.defaults.elements && C.defaults.elements.bar) C.defaults.elements.bar.borderRadius = 4;
  }

  /* ---- the page ---- */
  var known = new root.WeakSet();
  function start(cfg) {
    if (!doc.body) return doc.addEventListener('DOMContentLoaded', function () { start(cfg); });
    style();
    function all(sel, each) {
      if (sel) doc.querySelectorAll(sel).forEach(function (el, i) { if (!known.has(el)) { known.add(el); each(el, i); } });
    }
    function scan() {
      charts();
      all(cfg.tile, function (tile) {
        if (tile.closest('[data-ga-off]')) return;
        var v = cfg.value ? tile.querySelector(cfg.value) : tile;
        if (!v) return known.delete(tile);
        tile.classList.add('ga-tile');
        Value(v, tile);
      });
      all(cfg.grow, function (el) { el.classList.add('ga-grow'); });
      all(cfg.rise, function (el) {
        var slot = el.parentNode.nodeName === 'g' ? el.parentNode : el,
          i = Array.prototype.indexOf.call(slot.parentNode.children, slot);
        el.style.animationDelay = Math.min(i * 30, 420) + 'ms';
        el.classList.add('ga-rise');
      });
    }
    var mo = new root.MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++)
        for (var j = 0; j < list[i].addedNodes.length; j++) if (list[i].addedNodes[j].nodeType === 1) return scan();
    });
    mo.observe(doc.body, { childList: true, subtree: true });
    scan();
    return function () { mo.disconnect(); };
  }
  api.start = start;
  root.addEventListener('beforeprint', function () { running.slice().forEach(finish); });

  var me = doc.currentScript;
  if (me && me.getAttribute('data-tile'))
    start({ tile: me.getAttribute('data-tile'), value: me.getAttribute('data-value'), grow: me.getAttribute('data-grow'), rise: me.getAttribute('data-rise') });
  else charts();
})(typeof window === 'undefined' ? globalThis : window);
