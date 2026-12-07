// sahneler/acilis.js - Ajan 2. Karanlikta harf harf beliren baslik, tek tek gelen cumleler, canli sayac.
import { h, Zaman, iskelet, harfler, kelimeler, ogeEl, sayac } from './ortak.js';

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'acilis');
  sk.ust.remove();

  const bas = h('div', 'hk-ac-bas');
  let basSure = 0;
  if (bolum.baslik) {
    const b = h('h1', 'hk-ac-baslik');
    const hr = harfler(bolum.baslik, { baslangic: 600, aralik: 95 });
    b.appendChild(hr.el);
    bas.appendChild(b);
    basSure = hr.sure + 600;
  }
  if (bolum.altbaslik) {
    const a = h('p', 'hk-ac-alt');
    const k = kelimeler(bolum.altbaslik, { baslangic: basSure + 300, aralik: 190 });
    a.appendChild(k.el);
    bas.appendChild(a);
    basSure = k.sure + 900;
  }
  const yuva = h('div', 'hk-ac-yuva');
  const alt = h('div', 'hk-ac-sayac');
  sk.govde.append(bas, yuva, alt);

  const W = ctx.en, H = ctx.boy;
  let simdiki = null;
  let belirmeBitis = 0;

  function degistir(yeni) {
    const eski = simdiki;
    if (eski) {
      const a = eski.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-14px)' }],
        { duration: 800, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = () => eski.remove();
    }
    simdiki = yeni;
    if (yeni) {
      yeni.classList.add('hk-ac-oge');
      yuva.appendChild(yeni);
      z.sonra(eski ? 450 : 0, () => yeni.classList.add('hk-oynat'));
    }
  }

  async function akis() {
    // baslik once ekranin tam ortasinda yazilir, sonra yukari suzulur
    const r = bas.getBoundingClientRect(), kr = sk.govde.getBoundingClientRect();
    bas.style.transition = 'none';
    bas.style.setProperty('--orta', `${Math.round(kr.top + kr.height / 2 - (r.top + r.height / 2))}px`);
    void bas.offsetWidth;
    bas.style.transition = '';
    bas.classList.add('hk-oynat');
    await z.bekle(basSure + 900);
    bas.classList.add('hk-ac-bas-yukari');
    await z.bekle(1400); // baslik yukari suzulurken cumleler ustune binmesin
    for (const oge of bolum.ogeler || []) {
      if (oge.tip === 'sayac') {
        const s = sayac(oge, z);
        alt.appendChild(s.el);
        s.el.classList.add('hk-oynat');
        z.sonra(500, () => s.basla(2600));
        await z.bekle(3600);
        continue;
      }
      const o = ogeEl(oge, ctx, z, { fotoMaxW: W * 0.78, fotoMaxH: H * 0.34 });
      if (!o) continue;
      degistir(o.el);
      if (o.sayac) z.sonra(500, () => o.sayac.basla());
      const kelimeSayisi = (oge.metin || oge.not || '').split(/\s+/).length;
      belirmeBitis = performance.now() + o.sure;
      await z.bekle(Math.max(3000, o.sure + 800 + kelimeSayisi * 230));
    }
    belirmeBitis = 0;
    ctx.bekliyor(true);
  }

  return {
    el: sk.el,
    basla() { akis(); },
    ileri() {
      if (simdiki && performance.now() < belirmeBitis) {
        simdiki.classList.add('hk-hemen');
        belirmeBitis = 0;
        return true;
      }
      if (!bas.classList.contains('hk-ac-bas-yukari')) { bas.classList.add('hk-hemen'); }
      return z.simdi();
    },
    bitir() { z.iptal(); },
  };
}
