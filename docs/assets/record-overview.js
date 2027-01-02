/* Local, read-only overview of the current document. Never infer missing statuses. */
(function () {
  'use strict';
  function make(tag, cls, text) {
    var elem = document.createElement(tag);
    if (cls) elem.className = cls;
    if (text !== undefined) elem.textContent = text;
    return elem;
  }
  function meter(value, max, label) {
    var el = make('meter');
    el.min = 0; el.max = Math.max(max, 1); el.value = value;
    el.setAttribute('aria-label', label + ': ' + value + ' listed entries, scale 0 to ' + Math.max(max, 1));
    el.textContent = String(value);
    return el;
  }
  function panel(label, count, max, description) {
    var cell = make('div', 'record-panel');
    cell.appendChild(make('div', 'record-label', label));
    cell.appendChild(make('div', 'record-amount', String(count)));
    cell.appendChild(meter(count, max, label));
    cell.appendChild(make('p', '', description));
    return cell;
  }
  function patents() {
    var dest = document.getElementById('patent-overview-data');
    var section = document.getElementById('patents');
    if (!dest || !section) return;
    // Only count explicitly labeled cards. The separate author application list
    // can overlap the public records; never add its count to the card totals.
    var granted = section.querySelectorAll('.patent-card[data-status="granted"]').length;
    var published = section.querySelectorAll('.patent-card[data-status="published"]').length;
    var history = Array.prototype.reduce.call(section.children, function (n, el) {
      return n + (el.tagName === 'OL' ? el.children.length : 0);
    }, 0);
    dest.textContent = '';
    if (granted || published) {
      var grid = make('div', 'record-panel-grid');
      var max = Math.max(granted, published);
      grid.appendChild(panel('Granted-patent cards', granted, max, 'An explicitly labeled granted record; linked family members may appear on one card.'));
      grid.appendChild(panel('Published-application cards', published, max, 'A published application is not counted as a grant.'));
      dest.appendChild(grid);
      dest.appendChild(make('p', 'record-source', 'Bar scale: largest of the two public-record groups on this page (' + max + ' cards).'));
    } else {
      dest.appendChild(make('p', 'record-source', 'This profile version lists applications without the grouped public-record cards. No granted or published-card total is inferred.'));
    }
    if (history) {
      var log = make('div', 'record-history');
      log.appendChild(make('div', 'record-label', 'Author application list (since 2010)'));
      log.appendChild(make('div', 'record-amount', history + ' listed entries'));
      log.appendChild(make('p', 'record-source', 'Separate author list; may overlap the public-record groups. Do not add these counts or treat them as a total of unique patents.'));
      dest.appendChild(log);
    }
  }
  function goals() {
    var dest = document.getElementById('goal-overview-data');
    if (!dest) return;
    var rows = Array.prototype.map.call(document.querySelectorAll('.timeline .year-card'), function (card) {
      var label = card.querySelector('.year-badge');
      if (!label || !/^\d{4}$/.test(label.textContent.trim())) return null;
      var year = label.textContent.trim();
      return {card: card, year: year, count: card.querySelectorAll('.goals > li').length};
    }).filter(Boolean);
    if (!rows.length) return;
    var max = Math.max.apply(null, rows.map(function (r) { return r.count; }));
    var grid = make('div', 'record-goals');
    rows.forEach(function (row) {
      var node = make('div', 'record-year');
      if (!row.card.id) row.card.id = 'goal-year-' + row.year;
      var link = make('a', '', row.year);
      link.href = '#' + row.card.id;
      link.setAttribute('aria-label', 'Jump to ' + row.year + ' goals');
      node.appendChild(link);
      node.appendChild(meter(row.count, max, row.year));
      node.appendChild(make('span', '', String(row.count)));
      grid.appendChild(node);
    });
    dest.textContent = '';
    dest.appendChild(grid);
    dest.appendChild(make('p', 'record-source', 'Bar scale: largest number of listed goals in a single year (' + max + '). Select a year to read its original entries.'));
  }
  patents();
  goals();
})();
