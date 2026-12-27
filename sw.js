/* App Adega · service worker
   Guarda o próprio app (HTML, código, fontes e ícones) para abrir mesmo sem internet.
   Os dados vêm sempre do Supabase; a cópia offline dos dados fica no próprio app. */
var VERSION = '1.13.1';
var ESPERA = 3000;
var lentaAte = 0;   // rede lenta há pouco: os próximos arquivos não esperam de novo, e a página sai toda da mesma cópia
var CACHE = 'adega-' + VERSION;
var SHELL = ['./', './app.js', './config.js', './manifest.webmanifest', './versoes.json', './ajuda.json',
  './fonts/spectral-400.woff2', './fonts/spectral-400i.woff2', './fonts/spectral-500.woff2', './fonts/manrope-var.woff2',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('adega-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function tipoOk(res, nav, pathname) {
  var ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct) return true;
  if (/\.(js|webmanifest)$/.test(pathname) && ct.indexOf('text/html') >= 0) return false;
  if ((nav || /\.html$/.test(pathname)) && ct.indexOf('text/html') < 0) return false;
  return true;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var nav = req.mode === 'navigate';
  var code = nav || /\.(js|webmanifest|html)$/.test(url.pathname);
  if (code) {
    var key = nav ? './' : url.pathname;
    var guardada = function (reserva) {
      return caches.open(CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }).then(function (r) { return r || (reserva ? c.match('./') : undefined); }); });
    };
    var chegou = false, tid = null;
    var rede = fetch(new Request(url.href.split('#')[0], { cache: 'no-cache', credentials: 'same-origin' })).then(function (res) {
      if (!res.ok) throw new Error('http');
      if (!tipoOk(res, nav, url.pathname)) throw new Error('tipo');
      return res.arrayBuffer().then(function (buf) {
        var fresh = new Response(buf, { status: res.status, statusText: res.statusText, headers: res.headers });
        return caches.open(CACHE).then(function (c) { return c.put(key, fresh.clone()); }).catch(function () {}).then(function () {
          chegou = true;
          clearTimeout(tid);
          return fresh;
        });
      });
    });
    rede.catch(function () { clearTimeout(tid); });
    // Sinal fraco: a rede tem ESPERA ms; depois disso abre com a cópia guardada e a rede segue atualizando por trás.
    var demora = new Promise(function (ok) { tid = setTimeout(ok, Date.now() < lentaAte ? 0 : ESPERA); }).then(function () { return guardada(false); }).then(function (r) { if (r && !chegou) lentaAte = Date.now() + 15000; return r || rede; });
    e.waitUntil(rede.catch(function () {}));
    e.respondWith(Promise.race([rede, demora]).catch(function () { return guardada(true); }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
