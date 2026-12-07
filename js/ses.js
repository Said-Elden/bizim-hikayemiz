// ses.js - Ajan 2. Bolum sarkilari: Web Audio ile cozer, dongude calar, degisince 2 sn capraz gecis.
// Sarki manifest'te yoksa ya da cozulemezse sessizce onceki devam eder.

const GECIS = 2; // sn
const ANAHTAR = 'hk-sessiz';

let bag = null;
let manifest = null;
let dosyaAl = null;
let ana = null;
let sessiz = false;
let simdiki = null; // { id, kazanc, kaynaklar:Set, zamanlayici }
let istekNo = 0;
let dugme = null;
const tamponlar = new Map();

const IKON_ACIK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z" fill="currentColor"/><path class="hk-ses-dalga" d="M15.3 9.2a4 4 0 0 1 0 5.6M17.9 6.7a7.6 7.6 0 0 1 0 10.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const IKON_KAPALI = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z" fill="currentColor"/><path d="M15.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

function dugmeGuncelle() {
  if (!dugme) return;
  dugme.innerHTML = sessiz ? IKON_KAPALI : IKON_ACIK;
  dugme.setAttribute('aria-label', sessiz ? 'Sesi aç' : 'Sesi kapat');
  dugme.classList.toggle('hk-ses-kapali', sessiz);
}

function devamEttir() {
  if (bag && bag.state !== 'running' && !document.hidden) bag.resume().catch(() => {});
}

export function sesHazirla(sesBaglami, man, dosyaAlFn, kap = document.body) {
  manifest = man || {};
  dosyaAl = dosyaAlFn;
  bag = sesBaglami || null;
  if (!bag) {
    try { bag = new (window.AudioContext || window.webkitAudioContext)(); } catch { bag = null; }
  }
  try { sessiz = localStorage.getItem(ANAHTAR) === '1'; } catch { sessiz = false; }

  if (bag) {
    ana = bag.createGain();
    ana.gain.value = sessiz ? 0 : 1;
    ana.connect(bag.destination);
  }

  dugme = document.createElement('button');
  dugme.type = 'button';
  dugme.className = 'hk-ses';
  dugme.hidden = true; // ilk sarki gercekten baslayinca gorunur
  dugme.addEventListener('click', (e) => { e.stopPropagation(); sessizAc(!sessiz); });
  dugmeGuncelle();
  kap.appendChild(dugme);

  // iOS: arka plana gidip gelince ya da kesintide baglam askiya alinir; ilk dokunusta geri ac.
  document.addEventListener('visibilitychange', () => {
    if (!bag) return;
    if (document.hidden) bag.suspend().catch(() => {});
    else devamEttir();
  });
  document.addEventListener('pointerdown', devamEttir, { passive: true });
  document.addEventListener('touchend', devamEttir, { passive: true });
}

function tamponAl(id) {
  if (tamponlar.has(id)) return tamponlar.get(id);
  const soz = (async () => {
    const s = manifest?.sarkilar?.[id];
    if (!s || !bag || !dosyaAl) return null;
    const url = await dosyaAl(s.dosya);
    const yanit = await fetch(url);
    if (!yanit.ok) throw new Error('sarki alinamadi');
    const veri = await yanit.arrayBuffer();
    return await new Promise((coz, red) => {
      // eski Safari icin geri cagirma bicimi de desteklenir
      const p = bag.decodeAudioData(veri, coz, red);
      if (p && p.then) p.then(coz, red);
    });
  })().catch((h) => {
    console.warn('[ses] sarki atlandi:', id, h && h.message);
    if (tamponlar.get(id) === soz) tamponlar.delete(id); // sonra yeniden denensin
    return null;
  });
  tamponlar.set(id, soz);
  return soz;
}

// Bellek: cozulmus sarki ~0.4 MB/sn (48 kHz stereo). Hepsini tutmak iPhone'da ~300 MB eder ve
// Safari sonraki sarki/fotograflari sessizce cozemez. Sadece calan + siradaki tutulur.
const istenen = new Set();
function bellekTemizle(tut) {
  for (const id of [...tamponlar.keys()]) if (!tut.has(id)) tamponlar.delete(id);
}

