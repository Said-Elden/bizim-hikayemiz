// sahneler/zaman-cizelgesi.js - Ajan 2. Altin bir cizgi asagi dogru uzar, anlar tek tek uzerine konar.
import { h, Zaman, iskelet, baslikGirisi, ogeEl } from './ortak.js';

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'zaman-cizelgesi');
  const ic = h('div', 'hk-cz');
  const cizgi = h('div', 'hk-cz-cizgi');
  ic.appendChild(cizgi);
  sk.govde.appendChild(ic);

  const W = ctx.en, H = ctx.boy;
  const fotoMaxW = Math.min(W - 92, 330);
  const fotoMaxH = H * 0.42;

  const ogeler = [];
  for (const oge of bolum.ogeler || []) {
    const o = ogeEl(oge, ctx, z, { fotoMaxW, fotoMaxH });
    if (!o) continue;
    const sar = h('div', `hk-cz-oge hk-cz-${oge.tip}`);
    sar.appendChild(h('span', 'hk-cz-nokta'));
    sar.appendChild(o.el);
    ogeler.push({ sar, o, oge });
  }

  let sira = -1;
  let kayma = 0;
  let belirmeBitis = 0;

  function goster(i) {
    const { sar, o } = ogeler[i];
    ic.appendChild(sar);
    void sar.offsetWidth;
    sar.classList.add('hk-oynat');
    if (o.sayac) z.sonra(400, () => o.sayac.basla());
    // cizgiyi bu ogeye kadar uzat
    const altUc = sar.offsetTop + Math.min(sar.offsetHeight, 40);
    cizgi.style.transform = `scaleY(${Math.max(0.0001, altUc / 4000)})`;
    // yeni oge gorunmuyorsa yumusakca yukari kaydir
    const gorunur = sk.govde.clientHeight;
    const alt = sar.offsetTop + sar.offsetHeight + 28;
    if (alt - kayma > gorunur) {
      kayma = Math.max(0, alt - gorunur);
      // ogenin basi da gorunsun
      kayma = Math.min(kayma, Math.max(0, sar.offsetTop - 12));
      ic.style.transform = `translateY(${-kayma}px)`;
    }
    // onceki ogeler hafifce geri cekilir
    for (let k = 0; k < i; k++) ogeler[k].sar.classList.add('hk-cz-gecmis');
    belirmeBitis = performance.now() + o.sure;
  }

  async function akis() {
    await baslikGirisi(sk, bolum, z);
    sk.govde.classList.add('hk-hazir');
    while (sira < ogeler.length - 1) {
      sira++;
      goster(sira);
      const { o, oge } = ogeler[sira];
      const kelime = (oge.metin || oge.not || '').split(/\s+/).length;
      await z.bekle(oge.tip === 'foto' ? Math.max(4200, o.sure + kelime * 200) : Math.max(3000, o.sure + 600 + kelime * 200));
    }
    ctx.bekliyor(true);
  }

  return {
    el: sk.el,
    basla() { akis(); },
    ileri() {
      if (sira >= 0 && performance.now() < belirmeBitis) {
        ogeler[sira].sar.classList.add('hk-hemen');
        belirmeBitis = 0;
        return true;
      }
      return z.simdi();
    },
    bitir() { z.iptal(); },
  };
}
