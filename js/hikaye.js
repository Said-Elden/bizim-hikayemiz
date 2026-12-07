// hikaye.js - Ajan 2. Hikaye motoru: `kilit-acildi` olayini dinler, bolumleri sirayla #hikaye icine cizer.
// Ileri: ekranin sag yarisina dokunma, sola/yukari kaydirma. Geri: sol yarisina dokunma, saga/asagi kaydirma.
import { sesHazirla, sarkiCal, sarkiHazirla, sarkiDurdur } from './ses.js';
import { efektHazirla } from './efektler.js';
import { olustur as acilis } from './sahneler/acilis.js';
import { olustur as zamanCizelgesi } from './sahneler/zaman-cizelgesi.js';
import { olustur as fotoYigini } from './sahneler/foto-yigini.js';
import { olustur as polaroidDuvar } from './sahneler/polaroid-duvar.js';
import { olustur as tekFotoBuyuk } from './sahneler/tek-foto-buyuk.js';
import { olustur as lakapYagmuru } from './sahneler/lakap-yagmuru.js';
import { olustur as mektup } from './sahneler/mektup.js';
import { olustur as final } from './sahneler/final.js';

const SAHNELER = {
  'acilis': acilis,
  'zaman-cizelgesi': zamanCizelgesi,
  'foto-yigini': fotoYigini,
  'polaroid-duvar': polaroidDuvar,
  'tek-foto-buyuk': tekFotoBuyuk,
  'lakap-yagmuru': lakapYagmuru,
  'mektup': mektup,
  'final': final,
};

const GECIS_MS = 1100;

const IZLENDI = 'hikaye-izlendi';
let detay = null;   // kilit-acildi detail'i (hikaye-baslat icin saklanir)
let motor = null;   // baslat() kurunca: { bastan(), ayril() }
let kuruluyor = null;

function izlendiMi() { try { return localStorage.getItem(IZLENDI) === '1'; } catch { return false; } }
function anaGizle() { const a = document.getElementById('ana'); if (a) a.hidden = true; }

function kilitAcildi(d) {
  if (detay) return;
  detay = d || {};
  if (izlendiMi()) {
    // hikaye daha once izlendi: hikaye ve ses baslamaz, dogrudan ana ekran
    const kok = document.getElementById('hikaye');
    if (kok) kok.hidden = true;
    document.dispatchEvent(new CustomEvent('ana-ekran-ac'));
    return;
  }
  kuruluyor = baslat(detay).catch((h) => console.error('[hikaye] baslatilamadi', h));
}

document.addEventListener('kilit-acildi', (e) => kilitAcildi(e.detail));
// Olay bu modul yuklenmeden yayildiysa kilit.js'in biraktigi yedekten basla
if (window.kilitDetay) kilitAcildi(window.kilitDetay);

// Ana ekrandan "tekrar izle": #ana gizlenir, hikaye bastan (sarkilarla) oynar
document.addEventListener('hikaye-baslat', async () => {
  if (!detay) return;
  anaGizle();
  const kok = document.getElementById('hikaye');
  if (kok) kok.hidden = false;
  if (!motor && !kuruluyor) kuruluyor = baslat(detay).catch((h) => console.error('[hikaye] baslatilamadi', h));
  else if (motor) motor.bastan();
});

