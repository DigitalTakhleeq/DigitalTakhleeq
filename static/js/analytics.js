/* Visitor statistics, without cookies: a random id kept in the browser, the page, where the visit came from,
   the device, the country, how long the page was read, and a few clicks. Sent to our own Google Apps Script
   (see config.js). Nothing is sent for Do Not Track / Global Privacy Control, on localhost, or from a browser
   that has opened the site once with ?notrack. */
(function () {
  var api = window.DT_API, store;
  if (!api || !/^https?:$/.test(location.protocol) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  try { store = window.localStorage; if (/[?&]notrack\b/.test(location.search)) store.setItem('dt-notrack', '1'); if (store.getItem('dt-notrack')) return; } catch (e) { return; }

  function id() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function keep(box, key) { var v = box.getItem(key); if (!v) { v = id(); box.setItem(key, v); } return v; }

  var ua = navigator.userAgent, ref = '';
  try { var host = document.referrer && new URL(document.referrer).hostname; if (host && host !== location.hostname) ref = host.replace(/^www\./, ''); } catch (e) {}
  var base = {
    type: 'hit', visitor: keep(store, 'dt-visitor'), session: keep(sessionStorage, 'dt-session'), view: id(),
    page: location.pathname.replace(/index\.html$/, '').replace(/\.html$/, ''), referrer: ref,
    campaign: new URLSearchParams(location.search).get('utm_source') || '',
    device: /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'Phone' : 'Desktop',
    browser: /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other',
    os: /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other',
    language: (navigator.language || '').slice(0, 2), country: ''
  };

  function send(extra) {
    var body = JSON.stringify(Object.assign({}, base, extra));          // sent as text/plain: no preflight
    if (navigator.sendBeacon && navigator.sendBeacon(api, body)) return;
    fetch(api, { method: 'POST', mode: 'no-cors', keepalive: true, body: body }).catch(function () {});
  }

  var sent = false;
  function view(country) { if (sent) return; sent = true; base.country = country || ''; send({ kind: 'view' }); }
  if (window.DTGeo) DTGeo.country().then(view, function () { view(''); });
  setTimeout(function () { view(''); }, window.DTGeo ? 3500 : 0);

  /* time the page was actually visible, and how far down it was read */
  var shownAt = document.hidden ? 0 : Date.now(), total = 0, deepest = 0;
  function depth() {
    var h = document.documentElement.scrollHeight;
    deepest = Math.max(deepest, Math.min(100, Math.round(100 * (scrollY + innerHeight) / h)));
  }
  addEventListener('scroll', depth, { passive: true });
  function leave() {
    if (!shownAt) return;
    total += Date.now() - shownAt; shownAt = 0; depth(); view(base.country);
    send({ kind: 'leave', seconds: Math.round(total / 1000), scroll: deepest });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) leave(); else shownAt = Date.now(); });
  addEventListener('pagehide', leave);

  function event(name, detail) { send({ kind: 'event', name: name, detail: detail || '' }); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (/wa\.me/.test(href)) event('whatsapp_click');
    else if (/^mailto:/.test(href)) event('email_click');
    else if (/book\.html/.test(href)) event('book_click');
    else if (/facebook|instagram|linkedin|github/.test(a.hostname)) event('social_click', a.hostname.replace(/^www\./, ''));
  });
  document.addEventListener('change', function (e) {
    if (e.target.name === 'service' && e.target.type === 'radio') event('pricing_view', e.target.value);
  });
  document.addEventListener('dt:step', function (e) { event('booking_step', e.detail); });
})();
