// ana.js - Ajan B. Hikaye izlendikten sonra acilan gunluk ana uygulama: Biz / Fotoğraflar / Notlar.
// 'ana-ekran-ac' olayinda #ana'yi kurar ve gosterir. 'hikaye-baslat'i hikaye.js dinler (#ana'yi o gizler).
import { el, SIMGE } from './yardimci.js';
import { erisimAyarla } from './api.js';
import { bizKur } from './biz.js';
import { fotolarKur } from './fotolar.js';
import { notlarKur } from './notlar.js';

const kok = document.getElementById('ana');
const SEKMELER = [
  { ad: 'biz', etiket: 'Biz', simge: SIMGE.kalp },
  { ad: 'fotolar', etiket: 'Fotoğraflar', simge: SIMGE.foto },
  { ad: 'notlar', etiket: 'Notlar', simge: SIMGE.zarf },
];

let ui = null;
let aktif = null;

document.addEventListener('ana-ekran-ac', () => {
  try { ac(); } catch (h) { console.error('[ana] acilamadi', h); }
});

// bildirime dokunma (sw.js) ve adres degisimi; kilit ekranindayken gelirse adres #notlar olur, acilinca oraya gider
navigator.serviceWorker?.addEventListener('message', (e) => {
  if (e.data?.tip !== 'notlar-ac') return;
  if (location.hash !== '#notlar') history.replaceState(null, '', '#notlar');
  if (ui && !kok.hidden) sekmeSec('notlar');
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#notlar' && ui && !kok.hidden) sekmeSec('notlar');
});

function ac() {
  const d = window.kilitDetay;
  if (!kok || !d) return;
  const hk = document.getElementById('hikaye');
  if (hk) hk.hidden = true;
  if (!ui) ui = kur(d);
  const ilk = !aktif;
  kok.hidden = false;
  if (location.hash === '#notlar') sekmeSec('notlar');
  else if (location.hash === '#fotolar') sekmeSec('fotolar');
  else if (ilk) sekmeSec('biz');
  kok.classList.remove('ana-giris');
  void kok.offsetWidth;
  kok.classList.add('ana-giris');
  setTimeout(() => kok.classList.remove('ana-giris'), 1800);
}

function kur(d) {
  erisimAyarla(d.erisim);
  kok.classList.add('ana');
  kok.textContent = '';

  const gok = el('div', { sinif: 'ana-gok', 'aria-hidden': 'true' });
  const paneller = el('div', { sinif: 'ana-paneller' });
  const cubuk = el('nav', { sinif: 'ana-sekmeler', 'aria-label': 'Sekmeler', role: 'tablist' });
  kok.append(gok, paneller, cubuk);

  const ortam = {
    manifest: d.manifest || {},
    dosyaAl: d.dosyaAl,
    notAnahtari: d.notAnahtari,
    kok,
    sekmeSec: (ad) => sekmeSec(ad),
    hikayeBaslat: () => document.dispatchEvent(new CustomEvent('hikaye-baslat')),
    okunmamis: (var_) => dugmeler.notlar.classList.toggle('ana-sekme-yeni', !!var_),
  };

  const dugmeler = {};
  const panelNesne = {};
  for (const s of SEKMELER) {
    const b = el('button', {
      type: 'button', sinif: 'ana-sekme', role: 'tab', 'aria-selected': 'false', 'aria-controls': 'ana-p-' + s.ad,
      onclick: () => sekmeSec(s.ad, true),
    });
    b.append(el('span', { sinif: 'ana-sekme-simge', html: s.simge }), el('span', { sinif: 'ana-sekme-ad', metin: s.etiket }));
    dugmeler[s.ad] = b;
    cubuk.append(b);
  }
  panelNesne.biz = bizKur(ortam);
  panelNesne.fotolar = fotolarKur(ortam);
  panelNesne.notlar = notlarKur(ortam);
  for (const s of SEKMELER) {
    const p = panelNesne[s.ad];
    p.el.id = 'ana-p-' + s.ad;
    p.el.classList.add('ana-panel');
    p.el.setAttribute('role', 'tabpanel');
    p.el.hidden = true;
    paneller.append(p.el);
  }

  // gorunurluk: #ana gizlenince (tekrar izle) zamanlayicilar durur
  const gorunur = () => !kok.hidden && document.visibilityState === 'visible';
  let sonGorunur = null;
  const bildir = () => {
    const g = gorunur();
    if (g === sonGorunur) return;
    sonGorunur = g;
    for (const s of SEKMELER) panelNesne[s.ad].gorunurluk?.(g && aktif === s.ad, g);
  };
  new MutationObserver(bildir).observe(kok, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', bildir);

  return { dugmeler, panelNesne, bildir, gorunur, sifirla: () => { sonGorunur = null; } };
}

function sekmeSec(ad, dokunus = false) {
  if (!ui || !ui.panelNesne[ad]) return;
  const eski = aktif;
  if (eski === ad) {
    if (dokunus) ui.panelNesne[ad].en_ust?.();
    return;
  }
  aktif = ad;
  for (const s of SEKMELER) {
    const secili = s.ad === ad;
    ui.dugmeler[s.ad].setAttribute('aria-selected', String(secili));
    ui.dugmeler[s.ad].classList.toggle('ana-sekme-aktif', secili);
    const p = ui.panelNesne[s.ad];
    if (secili) {
      p.el.hidden = false;
      p.el.classList.remove('ana-panel-gel');
      void p.el.offsetWidth;
      p.el.classList.add('ana-panel-gel');
    } else {
      p.el.hidden = true;
    }
  }
  const hash = ad === 'biz' ? '' : '#' + ad;
  if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  ui.sifirla();
  ui.bildir();
}
