/* The private dashboard. The data stays in Google until the right key is given; the key is never in this code.
   Everything shown comes from visitors, so it is only ever written with textContent. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var api = window.DT_API, key = sessionStorage.getItem('dt-key') || '', open = true;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function call(body) {
    return fetch(api, { method: 'POST', body: JSON.stringify(Object.assign({ key: key }, body)) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error); return j; });
  }
  function showLogin(message) {
    $('login').hidden = false; $('tools').hidden = true; $('board').hidden = true;
    $('msg').textContent = message || '';
  }
  function failed(e) {
    if (e.message === 'key') { sessionStorage.removeItem('dt-key'); showLogin('That key is not right.'); }
    else $('msg').textContent = 'Could not load the data. Please try Refresh.';
  }

  function time(s) { return s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's'; }

  function card(title, cls) { var c = el('section', 'card ' + (cls || '')); c.appendChild(el('h2', '', title)); return c; }

  function table(head, rows) {
    if (!rows.length) return el('p', 'empty', 'Nothing yet.');
    var wrap = el('div', 'scroll'), t = el('table'), tr = el('tr');
    head.forEach(function (h) { tr.appendChild(el('th', '', h)); });
    t.appendChild(tr);
    rows.forEach(function (r) {
      var row = el('tr');
      r.forEach(function (v) { row.appendChild(el('td', '', v)); });
      t.appendChild(row);
    });
    wrap.appendChild(t);
    return wrap;
  }

  function ranked(title, rows) {
    var c = card(title), max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat(1));
    if (!rows.some(function (r) { return r[1]; })) c.appendChild(el('p', 'empty', 'Nothing yet.'));
    else rows.forEach(function (r) {
      var row = el('div', 'row'), bar = el('i');
      var name = el('span', '', r[0]); name.title = r[0];
      bar.style.width = (100 * r[1] / max) + '%';
      row.append(name, el('b', '', r[1]), bar);
      c.appendChild(row);
    });
    return c;
  }

  function chart(title, daily, column) {
    var c = card(title, 'wide'), max = Math.max.apply(null, daily.map(function (d) { return d[column]; }).concat(1));
    var bars = el('div', 'bars'), tip = $('tip');
    daily.forEach(function (d) {
      var col = el('div', 'col'), bar = el('i'), label = d[0] + '\n' + d[2] + ' visitors, ' + d[1] + ' page views';
      bar.style.height = (100 * d[column] / max) + '%';
      col.tabIndex = 0; col.setAttribute('aria-label', label);
      function show() { var r = col.getBoundingClientRect(); tip.textContent = label; tip.hidden = false;
        tip.style.left = Math.max(4, Math.min(innerWidth - tip.offsetWidth - 4, r.left)) + 'px'; tip.style.top = Math.max(4, r.top - tip.offsetHeight - 4) + 'px'; }
      function hide() { tip.hidden = true; }
      col.addEventListener('pointerenter', show); col.addEventListener('focus', show);
      col.addEventListener('pointerleave', hide); col.addEventListener('blur', hide);
      col.appendChild(bar); bars.appendChild(col);
    });
    var axis = el('div', 'axis');
    axis.append(el('span', '', daily[0][0]), el('span', '', 'peak ' + max), el('span', '', daily[daily.length - 1][0]));
    c.append(bars, axis);
    return c;
  }

  function wide(title, node) { var c = card(title, 'wide'); c.appendChild(node); return c; }

  function render(d) {
    var board = $('board'), t = d.totals;
    board.textContent = '';
    var tiles = el('div', 'tiles');
    [['Visitors', t.visitors], ['Visits', t.visits], ['Page views', t.views], ['Average time on page', time(t.avgSeconds)],
      ['Left after one page', t.bounce + '%'], ['Bookings', t.bookings]].forEach(function (x) {
      var c = el('div', 'card tile'); c.append(el('span', '', x[0]), el('b', '', x[1])); tiles.appendChild(c);
    });
    board.append(tiles, chart('Visitors per day', d.daily, 2), chart('Page views per day', d.daily, 1));

    var grid = el('div', 'grid');
    var names = { details: 'Opened the form', services: 'Reached services', budget: 'Reached budget', time: 'Reached time', confirm: 'Reached confirm', done: 'Booked' };
    grid.append(
      ranked('Booking funnel (visits)', d.funnel.map(function (f) { return [names[f[0]], f[1]]; })),
      ranked('Actions', d.events.filter(function (e) { return e[0].indexOf('booking_step') !== 0; })),
      ranked('Pages', d.pages), ranked('Where visits came from', d.sources), ranked('Campaigns (utm_source)', d.campaigns),
      ranked('Countries', d.countries), ranked('Devices', d.devices), ranked('Browsers', d.browsers),
      ranked('Operating systems', d.systems), ranked('Languages', d.languages));
    board.appendChild(grid);

    board.append(
      wide('Reading by page', table(['Page', 'Average time', 'Average scroll'], d.pageDetail.map(function (r) { return [r[0], time(r[1]), r[2] + '%']; }))),
      wide('Bookings', table(['Received', 'Call (Pakistan)', 'Name', 'Email', 'Phone', 'Services', 'Budget'], d.bookings)),
      wide('Recent visits', table(['Last seen', 'Country', 'Device', 'From', 'Pages', 'Time'], d.recent.map(function (r) { return r.slice(0, 5).concat(time(r[5])); }))),
      wide('Daily numbers', table(['Day', 'Page views', 'Visitors'], d.daily.slice().reverse())));
  }

  function paintOpen() { $('open').textContent = open ? 'Bookings: on' : 'Bookings: paused'; }

  function load() {
    $('msg').textContent = 'Loading…';
    call({ type: 'stats', days: +$('days').value }).then(function (d) {
      sessionStorage.setItem('dt-key', key);
      localStorage.setItem('dt-notrack', '1');          // your own visits are not counted on this browser
      open = d.open; paintOpen();
      $('login').hidden = true; $('tools').hidden = false; $('board').hidden = false; $('msg').textContent = '';
      render(d);
    }).catch(failed);
  }

  $('login').addEventListener('submit', function (e) { e.preventDefault(); key = $('key').value.trim(); load(); });
  $('days').addEventListener('change', load);
  $('refresh').addEventListener('click', load);
  $('open').addEventListener('click', function () { call({ type: 'set_open', open: !open }).then(function (j) { open = j.open; paintOpen(); }).catch(failed); });
  $('out').addEventListener('click', function () { sessionStorage.removeItem('dt-key'); key = ''; $('key').value = ''; showLogin(); });

  if (!api) { $('msg').textContent = 'The backend is not connected yet: set DT_API in static/js/config.js.'; return; }
  if (key) load(); else showLogin();
})();