async function baslat({ manifest, dosyaAl, sesBaglami }) {
  const kok = document.getElementById('hikaye');
  if (!kok) return;
  kok.classList.add('hk-kok');
  kok.textContent = '';
  const bolumler = (manifest?.hikaye?.bolumler || []).filter(Boolean);
  const N = bolumler.length;

  // --- iskelet ---
  const sahneKap = document.createElement('div');
  sahneKap.className = 'hk-sahneler';
  kok.appendChild(sahneKap);
  const efekt = efektHazirla(kok);

  const ilerleme = document.createElement('div');
  ilerleme.className = 'hk-ilerleme';
  ilerleme.setAttribute('aria-hidden', 'true');
  const dolgular = bolumler.map(() => {
    const p = document.createElement('span');
    p.className = 'hk-ilerleme-p';
    const d = document.createElement('i');
    p.appendChild(d);
    ilerleme.appendChild(p);
    return d;
  });
  kok.appendChild(ilerleme);

  const ipucu = document.createElement('div');
  ipucu.className = 'hk-ipucu';
  ipucu.setAttribute('aria-hidden', 'true');
  ipucu.innerHTML = '<span>devam</span><svg viewBox="0 0 24 24" width="16" height="16"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  kok.appendChild(ipucu);

  // ilk acilista bir kez: sol yarisi geri, sag yarisi ileri
  const yon = document.createElement('div');
  yon.className = 'hk-yon';
  yon.setAttribute('aria-hidden', 'true');
  yon.innerHTML = '<div class="hk-yon-y hk-yon-sol"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M14.5 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>sol: geri</span></div><div class="hk-yon-y hk-yon-sag"><span>sağ: ileri</span><svg viewBox="0 0 24 24" width="22" height="22"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
  kok.appendChild(yon);
  let yonGosterildi = false;
  function yonGoster() {
    if (yonGosterildi) return;
    yonGosterildi = true;
    yon.classList.add('hk-yon-gorunur');
    setTimeout(() => yon.classList.remove('hk-yon-gorunur'), 4200);
  }

  const yukleniyor = document.createElement('div');
  yukleniyor.className = 'hk-yukleniyor';
  yukleniyor.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 20.3C7 16.7 3.2 13.6 3.2 9.3 3.2 6.6 5.3 4.6 7.8 4.6c1.7 0 3.2 1 4.2 2.4 1-1.4 2.5-2.4 4.2-2.4 2.5 0 4.6 2 4.6 4.7 0 4.3-3.8 7.4-8.8 11z" fill="currentColor"/></svg>';
  kok.appendChild(yukleniyor);

  sesHazirla(sesBaglami, manifest, dosyaAl, kok);

  // --- fotograflar: cozulmus blob URL + decode, onbellekli ---
  const fotoSoz = new Map();
  function fotoYukle(id) {
    if (!fotoSoz.has(id)) {
      const soz = (async () => {
        const m = manifest?.fotolar?.[id];
        if (!m) return null;
        const url = await dosyaAl(m.dosya);
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        try { await img.decode(); } catch { /* yine de dene */ }
        return { id, url, en: m.en || img.naturalWidth || 3, boy: m.boy || img.naturalHeight || 4 };
      })().catch((h) => {
        console.warn('[hikaye] foto yuklenemedi', id, h && h.message);
        if (fotoSoz.get(id) === soz) fotoSoz.delete(id); // sonra yeniden denensin
        return null;
      });
      fotoSoz.set(id, soz);
    }
    return fotoSoz.get(id);
  }
  const fotoIdleri = (b) => (b?.ogeler || []).filter((o) => o && o.tip === 'foto' && o.foto).map((o) => o.foto);
  const etkinSarki = (i) => { for (let k = i; k >= 0; k--) if (bolumler[k]?.sarki && manifest?.sarkilar?.[bolumler[k].sarki]) return bolumler[k].sarki; return null; };
  function onYukle(i) {
    const b = bolumler[i];
    if (!b) return;
    fotoIdleri(b).forEach(fotoYukle);
    sarkiHazirla(b.sarki);
  }

  // --- durum ---
  let aktif = null;
  let sira = -1;
  let gecisVar = false;
  let ipucuZaman = 0;

  function ipucuGoster(v) {
    clearTimeout(ipucuZaman);
    if (!v) { ipucu.classList.remove('hk-ipucu-gorunur'); return; }
    if (sira >= N - 1) return;
    ipucuZaman = setTimeout(() => {
      if (!yonGosterildi) yonGoster();
      else ipucu.classList.add('hk-ipucu-gorunur');
    }, 1600);
  }

  function ilerlemeGuncelle(i) {
    dolgular.forEach((d, k) => d.classList.toggle('hk-dolu', k <= i));
  }

  async function git(i, yon) {
    if (gecisVar || i < 0 || i >= N) return;
    gecisVar = true;
    ipucuGoster(false);
    const bolum = bolumler[i];
    sarkiCal(etkinSarki(i));

    // bu bolumun fotograflarini hazirla. iPhone uzun sarki cozerken foto 3 sn'yi asabiliyor;
    // tek fotolu sahnelerde (Bir gun, final) foto eksik kalmasin diye 12 sn'ye kadar beklenir.
    const yukTimer = setTimeout(() => yukleniyor.classList.add('hk-yukleniyor-gorunur'), 450);
    const ids = fotoIdleri(bolum);
    await Promise.race([Promise.all(ids.map(fotoYukle)), new Promise((r) => setTimeout(r, 12000))]);
    clearTimeout(yukTimer);
    yukleniyor.classList.remove('hk-yukleniyor-gorunur');
    const fotolar = new Map();
    for (const id of ids) fotolar.set(id, await Promise.race([fotoYukle(id), Promise.resolve(null)]));

    const ctx = {
      bolum, sira: i, toplam: N, manifest, efekt,
      mektup: manifest?.mektup || '',
      en: kok.clientWidth || window.innerWidth,
      boy: kok.clientHeight || window.innerHeight,
      foto: (id) => fotolar.get(id) || null,
      bekliyor: (v) => { if (aktif === sahne) ipucuGoster(v); },
      bastan: () => git(0, -1),
      anaEkran: () => ayril(),
    };
    let sahne;
    const yap = SAHNELER[bolum.sahne] || fotoYigini;
    try { sahne = yap(bolum, ctx); } catch (h) {
      console.error('[hikaye] sahne kurulamadi, foto-yigini ile devam', bolum.id, h);
      sahne = fotoYigini(bolum, ctx);
    }

    const eski = aktif;
    aktif = sahne;
    sira = i;
    ilerlemeGuncelle(i);
    efekt.ortam(bolum.duygu === 'komik' || ['final', 'mektup', 'lakap-yagmuru'].includes(bolum.sahne) ? null : 'isik');
    if (bolum.sahne !== 'final') efekt.yagmuruDurdur();

    sahne.el.style.zIndex = '2';
    sahneKap.appendChild(sahne.el);
    if (eski) {
      eski.bitir?.();
      eski.el.style.zIndex = '1';
      eski.el.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${yon > 0 ? -5 : 5}%) scale(.97)` }],
        { duration: GECIS_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    }
    sahne.el.animate(
      [{ opacity: 0, transform: `translateY(${yon > 0 ? 6 : -6}%) scale(1.015)` }, { opacity: 1, transform: 'none' }],
      { duration: GECIS_MS + 200, delay: eski ? 250 : 0, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
    try { sahne.basla(); } catch (h) { console.error('[hikaye] sahne baslatilamadi', bolum.id, h); }

    setTimeout(() => {
      if (eski) eski.el.remove();
      sahne.el.style.zIndex = '';
      gecisVar = false;
    }, eski ? GECIS_MS + 150 : 500);
    onYukle(i + 1);
  }

  function ileri(olay) {
    if (gecisVar || !aktif) return;
    ipucuGoster(false);
    let tuketti = false;
    try { tuketti = aktif.ileri?.(olay); } catch (h) { console.error(h); }
    if (tuketti) return;
    if (sira < N - 1) git(sira + 1, 1);
  }
  function geri() {
    if (gecisVar || !aktif) return;
    let tuketti = false;
    try { tuketti = aktif.geri?.(); } catch (h) { console.error(h); }
    if (tuketti) return;
    if (sira > 0) git(sira - 1, -1);
  }

  // --- dokunma ve kaydirma ---
  let bas = null;
  kok.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    bas = { x: e.clientX, y: e.clientY, t: performance.now(), hedef: e.target };
  });
  kok.addEventListener('pointercancel', () => { bas = null; });
  // mektup gibi kayan alanlarda: kaydirmayi durdurmak icin yapilan dokunus gezinme sayilmasin
  let sonKaydirma = 0;
  kok.addEventListener('scroll', () => { sonKaydirma = performance.now(); }, { capture: true, passive: true });
  kok.addEventListener('pointerup', (e) => {
    if (!bas || !e.isPrimary) return;
    const b = bas; bas = null;
    if (e.target.closest && e.target.closest('button, a, .hk-ses')) return;
    const dx = e.clientX - b.x, dy = e.clientY - b.y, dt = performance.now() - b.t;
    const kaydirAlan = b.hedef.closest && b.hedef.closest('[data-kaydir]');
    if (Math.abs(dy) > 48 && Math.abs(dy) > Math.abs(dx) * 1.2 && dt < 900) {
      if (kaydirAlan) return; // mektup gibi kayan alanlarda dikey kaydirma metni kaydirir
      if (dy < 0) ileri(); else geri();
      return;
    }
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5 && dt < 900) {
      if (dx < 0) ileri(); else geri();
      return;
    }
    if (Math.hypot(dx, dy) < 12 && dt < 600) {
      if (kaydirAlan && performance.now() - sonKaydirma < 400) return;
      yon.classList.remove('hk-yon-gorunur');
      const r = kok.getBoundingClientRect();
      if (e.clientX - r.left < r.width / 2) { geri(); return; }
      if (!gecisVar && aktif?.dokun) {
        let tuketti = false;
        try { tuketti = aktif.dokun(e); } catch (h) { console.error(h); }
        if (tuketti) return;
      }
      ileri(e);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (kok.hidden) return;
    if (['ArrowRight', 'ArrowDown', ' ', 'Enter', 'PageDown'].includes(e.key)) { e.preventDefault(); ileri(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); geri(); }
  });

  // final'den ana ekrana: bayragi koy, sesi ve sahneyi durdur, #hikaye'yi gizle
  function ayril() {
    try { localStorage.setItem(IZLENDI, '1'); } catch {}
    ipucuGoster(false);
    sarkiDurdur();
    efekt.yagmuruDurdur();
    efekt.ortam(null);
    if (aktif) { try { aktif.bitir?.(); } catch {} aktif.el.remove(); aktif = null; }
    sira = -1;
    gecisVar = false;
    kok.hidden = true;
    document.dispatchEvent(new CustomEvent('ana-ekran-ac'));
  }
  motor = {
    bastan() {
      kok.hidden = false;
      if (aktif) { try { aktif.bitir?.(); } catch {} aktif.el.remove(); aktif = null; }
      gecisVar = false;
      sira = -1;
      if (N) git(0, 1);
    },
    ayril,
  };

  // --- baslangic: #kilit cikisini bitirip #hikaye gorunur olunca ilk bolum ---
  onYukle(0);
  await gorunurBekle(kok);
  if (!N) {
    const bos = document.createElement('p');
    bos.className = 'hk-bos';
    bos.textContent = 'Hikaye bulunamadı.';
    sahneKap.appendChild(bos);
    return;
  }
  let ilk = 0;
  const ist = Number(new URLSearchParams(location.search).get('bolum'));
  if (/gelistirme/.test(location.pathname) && ist > 0) ilk = Math.min(N - 1, ist - 1);
  git(ilk, 1);
}

function gorunurBekle(kok) {
  return new Promise((coz) => {
    // #hikaye gorunur olunca, #kilit'in cikis animasyonu bitene kadar (en fazla ~1.4 sn) bekle
    const kilitGitsin = () => new Promise((r) => {
      const t0 = performance.now();
      const bak = () => (!document.getElementById('kilit') || performance.now() - t0 > 1400) ? r() : setTimeout(bak, 100);
      bak();
    });
    const tamam = () => { gozlemci.disconnect(); clearTimeout(zaman); kilitGitsin().then(() => requestAnimationFrame(() => coz())); };
    const kontrol = () => { if (!kok.hidden) tamam(); };
    const gozlemci = new MutationObserver(kontrol);
    gozlemci.observe(kok, { attributes: true, attributeFilter: ['hidden'] });
    // Ajan 1 bir sebeple gorunur yapmazsa 4 sn sonra kendimiz aciyoruz
    const zaman = setTimeout(() => { kok.hidden = false; tamam(); }, 4000);
    kontrol();
  });
}
