// sw.js - Ajan 1. Once onbellek, sonra ag. Surum degisince eski onbellek silinir.
// Asagidaki blogu araclar/hazirla.mjs her calistiginda yeniden yazar.
// @@HAZIRLA-BASLA (hazirla.mjs yazar, elle degistirme)
const SURUM = '7fb71d49d661';
const DOSYALAR = [
  "./",
  "css/ana.css",
  "css/hikaye.css",
  "css/kilit.css",
  "css/ortak.css",
  "fontlar/cormorant-garamond-italic-latin-ext.woff2",
  "fontlar/cormorant-garamond-italic-latin.woff2",
  "fontlar/cormorant-garamond-normal-latin-ext.woff2",
  "fontlar/cormorant-garamond-normal-latin.woff2",
  "fontlar/dancing-script-normal-latin-ext.woff2",
  "fontlar/dancing-script-normal-latin.woff2",
  "fontlar/inter-normal-latin-ext.woff2",
  "fontlar/inter-normal-latin.woff2",
  "ikonlar/ikon-180.png",
  "ikonlar/ikon-192.png",
  "ikonlar/ikon-512.png",
  "index.html",
  "js/ana/ana.js",
  "js/ana/api.js",
  "js/ana/ayar.js",
  "js/ana/bildirim.js",
  "js/ana/biz.js",
  "js/ana/fotolar.js",
  "js/ana/notlar.js",
  "js/ana/planlar.js",
  "js/ana/yardimci.js",
  "js/efektler.js",
  "js/hikaye.js",
  "js/kilit.js",
  "js/kripto.js",
  "js/sahneler/acilis.js",
  "js/sahneler/final.js",
  "js/sahneler/foto-yigini.js",
  "js/sahneler/lakap-yagmuru.js",
  "js/sahneler/mektup.js",
  "js/sahneler/ortak.js",
  "js/sahneler/polaroid-duvar.js",
  "js/sahneler/tek-foto-buyuk.js",
  "js/sahneler/zaman-cizelgesi.js",
  "js/ses.js",
  "manifest.webmanifest",
  "muzik/kilit.m4a",
  "veri/f-01.bin",
  "veri/f-05.bin",
  "veri/f-06.bin",
  "veri/f-07.bin",
  "veri/f-08.bin",
  "veri/f-10.bin",
  "veri/f-11.bin",
  "veri/f-12.bin",
  "veri/f-13.bin",
  "veri/f-14.bin",
  "veri/f-15.bin",
  "veri/f-16.bin",
  "veri/f-17.bin",
  "veri/f-19.bin",
  "veri/f-20.bin",
  "veri/f-21.bin",
  "veri/f-22.bin",
  "veri/f-23.bin",
  "veri/f-24.bin",
  "veri/f-26.bin",
  "veri/f-28.bin",
  "veri/f-29.bin",
  "veri/f-30.bin",
  "veri/f-31.bin",
  "veri/f-33.bin",
  "veri/f-34.bin",
  "veri/f-37.bin",
  "veri/f-39.bin",
  "veri/f-40.bin",
  "veri/f-41.bin",
  "veri/f-43.bin",
  "veri/f-47.bin",
  "veri/f-52.bin",
  "veri/kilit.json",
  "veri/manifest.bin",
  "veri/s-dilerim-ki.bin",
  "veri/s-ebru-beyaz.bin",
  "veri/s-lia-kalbim.bin",
  "veri/s-maw-ruya.bin",
  "veri/s-onlife-vlyubilsya.bin",
  "veri/s-yalin-ben-bilmem.bin",
  "veri/s-yalin-halbuki.bin",
  "veri/s-yalin-misafir.bin",
  "veri/s-yalin-sensiz.bin",
  "veri/s-yalin-sesinde.bin"
];
// @@HAZIRLA-BITIR

const ONBELLEK = 'semisim-' + SURUM;

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(ONBELLEK);
    // Tek tek ekle: biri eksik olsa bile kurulum bozulmasin.
    await Promise.all(DOSYALAR.map(async (d) => {
      try {
        const r = await fetch(new Request(d, { cache: 'reload' }));
        if (r.ok) await c.put(d, r);
      } catch (_) { /* internetsiz kurulum: sonra tamamlanir */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const ad of await caches.keys()) {
      if (ad.startsWith('semisim-') && ad !== ONBELLEK) await caches.delete(ad);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (!url.href.startsWith(self.registration.scope)) return;
  if (url.pathname.includes('/gelistirme')) return;
  if (req.headers.has('range')) return;

  e.respondWith((async () => {
    const c = await caches.open(ONBELLEK);
    const anahtar = req.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : req;
    const varolan = await c.match(anahtar, { ignoreSearch: true });
    if (varolan) return varolan;
    try {
      const r = await fetch(req);
      if (r.ok && r.type === 'basic') c.put(anahtar, r.clone());
      return r;
    } catch (err) {
      const yedek = req.mode === 'navigate' ? await c.match('./') : null;
      if (yedek) return yedek;
      throw err;
    }
  })());
});

// ---------- Web Push (Ajan B) ----------
// Yuk (sunucu): { "baslik": "💌 Yeni not", "govde": "Semiha sana bir not yazdı", "url": "./#notlar" }
self.addEventListener('push', (e) => {
  let yuk = {};
  try { yuk = e.data ? e.data.json() : {}; } catch (_) {
    try { yuk = { govde: e.data ? e.data.text() : '' }; } catch (_) { yuk = {}; }
  }
  const baslik = yuk.baslik || '💌 Yeni not';
  const url = yuk.url || './#notlar';
  e.waitUntil(Promise.all([
    self.registration.showNotification(baslik, {
      body: yuk.govde || 'Sana bir not var',
      icon: 'ikonlar/ikon-192.png',
      badge: 'ikonlar/ikon-192.png',
      tag: yuk.tag || 'yeni-not',
      renotify: true,
      data: { url },
    }),
    self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge(1).catch(() => {}) : null,
  ]));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const hedef = new URL((e.notification.data && e.notification.data.url) || './#notlar', self.registration.scope).href;
  e.waitUntil((async () => {
    const pencereler = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const p = pencereler.find((c) => c.url.startsWith(self.registration.scope)) || pencereler[0];
    if (p) {
      // acik uygulama: sayfayi yeniden yuklemeden Notlar'a gecsin (kilit aciksa sifre tekrar sorulmaz)
      p.postMessage({ tip: 'sekme-ac', hash: new URL(hedef).hash });
      try { return await p.focus(); } catch (_) { return undefined; }
    }
    return self.clients.openWindow(hedef);
  })());
});
