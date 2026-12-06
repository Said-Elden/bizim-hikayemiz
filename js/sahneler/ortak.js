// sahneler/ortak.js - Ajan 2. Sahnelerin paylastigi yardimcilar.

export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

export const rastgele = (a, b) => a + Math.random() * (b - a);

export function h(etiket, sinif, metin) {
  const e = document.createElement(etiket);
  if (sinif) e.className = sinif;
  if (metin != null) e.textContent = metin;
  return e;
}

/** Iptal edilebilir zamanlayici. bekle() sozleri iptal edilince hic cozulmez (async akis sessizce durur).
 *  simdi() bekleyen butun beklemeleri hemen cozer (dokununca hizlandirma). */
export class Zaman {
  constructor() { this.ts = new Set(); this.ivs = new Set(); this.bekleyen = new Set(); this.olu = false; }
  bekle(ms) {
    return new Promise((coz) => {
      if (this.olu) return;
      const k = { coz };
      k.t = setTimeout(() => { this.ts.delete(k.t); this.bekleyen.delete(k); if (!this.olu) coz(); }, ms);
      this.ts.add(k.t);
      this.bekleyen.add(k);
    });
  }
  simdi() {
    const b = [...this.bekleyen];
    this.bekleyen.clear();
    for (const k of b) { clearTimeout(k.t); this.ts.delete(k.t); k.coz(); }
    return b.length > 0;
  }
  get bekliyor() { return this.bekleyen.size > 0; }
  sonra(ms, fn) {
    if (this.olu) return 0;
    const t = setTimeout(() => { this.ts.delete(t); if (!this.olu) fn(); }, ms);
    this.ts.add(t);
    return t;
  }
  aralik(ms, fn) { if (this.olu) return 0; const i = setInterval(fn, ms); this.ivs.add(i); return i; }
  iptal() {
    this.olu = true;
    for (const t of this.ts) clearTimeout(t);
    for (const i of this.ivs) clearInterval(i);
    this.ts.clear(); this.ivs.clear(); this.bekleyen.clear();
  }
}

export function tarihYaz(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  if (!m) return iso || '';
  return `${+m[3]} ${AYLAR[+m[2] - 1] || ''} ${m[1]}`;
}

/** Kelime kelime belirme. Donen sure: son kelimenin baslama ani (ms). */
export function kelimeler(metin, { baslangic = 0, aralik = 120, sinif = 'hk-k' } = {}) {
  const kap = h('span', 'hk-kelimeler');
  let g = baslangic;
  const parcalar = String(metin || '').split(/(\s+)/);
  for (const p of parcalar) {
    if (!p) continue;
    if (/^\s+$/.test(p)) { kap.appendChild(document.createTextNode(' ')); continue; }
    const s = h('span', sinif, p);
    s.style.setProperty('--g', `${Math.round(g)}ms`);
    kap.appendChild(s);
    g += aralik;
    if (/[.!?…]$/.test(p)) g += aralik * 3.2;
    else if (/[,;:]$/.test(p)) g += aralik * 1.4;
  }
  return { el: kap, sure: g };
}

/** Harf harf belirme (el yazisi basliklar icin; harfler satir ici kalir, baglantilari bozulmaz). */
export function harfler(metin, { baslangic = 0, aralik = 55 } = {}) {
  const kap = h('span', 'hk-harfler');
  kap.setAttribute('aria-label', metin);
  let g = baslangic;
  for (const kelime of String(metin || '').split(/(\s+)/)) {
    if (!kelime) continue;
    if (/^\s+$/.test(kelime)) { kap.appendChild(document.createTextNode(' ')); g += aralik; continue; }
    const kk = h('span', 'hk-harf-kelime');
    for (const harf of Array.from(kelime)) {
      const s = h('span', 'hk-h', harf);
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--g', `${Math.round(g)}ms`);
      kk.appendChild(s);
      g += aralik;
    }
    kap.appendChild(kk);
  }
  return { el: kap, sure: g };
}

/** Bir sahne icin temel iskelet: ust baslik alani + govde. */
export function iskelet(bolum, sahneAdi) {
  const el = h('section', `hk-bolum hk-s-${sahneAdi}`);
  el.dataset.duygu = bolum.duygu || '';
  const arka = h('div', 'hk-arka');
  const ust = h('header', 'hk-ust');
  if (bolum.baslik) ust.appendChild(h('h2', 'hk-ust-b', bolum.baslik));
  if (bolum.altbaslik) ust.appendChild(h('p', 'hk-ust-a', bolum.altbaslik));
  const govde = h('div', 'hk-govde');
  el.append(arka, ust, govde);
  return { el, arka, ust, govde };
}

