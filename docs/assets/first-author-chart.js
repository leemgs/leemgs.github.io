/* First-author publication record chart for leemgs.github.io.
 *
 * Counts every entry in the publication lists on this page whose author
 * list starts with "Geunsik Lim", groups them by year and venue type, and
 * draws summary tiles plus a stacked bar chart into #far-root. Because it
 * reads the lists themselves, the chart stays current whenever a paper is
 * added to (or removed from) those lists. No external libraries.
 */
(function () {
  'use strict';

  var AUTHOR = 'Geunsik Lim';
  var CATS = [
    { key: 'ij', section: 'intl-journals',  label: 'International journals',    short: 'Intl. journal' },
    { key: 'ic', section: 'intl-confs-1st', label: 'International conferences', short: 'Intl. conference' },
    { key: 'dj', section: 'dom-journals',   label: 'Domestic journals',         short: 'Dom. journal' },
    { key: 'dc', section: 'dom-confs',      label: 'Domestic conferences',      short: 'Dom. conference' }
  ];
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function sv(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    return e;
  }

  /* ---------- 1. Read the publication lists on this page ---------- */
  function collect() {
    var items = [];
    CATS.forEach(function (cat) {
      var sec = document.getElementById(cat.section);
      if (!sec) return;
      var lis = sec.querySelectorAll('ol > li');
      for (var i = 0; i < lis.length; i++) {
        var text = (lis[i].textContent || '').replace(/\s+/g, ' ').trim();
        if (text.indexOf(AUTHOR) !== 0) continue;           // first author only
        var body = text.split('DOI:')[0];                    // DOIs can hold year-like numbers
        var years = body.match(/\b(19|20)\d{2}\b/g);
        if (!years) continue;
        var t = text.match(/“([^”]+)”/);
        items.push({
          cat: cat.key,
          year: parseInt(years[years.length - 1], 10),
          title: (t ? t[1] : text).replace(/,$/, ''),
          scie: /\bSCIE\b/.test(text),
          top: /Top-tier/.test(text)
        });
      }
    });
    return items;
  }

  function summarize(items) {
    var byYear = {}, byCat = {}, minY = Infinity, maxY = -Infinity;
    CATS.forEach(function (c) { byCat[c.key] = 0; });
    items.forEach(function (it) {
      byCat[it.cat]++;
      if (!byYear[it.year]) {
        byYear[it.year] = { total: 0, titles: [] };
        CATS.forEach(function (c) { byYear[it.year][c.key] = 0; });
      }
      byYear[it.year][it.cat]++;
      byYear[it.year].total++;
      byYear[it.year].titles.push(it);
      if (it.year < minY) minY = it.year;
      if (it.year > maxY) maxY = it.year;
    });
    var years = [];
    for (var y = minY; y <= maxY; y++) {
      if (!byYear[y]) {
        byYear[y] = { total: 0, titles: [] };
        CATS.forEach(function (c) { byYear[y][c.key] = 0; });
      }
      years.push(y);
    }
    function distinct(filter) {
      var seen = {};
      items.filter(filter).forEach(function (it) { seen[it.title.toLowerCase()] = 1; });
      return Object.keys(seen).length;
    }
    return {
      items: items, years: years, byYear: byYear, byCat: byCat, minY: minY, maxY: maxY,
      scie: distinct(function (it) { return it.scie; }),
      top: distinct(function (it) { return it.top; })
    };
  }

  /* ---------- 2. Static parts: tiles, legend, table ---------- */
  function tile(value, label, sub, accent) {
    var t = el('div', 'far-tile' + (accent ? ' far-tile--accent' : ''));
    t.appendChild(el('div', 'far-tile-v', value));
    t.appendChild(el('div', 'far-tile-k', label));
    if (sub) t.appendChild(el('div', 'far-tile-s', sub));
    return t;
  }

  function buildTable(s) {
    var d = el('details', 'far-table');
    d.appendChild(el('summary', null, 'View as table'));
    var wrap = el('div', 'far-table-wrap');
    var tb = el('table');
    var head = el('tr');
    head.appendChild(el('th', null, 'Year'));
    CATS.forEach(function (c) { head.appendChild(el('th', null, c.label)); });
    head.appendChild(el('th', null, 'Total'));
    var thead = el('thead'); thead.appendChild(head); tb.appendChild(thead);
    var tbody = el('tbody');
    s.years.slice().reverse().forEach(function (y) {
      var r = s.byYear[y];
      if (!r.total) return;
      var tr = el('tr');
      tr.appendChild(el('th', null, String(y)));
      CATS.forEach(function (c) { tr.appendChild(el('td', null, r[c.key] ? String(r[c.key]) : '–')); });
      tr.appendChild(el('td', 'far-tot', String(r.total)));
      tbody.appendChild(tr);
    });
    tb.appendChild(tbody);
    var foot = el('tr');
    foot.appendChild(el('th', null, 'All'));
    CATS.forEach(function (c) { foot.appendChild(el('td', null, String(s.byCat[c.key]))); });
    foot.appendChild(el('td', 'far-tot', String(s.items.length)));
    var tfoot = el('tfoot'); tfoot.appendChild(foot); tb.appendChild(tfoot);
    wrap.appendChild(tb);
    d.appendChild(wrap);
    return d;
  }

  /* ---------- 3. The stacked bar chart ---------- */
  function niceStep(max) {
    if (max <= 5) return 1;
    if (max <= 10) return 2;
    if (max <= 25) return 5;
    return 10;
  }

  function drawChart(host, tip, s) {
    var W = Math.max(300, Math.round(host.clientWidth || 600));
    var narrow = W < 560;
    var H = narrow ? 230 : 260;
    var m = { t: 22, r: 8, b: 28, l: 26 };
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    var n = s.years.length;
    var band = pw / n;
    var bw = Math.max(6, Math.min(30, band * 0.62));
    var maxT = 0;
    s.years.forEach(function (y) { if (s.byYear[y].total > maxT) maxT = s.byYear[y].total; });
    var step = niceStep(maxT);
    var yMax = Math.max(step, Math.ceil(maxT / step) * step);
    function Y(v) { return m.t + ph - (v / yMax) * ph; }

    host.textContent = '';
    var svg = sv('svg', {
      viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img',
      'aria-label': 'First-author works per year, ' + s.minY + ' to ' + s.maxY +
        ', stacked by venue type. ' + s.items.length + ' in total.'
    });

    // recessive grid + y labels
    for (var g = 0; g <= yMax; g += step) {
      svg.appendChild(sv('line', { x1: m.l, x2: W - m.r, y1: Y(g), y2: Y(g), 'class': g === 0 ? 'far-axis' : 'far-grid' }));
      var yl = sv('text', { x: m.l - 6, y: Y(g) + 3.5, 'class': 'far-tick', 'text-anchor': 'end' });
      yl.textContent = g;
      svg.appendChild(yl);
    }

    // x labels: every year if room, otherwise every 2nd/3rd, always first & last
    var every = band >= 30 ? 1 : band >= 17 ? 2 : 3;
    var labelAt = {};
    for (var li = 0; li < n; li += every) labelAt[li] = true;
    if (!labelAt[n - 1]) {
      var prevL = (n - 1) - ((n - 1) % every);
      if ((n - 1) - prevL < every) delete labelAt[prevL];
      labelAt[n - 1] = true;
    }
    var GAP = 2, R = Math.min(4, bw / 2);
    s.years.forEach(function (y, i) {
      var r = s.byYear[y];
      var cx = m.l + band * i + band / 2;
      var x0 = cx - bw / 2;
      var g = sv('g', { 'class': 'far-col', tabindex: '0',
        'aria-label': y + ': ' + r.total + ' first-author ' + (r.total === 1 ? 'work' : 'works') });
      g.appendChild(sv('rect', { x: m.l + band * i, y: m.t, width: band, height: ph, 'class': 'far-hit' }));

      // stack bottom → top, 2px surface gap between segments, rounded data end
      var acc = 0, segs = [];
      CATS.forEach(function (c) { if (r[c.key]) segs.push(c); });
      segs.forEach(function (c, si) {
        var v = r[c.key];
        var yTop = Y(acc + v), yBot = Y(acc);
        var top = yTop;
        var bot = si === 0 ? yBot : yBot - GAP;
        var h = Math.max(1, bot - top);
        var isTop = si === segs.length - 1;
        var d;
        if (isTop) {
          var rr = Math.min(R, h);
          d = 'M' + x0 + ',' + (top + h) + 'V' + (top + rr) +
              'Q' + x0 + ',' + top + ' ' + (x0 + rr) + ',' + top +
              'H' + (x0 + bw - rr) + 'Q' + (x0 + bw) + ',' + top + ' ' + (x0 + bw) + ',' + (top + rr) +
              'V' + (top + h) + 'Z';
        } else {
          d = 'M' + x0 + ',' + top + 'h' + bw + 'v' + h + 'h' + (-bw) + 'Z';
        }
        g.appendChild(sv('path', { d: d, 'class': 'far-seg far-' + c.key }));
        acc += v;
      });

      if (r.total) {
        var tl = sv('text', { x: cx, y: Y(r.total) - 6, 'class': 'far-total', 'text-anchor': 'middle' });
        tl.textContent = r.total;
        g.appendChild(tl);
      }
      svg.appendChild(g);

      if (labelAt[i]) {
        var xl = sv('text', { x: cx, y: H - 9, 'class': 'far-tick', 'text-anchor': 'middle' });
        xl.textContent = narrow ? "'" + String(y).slice(2) : y;
        svg.appendChild(xl);
      }

      function show(ev) {
        tip.textContent = '';
        tip.appendChild(el('div', 'far-tip-h', y + ' · ' + r.total + ' first-author ' + (r.total === 1 ? 'work' : 'works')));
        CATS.forEach(function (c) {
          if (!r[c.key]) return;
          var row = el('div', 'far-tip-row');
          row.appendChild(el('span', 'far-sw far-' + c.key));
          row.appendChild(el('span', 'far-tip-l', c.short));
          row.appendChild(el('span', 'far-tip-n', String(r[c.key])));
          tip.appendChild(row);
        });
        if (r.titles.length) {
          var ul = el('ul', 'far-tip-list');
          r.titles.slice(0, 5).forEach(function (it) {
            var li = el('li', null, it.title);
            if (it.scie) li.appendChild(el('b', 'far-badge', 'SCIE'));
            if (it.top) li.appendChild(el('b', 'far-badge', 'Top-tier'));
            ul.appendChild(li);
          });
          if (r.titles.length > 5) ul.appendChild(el('li', 'far-more', '+' + (r.titles.length - 5) + ' more'));
          tip.appendChild(ul);
        }
        tip.hidden = false;
        var hostBox = host.getBoundingClientRect();
        var tw = tip.offsetWidth, th = tip.offsetHeight;
        var left = cx + 14;
        if (left + tw > W) left = cx - tw - 14;
        if (left < 0) left = Math.max(0, Math.min(W - tw, cx - tw / 2));
        var want = Y(r.total) - 10;
        if (ev && ev.clientY != null && ev.type !== 'focus') want = ev.clientY - hostBox.top - 20;
        // keep the whole tooltip inside the card: never below the plot,
        // and at most as high as the top of the chart block
        var minTop = -host.parentNode.offsetTop;
        var top = Math.max(minTop, Math.min(want, H - th));
        tip.style.left = left + 'px';
        tip.style.top = top + 'px';
        g.classList.add('is-on');
      }
      function hide() { tip.hidden = true; g.classList.remove('is-on'); }
      g.addEventListener('pointerenter', show);
      g.addEventListener('pointermove', show);
      g.addEventListener('pointerleave', hide);
      g.addEventListener('focus', show);
      g.addEventListener('blur', hide);
    });

    host.appendChild(svg);
  }

  /* ---------- 4. Assemble ---------- */
  function init() {
    var root = document.getElementById('far-root');
    if (!root) return;
    var s = summarize(collect());
    if (!s.items.length) return;
    root.textContent = '';

    var tiles = el('div', 'far-tiles');
    tiles.appendChild(tile(String(s.items.length), 'First-author works', s.minY + '–' + s.maxY, true));
    tiles.appendChild(tile(String(s.byCat.ij), 'Intl. journal papers', s.scie + ' in SCIE journals'));
    tiles.appendChild(tile(String(s.byCat.ic), 'Intl. conference works', s.top + ' at top-tier venues'));
    tiles.appendChild(tile(String(s.byCat.dj + s.byCat.dc), 'Domestic papers', s.byCat.dj + ' journal · ' + s.byCat.dc + ' conference'));
    root.appendChild(tiles);

    var legend = el('div', 'far-legend');
    CATS.forEach(function (c) {
      var li = el('span', 'far-legend-i');
      li.appendChild(el('span', 'far-sw far-' + c.key));
      li.appendChild(document.createTextNode(c.label + ' '));
      li.appendChild(el('b', null, String(s.byCat[c.key])));
      legend.appendChild(li);
    });
    root.appendChild(legend);

    var plot = el('div', 'far-plot');
    var host = el('div', 'far-svg');
    var tip = el('div', 'far-tip');
    tip.hidden = true;
    tip.setAttribute('role', 'tooltip');
    plot.appendChild(host);
    plot.appendChild(tip);
    root.appendChild(plot);

    root.appendChild(buildTable(s));
    root.appendChild(el('p', 'far-note',
      'Counted automatically from the lists on this page: every entry where Geunsik Lim is the first author ' +
      '(talks and posters listed there are included). Hover or tap a year for details.'));

    drawChart(host, tip, s);
    var lastW = host.clientWidth;
    function redraw() {
      if (Math.abs(host.clientWidth - lastW) < 2) return;
      lastW = host.clientWidth;
      tip.hidden = true;
      drawChart(host, tip, s);
    }
    if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(plot);
    else window.addEventListener('resize', redraw);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
