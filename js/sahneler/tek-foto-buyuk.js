// sahneler/tek-foto-buyuk.js - Ajan 2. Tek buyuk fotograf, yavas Ken Burns yakinlasmasi, altta yazilar.
// Fotograf kirpilmadan ortalanir; arkasini ayni fotografin bulanik, karartilmis hali doldurur.
import { h, Zaman, iskelet, harfler, kelimeler, sigdir, fotoImg, konumEl } from './ortak.js';

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'tek-foto-buyuk');
  sk.ust.remove();
  const W = ctx.en, H = ctx.boy;

  // ogeleri karelere ayir: her foto yeni kare baslatir, yazilar bulundugu kareye eklenir
  const kareler = [];
  let bekleyenYazi = [];
  for (const oge of bolum.ogeler || []) {
    if (oge.tip === 'foto') {
      const f = ctx.foto(oge.foto);
      if (!f) continue;
      kareler.push({ f, oge, yazilar: bekleyenYazi });
      bekleyenYazi = [];
    } else if (oge.metin) {
      if (kareler.length) kareler[kareler.length - 1].yazilar.push(oge.metin);
      else bekleyenYazi.push(oge.metin);
    }
  }
  if (!kareler.length) kareler.push({ f: null, oge: {}, yazilar: bekleyenYazi });
  else if (bekleyenYazi.length) kareler[kareler.length - 1].yazilar.push(...bekleyenYazi);

  const sahne = h('div', 'hk-tfb');
  sk.govde.appendChild(sahne);
  let sira = -1;
  let aktif = null;
  let belirmeBitis = 0;

  function kareKur(i) {
    const { f, oge, yazilar } = kareler[i];
    const kap = h('div', 'hk-tfb-kare');
    if (f) {
      const arka = h('div', 'hk-tfb-arka');
      arka.appendChild(fotoImg(f));
      const { w, h: hh } = sigdir(f, W, H);
      const on = h('div', 'hk-tfb-on');
      on.style.width = `${w}px`; on.style.height = `${hh}px`;
      const img = fotoImg(f);
      img.classList.add('hk-kb');
      img.style.setProperty('--kbx', `${(i % 2 ? -1 : 1) * 1.6}%`);
      img.style.setProperty('--kby', `${(i % 3 ? -1 : 0.6) * 1.2}%`);
      on.appendChild(img);
      kap.append(arka, on);
    }
    const golge = h('div', 'hk-tfb-golge');
    const metin = h('div', 'hk-tfb-metin');
    let t = 1600;
    if (i === 0 && bolum.baslik) {
      const b = h('h2', 'hk-tfb-baslik');
      const hr = harfler(bolum.baslik, { baslangic: t, aralik: 75 });
      b.appendChild(hr.el);
      metin.appendChild(b);
      t = hr.sure + 300;
      if (bolum.altbaslik) {
        const a = h('p', 'hk-tfb-alt');
        const k = kelimeler(bolum.altbaslik, { baslangic: t, aralik: 150 });
        a.appendChild(k.el);
        metin.appendChild(a);
        t = k.sure + 900;
      }
    }
    for (const y of yazilar) {
      const p = h('p', 'hk-tfb-yazi');
      const k = kelimeler(y, { baslangic: t, aralik: 120 });
      p.appendChild(k.el);
      metin.appendChild(p);
      t = k.sure + 1100;
    }
    if (oge.not) {
      const p = h('p', 'hk-tfb-not');
      const k = kelimeler(oge.not, { baslangic: t, aralik: 130 });
      p.appendChild(k.el);
      metin.appendChild(p);
      t = k.sure + 900;
    }
    if (oge.konum) { const kk = konumEl(oge.konum); kk.style.setProperty('--g', `${t}ms`); metin.appendChild(kk); }
    kap.append(golge, metin);
    return { kap, sure: t };
  }

  function goster(i) {
    const { kap, sure } = kareKur(i);
    const eski = aktif;
    sahne.appendChild(kap);
    kap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: i === 0 ? 2200 : 1600, easing: 'ease-in-out', fill: 'backwards' });
    kap.classList.add('hk-oynat');
    if (eski) {
      const a = eski.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1600, easing: 'ease-in-out', fill: 'forwards' });
      a.onfinish = () => eski.remove();
    }
    aktif = kap;
    belirmeBitis = performance.now() + sure;
    ctx.bekliyor(false);
    z.sonra(sure + 1200, () => ctx.bekliyor(true));
  }

  return {
    el: sk.el,
    basla() { sira = 0; goster(0); },
    ileri() {
      if (aktif && performance.now() < belirmeBitis) {
        aktif.classList.add('hk-hemen');
        belirmeBitis = 0;
        ctx.bekliyor(true);
        return true;
      }
      if (sira < kareler.length - 1) { sira++; goster(sira); return true; }
      return false;
    },
    bitir() { z.iptal(); },
  };
}