/** Baslik once ekranin ortasinda buyuk belirir, sonra yukari suzulup ust basliga donusur. */
export async function baslikGirisi(sk, bolum, z, { bekleme = 1700 } = {}) {
  if (!bolum.baslik && !bolum.altbaslik) { sk.ust.classList.add('hk-gorunur'); return; }
  const giris = h('div', 'hk-giris hk-oynat');
  let sure = 0;
  if (bolum.baslik) {
    const b = h('h1', 'hk-giris-b');
    const hr = harfler(bolum.baslik, { baslangic: 200, aralik: 70 });
    b.appendChild(hr.el);
    giris.appendChild(b);
    sure = hr.sure + 500;
  }
  if (bolum.altbaslik) {
    const a = h('p', 'hk-giris-a');
    const kl = kelimeler(bolum.altbaslik, { baslangic: sure, aralik: 160 });
    a.appendChild(kl.el);
    giris.appendChild(a);
    sure = kl.sure + 700;
  }
  sk.el.appendChild(giris);
  sk.el.classList.add('hk-giriste');
  await z.bekle(sure + bekleme);
  giris.classList.add('hk-hemen');
  const cikis = giris.animate(
    [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-26vh) scale(.62)' }],
    { duration: 950, easing: 'cubic-bezier(.55,0,.35,1)', fill: 'forwards' });
  sk.ust.animate(
    [{ opacity: 0, transform: 'translateY(18vh) scale(1.5)' }, { opacity: 1, transform: 'none' }],
    { duration: 1050, delay: 150, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'backwards' });
  sk.ust.classList.add('hk-gorunur');
  sk.el.classList.remove('hk-giriste');
  cikis.onfinish = () => giris.remove();
  await z.bekle(650);
}

/** Fotografi verilen kutuya en/boy oranini bozmadan sigdirir. */
export function sigdir(f, maxW, maxH) {
  const o = f && f.en && f.boy ? f.en / f.boy : 0.75;
  let w = maxW, hh = w / o;
  if (hh > maxH) { hh = maxH; w = hh * o; }
  return { w: Math.round(w), h: Math.round(hh), o };
}

export function fotoImg(f) {
  const img = h('img', 'hk-foto-img');
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  if (f) { img.src = f.url; img.width = f.en; img.height = f.boy; }
  return img;
}

const PIN = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 21.5s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0c0 5.1-6.5 11.2-6.5 11.2z" fill="currentColor"/><circle cx="12" cy="10.2" r="2.3" fill="var(--gece)"/></svg>';
export function konumEl(konum) {
  const k = h('span', 'hk-konum');
  k.innerHTML = PIN;
  k.appendChild(document.createTextNode(konum));
  return k;
}

