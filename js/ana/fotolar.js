// fotolar.js - Ajan B. "Fotoğraflar" sekmesi: izgara (kucuk onizlemeler) + tam ekran kaydirmali gezinti.
import { el, SIMGE } from './yardimci.js';

// Manifest'teki fotolar, hikayedeki sirayla; not/konum hikayeden.
export function fotoListesi(manifest) {
  const fotolar = manifest?.fotolar || {};
  const sira = [];
  const bilgi = new Map();
  (function gez(d) {
    if (typeof d === 'string') { if (fotolar[d] && !bilgi.has(d)) { bilgi.set(d, {}); sira.push(d); } return; }
    if (Array.isArray(d)) return d.forEach(gez);
    if (d && typeof d === 'object') {
      if (typeof d.foto === 'string' && fotolar[d.foto]) {
        if (!bilgi.has(d.foto)) { bilgi.set(d.foto, {}); sira.push(d.foto); }
        const b = bilgi.get(d.foto);
        if (d.not && !b.not) b.not = d.not;
        if (d.konum && !b.konum) b.konum = d.konum;
      }
      Object.values(d).forEach(gez);
    }
  })(manifest?.hikaye);
  for (const id of Object.keys(fotolar).sort()) if (!bilgi.has(id)) { bilgi.set(id, {}); sira.push(id); }
  return sira.map((id) => ({ id, ...fotolar[id], ...bilgi.get(id) }));
}

// Tam boy fotodan ~420px kucuk onizleme (bellek: izgarada 1600px resimler cozulmesin)
async function onizlemeYap(url) {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  await img.decode();
  const k = Math.min(1, 420 / Math.min(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  img.src = '';
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.84));
  c.width = c.height = 0;
  return blob ? URL.createObjectURL(blob) : url;
}