/** Sarkiyi onceden indirip cozer (sessizce). */
export function sarkiHazirla(id) {
  if (!id || !manifest?.sarkilar?.[id]) return;
  istenen.add(id);
  tamponAl(id);
}

function parcaBaslat(id, tampon) {
  const kazanc = bag.createGain();
  const simdi = bag.currentTime;
  kazanc.gain.setValueAtTime(0.0001, simdi);
  kazanc.gain.linearRampToValueAtTime(1, simdi + GECIS);
  kazanc.connect(ana);

  const parca = { id, kazanc, kaynaklar: new Set(), zamanlayici: 0 };
  // Kesitlerin basi/sonu zaten fade'li: bir sonraki tekrar, oncekinin sonuyla hafif ust uste biner.
  const ust = Math.min(1.2, tampon.duration * 0.12);
  const adim = Math.max(0.5, tampon.duration - ust);
  let sonraki = simdi + 0.05;
  const planla = () => {
    let koruma = 0;
    while (sonraki < bag.currentTime + 3 && koruma++ < 8) {
      const k = bag.createBufferSource();
      k.buffer = tampon;
      k.connect(kazanc);
      k.start(Math.max(sonraki, bag.currentTime));
      parca.kaynaklar.add(k);
      k.onended = () => parca.kaynaklar.delete(k);
      sonraki += adim;
    }
    if (sonraki < bag.currentTime) sonraki = bag.currentTime + 0.05;
  };
  planla();
  parca.zamanlayici = setInterval(planla, 1000);
  return parca;
}

function parcaSondur(parca) {
  clearInterval(parca.zamanlayici);
  const simdi = bag.currentTime;
  const g = parca.kazanc.gain;
  g.cancelScheduledValues(simdi);
  g.setValueAtTime(Math.max(0.0001, g.value), simdi);
  g.linearRampToValueAtTime(0.0001, simdi + GECIS);
  setTimeout(() => {
    for (const k of parca.kaynaklar) { try { k.stop(); } catch {} }
    parca.kaynaklar.clear();
    try { parca.kazanc.disconnect(); } catch {}
  }, GECIS * 1000 + 200);
}

/** id null ise ya da sarki yoksa hicbir sey degismez (onceki sarki devam eder). */
export async function sarkiCal(id) {
  if (!bag || !id) return;
  if (simdiki && simdiki.id === id) return;
  if (!manifest?.sarkilar?.[id]) return;
  const no = ++istekNo;
  const tampon = await tamponAl(id);
  if (!tampon || no !== istekNo) return;
  if (simdiki && simdiki.id === id) return;
  devamEttir();
  const eski = simdiki;
  simdiki = parcaBaslat(id, tampon);
  if (eski) parcaSondur(eski);
  if (dugme) dugme.hidden = false;
  bellekTemizle(new Set([id, ...istenen]));
  istenen.clear();
}

/** Calan sarkiyi yumusakca sondurur (ana ekrana gecerken). Sonraki sarkiCal bastan baslatir. */
export function sarkiDurdur() {
  istekNo++;
  if (bag && simdiki) parcaSondur(simdiki);
  simdiki = null;
  istenen.clear();
  bellekTemizle(new Set());
}

/** true -> sessiz, false -> sesli. */
export function sessizAc(deger) {
  sessiz = !!deger;
  try { localStorage.setItem(ANAHTAR, sessiz ? '1' : '0'); } catch {}
  if (bag && ana) {
    const simdi = bag.currentTime;
    ana.gain.cancelScheduledValues(simdi);
    ana.gain.setValueAtTime(Math.max(0.0001, ana.gain.value), simdi);
    ana.gain.linearRampToValueAtTime(sessiz ? 0.0001 : 1, simdi + 0.45);
  }
  dugmeGuncelle();
}