/** Canli sayac. sayilacak: true ise ilk acilista sifirdan hizla sayar. */
export function sayac(oge, z, { kucuk = false } = {}) {
  const kap = h('div', `hk-sayac${kucuk ? ' hk-sayac-kucuk' : ''}`);
  if (oge.metin) kap.appendChild(h('p', 'hk-sayac-baslik', oge.metin));
  const satir = h('div', 'hk-sayac-satir');
  const birimler = [['gun', 'gün'], ['saat', 'saat'], ['dk', 'dakika'], ['sn', 'saniye']];
  const sayilar = {};
  for (const [k, ad] of birimler) {
    const b = h('div', `hk-sayac-b hk-sayac-${k}`);
    const s = h('span', 'hk-sayac-s', '0');
    b.append(s, h('span', 'hk-sayac-e', ad));
    satir.appendChild(b);
    sayilar[k] = s;
  }
  kap.appendChild(satir);
  const t0 = Date.parse(oge.baslangic);
  const fark = () => {
    let s = Math.max(0, Math.floor(Math.abs(Date.now() - (isNaN(t0) ? Date.now() : t0)) / 1000));
    const gun = Math.floor(s / 86400); s -= gun * 86400;
    const saat = Math.floor(s / 3600); s -= saat * 3600;
    const dk = Math.floor(s / 60); s -= dk * 60;
    return { gun, saat, dk, sn: s };
  };
  let onceki = {};
  const yaz = (d, titret = true) => {
    for (const k of Object.keys(sayilar)) {
      const deger = k === 'gun' ? String(d[k]) : String(d[k]).padStart(2, '0');
      if (onceki[k] !== deger) {
        sayilar[k].textContent = deger;
        if (titret && onceki[k] !== undefined) {
          sayilar[k].classList.remove('hk-tik');
          void sayilar[k].offsetWidth;
          sayilar[k].classList.add('hk-tik');
        }
        onceki[k] = deger;
      }
    }
  };
  yaz({ gun: 0, saat: 0, dk: 0, sn: 0 }, false);
  let basladi = false;
  return {
    el: kap,
    /** Sifirdan hedefe hizla say, sonra canli devam et. */
    basla(sure = 2200) {
      if (basladi) return; basladi = true;
      const hedef = fark();
      const t = performance.now();
      const adim = (an) => {
        if (z.olu) return;
        const k = Math.min(1, (an - t) / sure);
        const e = 1 - Math.pow(1 - k, 3);
        if (k < 1) {
          yaz({ gun: Math.round(hedef.gun * e), saat: Math.round(hedef.saat * e), dk: Math.round(hedef.dk * e), sn: Math.round(hedef.sn * e) }, false);
          requestAnimationFrame(adim);
        } else {
          yaz(fark(), false);
          z.aralik(1000, () => yaz(fark()));
        }
      };
      requestAnimationFrame(adim);
    },
  };
}

/** Bir ogeyi genel bicimde olusturur (sahnenin ozel islemedigi tipler icin). */
export function ogeEl(oge, ctx, z, secenek = {}) {
  const { fotoMaxW = 300, fotoMaxH = 360 } = secenek;
  switch (oge.tip) {
    case 'yazi': {
      const p = h('p', 'hk-yazi');
      const k = kelimeler(oge.metin, { aralik: 110 });
      p.appendChild(k.el);
      return { el: p, sure: k.sure + 900 };
    }
    case 'tarih': {
      const d = h('div', 'hk-tarih');
      d.appendChild(h('div', 'hk-tarih-t', tarihYaz(oge.tarih)));
      let sure = 900;
      if (oge.metin) {
        const p = h('p', 'hk-tarih-m');
        const k = kelimeler(oge.metin, { baslangic: 500, aralik: 110 });
        p.appendChild(k.el);
        d.appendChild(p);
        sure = k.sure + 900;
      }
      return { el: d, sure };
    }
    case 'sayac': {
      const s = sayac(oge, z, { kucuk: true });
      return { el: s.el, sure: 2600, sayac: s };
    }
    case 'lakaplar': {
      const d = h('div', 'hk-lakap-liste');
      const liste = [...(oge.liste || []), ...(oge.son ? [oge.son] : [])];
      liste.forEach((l, i) => {
        const s = h('span', 'hk-lakap-cip', l);
        s.style.setProperty('--g', `${i * 140}ms`);
        d.appendChild(s);
      });
      return { el: d, sure: liste.length * 140 + 900 };
    }
    case 'mektup': {
      const p = h('p', 'hk-yazi hk-yazi-mektup');
      const ilk = String(ctx.mektup || '').split(/\n\s*\n/)[0] || '';
      const k = kelimeler(ilk.replace(/\*\*/g, ''), { aralik: 110 });
      p.appendChild(k.el);
      return { el: p, sure: k.sure + 900 };
    }
    case 'foto': {
      const f = ctx.foto(oge.foto);
      if (!f) return null;
      const kutu = h('figure', 'hk-foto');
      const { w, h: hh } = sigdir(f, fotoMaxW, fotoMaxH);
      const cer = h('div', 'hk-foto-cerceve');
      cer.style.width = `${w}px`; cer.style.height = `${hh}px`;
      cer.appendChild(fotoImg(f));
      kutu.appendChild(cer);
      if (oge.not || oge.konum) {
        const alt = h('figcaption', 'hk-foto-not');
        if (oge.not) { const k = kelimeler(oge.not, { baslangic: 700, aralik: 95 }); alt.appendChild(k.el); }
        if (oge.konum) alt.appendChild(konumEl(oge.konum));
        kutu.appendChild(alt);
      }
      return { el: kutu, sure: 3600 };
    }
    default:
      return null;
  }
}
