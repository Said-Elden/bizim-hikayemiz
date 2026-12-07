// sahneler/polaroid-duvar.js - Ajan 2. Polaroidler iplere mandalla asilir ve sallanir; sadece bakilip gecilir.
// Her dokunus bir sonraki sayfa; son sayfadan sonra bolum biter. Not/konum gosterilmez, buyutme yok.
import { h, Zaman, iskelet, baslikGirisi, kelimeler, sigdir, fotoImg, rastgele } from './ortak.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const SAYFA_AZAMI = 4;

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'polaroid-duvar');
  const basliksiz = !bolum.baslik && !bolum.altbaslik;
  if (basliksiz) { sk.ust.remove(); sk.el.classList.add('hk-basliksiz'); }
  const duvar = h('div', 'hk-duvar');
  sk.govde.appendChild(duvar);

  const W = ctx.en, H = ctx.boy;
  const fotolar = [];
  const yazilar = [];
  for (const oge of bolum.ogeler || []) {
    if (oge.tip === 'foto') {
      const f = ctx.foto(oge.foto);
      if (f) fotolar.push({ oge, f });
    } else if (oge.metin) yazilar.push(oge.metin);
  }
  const yaziAlan = yazilar.length ? h('div', 'hk-duvar-yazi') : null;
  if (yaziAlan) sk.govde.appendChild(yaziAlan);

  // sayfalara dengeli bol (orn. 10 foto -> 4, 3, 3)
  const sayfaSay = Math.max(1, Math.ceil(fotolar.length / SAYFA_AZAMI));
  const sayfalar = [];
  let bas = 0;
  for (let s = 0; s < sayfaSay; s++) {
    const adet = Math.ceil((fotolar.length - bas) / (sayfaSay - s));
    sayfalar.push(fotolar.slice(bas, bas + adet));
    bas += adet;
  }

  let sayfa = -1;
  let ogeler = [];
  let mesgul = false;

  function sayfaKur(n) {
    duvar.innerHTML = '';
    ogeler = [];
    const liste = sayfalar[n] || [];
    const G = duvar.clientHeight || sk.govde.clientHeight;
    const satirSay = Math.max(1, Math.ceil(liste.length / 2));
    const satirH = Math.min(G / satirSay, H * 0.46);
    const ustBos = Math.max(0, (G - satirH * satirSay) / 2);
    const kenar = 16, ara = 14;
    const sutunW = (W - kenar * 2 - ara) / 2;

    for (let s = 0; s < satirSay; s++) {
      const y0 = ustBos + s * satirH + 10;
      const sarkma = 10 + rastgele(0, 6);
      const ipY = (x) => { const t = x / W; return y0 + 4 * sarkma * t * (1 - t); };
      const svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('class', 'hk-ip');
      svg.setAttribute('viewBox', `0 0 ${W} ${y0 + sarkma * 2 + 4}`);
      svg.setAttribute('width', W);
      svg.setAttribute('height', y0 + sarkma * 2 + 4);
      const yol = document.createElementNS(SVGNS, 'path');
      yol.setAttribute('d', `M -4 ${y0} Q ${W / 2} ${y0 + sarkma * 2} ${W + 4} ${y0}`);
      svg.appendChild(yol);
      duvar.appendChild(svg);
      svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: s * 200, fill: 'backwards' });

      const satirdakiler = liste.slice(s * 2, s * 2 + 2);
      satirdakiler.forEach(({ f }, k) => {
        const tek = satirdakiler.length === 1;
        const cx = tek ? W / 2 + rastgele(-16, 16) : kenar + sutunW / 2 + k * (sutunW + ara) + rastgele(-5, 5);
        // tek polaroidli satirda biraz daha genis olabilir
        const maxW = (tek ? Math.min(W * 0.62, sutunW * 1.3) : sutunW) - 14;
        const fotoMaxH = satirH - 10 - 7 - 26 - 20;
        const { w, h: hh } = sigdir(f, maxW, fotoMaxH);
        const kok = h('div', 'hk-pol');
        kok.style.left = `${Math.round(cx - (w + 14) / 2)}px`;
        kok.style.top = `${Math.round(ipY(cx) - 6)}px`;
        const ic = h('div', 'hk-pol-ic');
        const r = rastgele(-5, 5);
        ic.style.setProperty('--r', `${r.toFixed(2)}deg`);
        ic.style.animationDuration = `${rastgele(3.8, 5.2).toFixed(2)}s`;
        const kagit = h('div', 'hk-pol-kagit');
        const cer = h('div', 'hk-pol-foto');
        cer.style.width = `${w}px`; cer.style.height = `${hh}px`;
        cer.appendChild(fotoImg(f));
        kagit.append(cer, h('div', 'hk-pol-alt'));
        ic.append(kagit, h('span', 'hk-pol-mandal'));
        kok.appendChild(ic);
        duvar.appendChild(kok);
        ogeler.push({ ic, r });
      });
    }

    if (yaziAlan) {
      const yaziListesi = n < sayfalar.length - 1 ? [yazilar[n]] : yazilar.slice(n);
      yaziAlan.innerHTML = '';
      yaziAlan.classList.remove('hk-oynat');
      yaziListesi.filter(Boolean).forEach((m, i) => {
        const p = h('p', 'hk-duvar-cumle');
        p.appendChild(kelimeler(m, { baslangic: 900 + i * 1800, aralik: 120 }).el);
        yaziAlan.appendChild(p);
      });
    }
  }

  function as() {
    ogeler.forEach(({ ic, r }, i) => {
      z.sonra(i * 420, () => {
        ic.classList.add('hk-pol-gorunur');
        const a = ic.animate([
          { transform: 'translateY(-46px) rotate(-16deg)', opacity: 0 },
          { transform: 'translateY(2px) rotate(11deg)', opacity: 1, offset: 0.35 },
          { transform: 'rotate(-6deg)', offset: 0.55 },
          { transform: 'rotate(3.5deg)', offset: 0.72 },
          { transform: 'rotate(-1.5deg)', offset: 0.86 },
          { transform: `rotate(${r}deg)` },
        ], { duration: 1900, easing: 'ease-out' });
        a.onfinish = () => ic.classList.add('hk-pol-salin');
      });
    });
    if (yaziAlan) z.sonra(50, () => yaziAlan.classList.add('hk-oynat'));
  }

  async function sayfaAc(n) {
    mesgul = true;
    sayfa = n;
    sayfaKur(n);
    as();
    // asilma bitene kadar dokunuslar sayfayi atlatmasin (ama cok da bekletmesin)
    z.sonra(Math.min(1400, ogeler.length * 420 + 400), () => { mesgul = false; });
    z.sonra(ogeler.length * 420 + 2200, () => ctx.bekliyor(true));
  }

  async function sayfaKapat() {
    mesgul = true;
    ctx.bekliyor(false);
    const hepsi = [...duvar.children, ...(yaziAlan ? yaziAlan.children : [])];
    hepsi.forEach((e, i) => {
      e.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${H * 0.5}px) rotate(${rastgele(-25, 25)}deg)` }],
        { duration: 850, delay: i * 45, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    });
    await z.bekle(700 + hepsi.length * 45);
  }

  async function akis() {
    if (!basliksiz) await baslikGirisi(sk, bolum, z);
    else await z.bekle(250);
    if (!sayfalar.length) { ctx.bekliyor(true); return; }
    sayfaAc(0);
  }

  return {
    el: sk.el,
    basla() { akis(); },
    ileri() {
      if (z.bekliyor) { z.simdi(); return true; }
      if (mesgul) return true;
      if (sayfa < sayfalar.length - 1) {
        (async () => { await sayfaKapat(); if (!z.olu) sayfaAc(sayfa + 1); })();
        return true;
      }
      return false;
    },
    geri() {
      if (mesgul || sayfa <= 0) return false;
      (async () => { await sayfaKapat(); if (!z.olu) sayfaAc(sayfa - 1); })();
      return true;
    },
    bitir() { z.iptal(); },
  };
}
