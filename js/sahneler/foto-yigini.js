// sahneler/foto-yigini.js - Ajan 2. Fotograflar (ve yazili kartlar) masaya ust uste duser; dokununca siradaki.
import { h, Zaman, iskelet, baslikGirisi, kelimeler, ogeEl, sigdir, fotoImg, konumEl, rastgele } from './ortak.js';

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'foto-yigini');
  const masa = h('div', 'hk-yigin');
  const not = h('div', 'hk-yigin-not');
  sk.govde.append(masa, not);

  const W = ctx.en, H = ctx.boy;
  const maxW = Math.min(W * 0.8, 360);
  const maxH = H * 0.5;

  const kartlar = [];
  let yon = Math.random() < 0.5 ? -1 : 1;
  for (const oge of bolum.ogeler || []) {
    let kart;
    if (oge.tip === 'foto') {
      const f = ctx.foto(oge.foto);
      if (!f) continue;
      const { w, h: hh } = sigdir(f, maxW - 16, maxH - 16);
      kart = h('div', 'hk-kart hk-kart-foto');
      const cer = h('div', 'hk-kart-cerceve');
      cer.style.width = `${w}px`; cer.style.height = `${hh}px`;
      cer.appendChild(fotoImg(f));
      kart.appendChild(cer);
    } else {
      const o = ogeEl(oge, ctx, z, { fotoMaxW: maxW * 0.8, fotoMaxH: maxH * 0.6 });
      if (!o) continue;
      kart = h('div', 'hk-kart hk-kart-kagit');
      kart.style.width = `${Math.round(Math.min(W * 0.76, 330))}px`;
      kart.appendChild(o.el);
      kart._sayac = o.sayac;
    }
    yon = -yon;
    kart._aci = yon * rastgele(2, 7);
    kart._dx = rastgele(-14, 14);
    kart._dy = rastgele(-10, 10);
    kartlar.push({ kart, oge });
  }

  let sira = -1;
  let belirmeBitis = 0;

  function notGoster(oge) {
    const eski = [...not.children];
    for (const e of eski) {
      const a = e.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 450, fill: 'forwards' });
      a.onfinish = () => e.remove();
    }
    if (oge.tip !== 'foto' || (!oge.not && !oge.konum)) return;
    const d = h('div', 'hk-yigin-not-ic');
    if (oge.not) {
      const p = h('p', 'hk-yigin-yazi');
      const k = kelimeler(oge.not, { baslangic: 650, aralik: 105 });
      p.appendChild(k.el);
      d.appendChild(p);
      belirmeBitis = performance.now() + k.sure + 700;
    }
    if (oge.konum) d.appendChild(konumEl(oge.konum));
    not.appendChild(d);
    z.sonra(30, () => d.classList.add('hk-oynat'));
  }

  function dusur(i) {
    const { kart, oge } = kartlar[i];
    const son = `translate(${kart._dx}px, ${kart._dy}px) rotate(${kart._aci}deg)`;
    kart.style.transform = son;
    masa.appendChild(kart);
    kart.animate([
      { transform: `translate(${kart._dx * 3}px, -${H}px) rotate(${kart._aci * -2.2}deg)`, opacity: 1 },
      { transform: `translate(${kart._dx}px, ${kart._dy + 14}px) rotate(${kart._aci * 1.25}deg)`, offset: 0.72 },
      { transform: `translate(${kart._dx}px, ${kart._dy - 3}px) rotate(${kart._aci * 0.92}deg)`, offset: 0.88 },
      { transform: son, opacity: 1 },
    ], { duration: 1150, easing: 'cubic-bezier(.25,.75,.3,1)' });
    // altta kalanlar sessizce kararir, en eskiler kaybolur
    const alttakiler = kartlar.slice(0, i).map((k) => k.kart).filter((k) => k.isConnected);
    alttakiler.forEach((k, n) => {
      const derinlik = alttakiler.length - n;
      k.classList.add('hk-kart-altta');
      if (derinlik > 3) {
        const a = k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' });
        a.onfinish = () => k.remove();
      }
    });
    kart.classList.add('hk-oynat');
    if (kart._sayac) z.sonra(600, () => kart._sayac.basla());
    belirmeBitis = performance.now() + 1100;
    z.sonra(500, () => notGoster(oge));
  }

  async function akis() {
    await baslikGirisi(sk, bolum, z);
    if (!kartlar.length) { ctx.bekliyor(true); return; }
    sira = 0;
    dusur(0);
    z.sonra(2400, () => ctx.bekliyor(true));
  }

  return {
    el: sk.el,
    basla() { akis(); },
    ileri() {
      if (z.bekliyor) return z.simdi();
      if (performance.now() < belirmeBitis) {
        not.classList.add('hk-hemen');
        kartlar[sira]?.kart.classList.add('hk-hemen');
        belirmeBitis = 0;
        return true;
      }
      if (sira >= 0 && sira < kartlar.length - 1) {
        not.classList.remove('hk-hemen');
        sira++;
        dusur(sira);
        ctx.bekliyor(false);
        z.sonra(2400, () => ctx.bekliyor(true));
        return true;
      }
      return false;
    },
    bitir() { z.iptal(); },
  };
}