export function fotolarKur(ortam) {
  const liste = fotoListesi(ortam.manifest);
  const p = el('section', { sinif: 'fotolar', 'aria-label': 'Fotoğraflar' });
  const kaydir = el('div', { sinif: 'ana-kaydir' });
  p.append(kaydir);
  kaydir.append(el('header', { sinif: 'ana-baslik' },
    el('p', { sinif: 'ana-ust-etiket', metin: `${liste.length} anı` }),
    el('h1', { metin: 'Fotoğraflarımız' })));

  const izgara = el('div', { sinif: 'foto-izgara' });
  kaydir.append(izgara);
  if (!liste.length) izgara.append(el('p', { sinif: 'ana-bos', metin: 'Burada henüz fotoğraf yok.' }));

  // --- onizleme kuyrugu (en fazla 2 ayni anda) ---
  const onizlemeler = new Map();
  const kuyruk = [];
  let calisan = 0;
  function sirala(i, img, kutu) {
    kuyruk.push({ i, img, kutu });
    isle();
  }
  function isle() {
    while (calisan < 2 && kuyruk.length) {
      const { i, img, kutu } = kuyruk.shift();
      calisan++;
      (async () => {
        const f = liste[i];
        let u = onizlemeler.get(f.id);
        if (!u) { u = await onizlemeYap(await ortam.dosyaAl(f.dosya)); onizlemeler.set(f.id, u); }
        img.src = u;
        await img.decode().catch(() => {});
        kutu.classList.add('yuklendi');
      })().catch((h) => { kutu.classList.add('hatali'); console.warn('[ana] onizleme', h?.message); })
        .finally(() => { calisan--; isle(); });
    }
  }
  const gozcu = 'IntersectionObserver' in window ? new IntersectionObserver((girdiler) => {
    for (const g of girdiler) {
      if (!g.isIntersecting) continue;
      gozcu.unobserve(g.target);
      const i = Number(g.target.dataset.i);
      sirala(i, g.target.querySelector('img'), g.target);
    }
  }, { root: kaydir, rootMargin: '300px 0px' }) : null;

  liste.forEach((f, i) => {
    const img = el('img', { alt: f.not || `Fotoğraf ${i + 1}`, decoding: 'async' });
    const kutu = el('button', { type: 'button', sinif: 'foto-kutu', 'data-i': i, 'aria-label': `Fotoğraf ${i + 1}`, onclick: () => gezintiAc(i) }, img);
    kutu.style.setProperty('--gecikme', `${Math.min(i, 14) * 35}ms`);
    izgara.append(kutu);
    if (gozcu) gozcu.observe(kutu); else sirala(i, img, kutu);
  });

  // --- tam ekran gezinti ---
  const serit = el('div', { sinif: 'gez-serit' });
  const sayac = el('span', { sinif: 'gez-sayac' });
  const altyazi = el('div', { sinif: 'gez-alt' });
  const kapat = el('button', { type: 'button', sinif: 'gez-kapat', 'aria-label': 'Kapat', html: SIMGE.kapat, onclick: () => gezintiKapat() });
  const gez = el('div', { sinif: 'gez', role: 'dialog', 'aria-label': 'Fotoğraf', hidden: true },
    el('div', { sinif: 'gez-perde' }), serit, el('div', { sinif: 'gez-ust' }, sayac, kapat), altyazi);
  ortam.kok.append(gez);

  const slaytlar = liste.map((f) => {
    const img = el('img', { alt: f.not || '', decoding: 'async', draggable: 'false' });
    const s = el('div', { sinif: 'gez-slayt' }, img);
    return { s, img, f, yuklu: false };
  });
  serit.append(...slaytlar.map((x) => x.s));

  let simdiki = -1;
  async function yukle(i) {
    const x = slaytlar[i];
    if (!x || x.yuklu) return;
    x.yuklu = true;
    try {
      const u = await ortam.dosyaAl(x.f.dosya);
      if (x.yuklu) { x.img.src = u; x.img.decode().then(() => x.s.classList.add('yuklendi'), () => x.s.classList.add('yuklendi')); }
    } catch { x.yuklu = false; }
  }
  function bosalt(uzak) {
    slaytlar.forEach((x, i) => {
      if (Math.abs(i - uzak) > 2 && x.yuklu) { x.yuklu = false; x.img.removeAttribute('src'); x.s.classList.remove('yuklendi'); }
    });
  }
  function konumGuncelle() {
    const w = serit.clientWidth || 1;
    const i = Math.max(0, Math.min(liste.length - 1, Math.round(serit.scrollLeft / w)));
    if (i === simdiki) return;
    simdiki = i;
    sayac.textContent = `${i + 1} / ${liste.length}`;
    const f = liste[i];
    altyazi.textContent = '';
    if (f.not) altyazi.append(el('p', { sinif: 'gez-not', metin: f.not }));
    if (f.konum) altyazi.append(el('p', { sinif: 'gez-konum', metin: f.konum }));
    yukle(i); yukle(i + 1); yukle(i - 1);
    bosalt(i);
  }
  let kaydirZaman = 0;
  serit.addEventListener('scroll', () => {
    clearTimeout(kaydirZaman);
    kaydirZaman = setTimeout(konumGuncelle, 60);
  }, { passive: true });

  // asagi cekerek kapatma
  let cek = null;
  serit.addEventListener('pointerdown', (e) => { if (e.isPrimary) cek = { x: e.clientX, y: e.clientY, dikey: null }; });
  serit.addEventListener('pointermove', (e) => {
    if (!cek || !e.isPrimary) return;
    const dx = e.clientX - cek.x, dy = e.clientY - cek.y;
    if (cek.dikey === null && Math.hypot(dx, dy) > 10) cek.dikey = Math.abs(dy) > Math.abs(dx) * 1.3;
    if (!cek.dikey) return;
    const y = Math.max(0, dy);
    const x = slaytlar[simdiki];
    if (x) x.img.style.transform = `translateY(${y}px) scale(${1 - Math.min(y, 400) / 2000})`;
    gez.style.setProperty('--perde', String(1 - Math.min(y, 300) / 400));
  });
  const birak = (e) => {
    if (!cek) return;
    const dy = e.clientY - cek.y;
    const dikey = cek.dikey;
    cek = null;
    const x = slaytlar[simdiki];
    if (dikey && dy > 110) { gezintiKapat(); return; }
    if (x) { x.img.style.transition = 'transform .3s var(--yumusak)'; x.img.style.transform = ''; setTimeout(() => (x.img.style.transition = ''), 320); }
    gez.style.removeProperty('--perde');
  };
  serit.addEventListener('pointerup', birak);
  serit.addEventListener('pointercancel', birak);
  // dokununca ust/alt bilgiyi gizle-goster
  serit.addEventListener('click', () => gez.classList.toggle('gez-sade'));
  document.addEventListener('keydown', (e) => {
    if (gez.hidden) return;
    if (e.key === 'Escape') gezintiKapat();
    else if (e.key === 'ArrowRight') serit.scrollBy({ left: serit.clientWidth, behavior: 'smooth' });
    else if (e.key === 'ArrowLeft') serit.scrollBy({ left: -serit.clientWidth, behavior: 'smooth' });
  });

  function gezintiAc(i) {
    if (!liste.length) return;
    gez.hidden = false;
    gez.classList.remove('gez-sade', 'gez-cikis');
    gez.style.removeProperty('--perde');
    simdiki = -1;
    serit.scrollLeft = i * serit.clientWidth;
    konumGuncelle();
    gez.classList.add('gez-giris');
    setTimeout(() => gez.classList.remove('gez-giris'), 450);
    kapat.focus({ preventScroll: true });
  }
  function gezintiKapat() {
    if (gez.hidden || gez.classList.contains('gez-cikis')) return;
    gez.classList.add('gez-cikis');
    setTimeout(() => {
      gez.hidden = true;
      gez.classList.remove('gez-cikis');
      gez.style.removeProperty('--perde');
      for (const x of slaytlar) x.img.style.transform = '';
      bosalt(-99);
    }, 260);
  }
  ortam.fotoGoster = (id) => { const i = liste.findIndex((f) => f.id === id); if (i >= 0) gezintiAc(i); };

  return {
    el: p,
    gorunurluk() { if (ortam.kok.hidden && !gez.hidden) gezintiKapat(); },
    en_ust() { kaydir.scrollTo({ top: 0, behavior: 'smooth' }); },
  };
}
