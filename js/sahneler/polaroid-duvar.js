// sahneler/polaroid-duvar.js - Ajan 2. Polaroidler iplere mandalla asilir, sallanir; dokununca buyur, altta el yazisi not.
import { h, Zaman, iskelet, baslikGirisi, kelimeler, sigdir, fotoImg, konumEl, rastgele } from './ortak.js';

const SVGNS = 'http://www.w3.org/2000/svg';

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'polaroid-duvar');
  const duvar = h('div', 'hk-duvar');
  const yaziAlan = h('div', 'hk-duvar-yazi');
  sk.govde.append(duvar, yaziAlan);

  const W = ctx.en, H = ctx.boy;
  const fotolar = [];
  const yazilar = [];
  for (const oge of bolum.ogeler || []) {
    if (oge.tip === 'foto') {
      const f = ctx.foto(oge.foto);
      if (f) fotolar.push({ oge, f });
    } else if (oge.metin) yazilar.push(oge.metin);
  }

  // sayfalara bol: sayfa basina en fazla 6, sayfalar dengeli
  const sayfaSay = Math.max(1, Math.ceil(fotolar.length / 6));
  const sayfaBoy = Math.ceil(fotolar.length / sayfaSay) || 1;
  const sayfalar = [];
  for (let i = 0; i < fotolar.length; i += sayfaBoy) sayfalar.push(fotolar.slice(i, i + sayfaBoy));

  let sayfa = -1;
  let ogeler = []; // aktif sayfadaki polaroidler: { kok, ic, kagit, oge, f, r }
  let secili = -1; // buyutulmus polaroid indeksi
  let buyuk = null; // { perde, kart, not, kaynak }
  let mesgul = false;
  let gezilen = -1; // dokunarak sirayla gezilen son indeks

  function sayfaKur(n) {
    duvar.innerHTML = '';
    ogeler = [];
    gezilen = -1;
    const liste = sayfalar[n] || [];
    const G = sk.govde.clientHeight - yaziAlan.offsetHeight - 6;
    const satirSay = Math.max(1, Math.ceil(liste.length / 2));
    const satirH = Math.min(G / satirSay, H * 0.42);
    const ustBos = Math.max(0, (G - satirH * satirSay) / 2);
    const kenar = 18, ara = 14;
    const sutunW = (W - kenar * 2 - ara) / 2;

    for (let s = 0; s < satirSay; s++) {
      const y0 = ustBos + s * satirH + 8;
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
      satirdakiler.forEach(({ oge, f }, k) => {
        const cx = satirdakiler.length === 1 ? W / 2 + rastgele(-20, 20) : kenar + sutunW / 2 + k * (sutunW + ara) + rastgele(-6, 6);
        const fotoMaxH = satirH - 8 - 7 - 30 - 18;
        const { w, h: hh } = sigdir(f, sutunW - 14, fotoMaxH);
        const kok = h('div', 'hk-pol');
        kok.style.left = `${Math.round(cx - (w + 14) / 2)}px`;
        kok.style.top = `${Math.round(ipY(cx) - 6)}px`;
        const ic = h('div', 'hk-pol-ic');
        const r = rastgele(-5, 5);
        ic.style.setProperty('--r', `${r.toFixed(2)}deg`);
        ic.style.animationDuration = `${rastgele(3.8, 5.2).toFixed(2)}s`;
        const mandal = h('span', 'hk-pol-mandal');
        const kagit = h('div', 'hk-pol-kagit');
        const cer = h('div', 'hk-pol-foto');
        cer.style.width = `${w}px`; cer.style.height = `${hh}px`;
        cer.appendChild(fotoImg(f));
        const alt = h('div', 'hk-pol-alt', oge.konum || '');
        kagit.append(cer, alt);
        ic.append(kagit, mandal);
        kok.appendChild(ic);
        duvar.appendChild(kok);
        const i = ogeler.length;
        kok.addEventListener('click', (e) => { e.stopPropagation(); });
        kok.dataset.i = i;
        ogeler.push({ kok, ic, kagit, oge, f, r });
      });
    }

    // yazilar: her sayfaya bir tane, artanlar son sayfada
    const yaziListesi = n < sayfalar.length - 1 ? [yazilar[n]] : yazilar.slice(n);
    yaziAlan.innerHTML = '';
    yaziListesi.filter(Boolean).forEach((m, i) => {
      const p = h('p', 'hk-duvar-cumle');
      p.appendChild(kelimeler(m, { baslangic: 900 + i * 1800, aralik: 120 }).el);
      yaziAlan.appendChild(p);
    });
  }

  async function as() {
    for (let i = 0; i < ogeler.length; i++) {
      const { ic, r } = ogeler[i];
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
    }
    yaziAlan.classList.add('hk-oynat');
    await z.bekle(ogeler.length * 420 + 1500);
  }

  async function sayfaAc(n) {
    mesgul = true;
    sayfa = n;
    sayfaKur(n);
    await as();
    mesgul = false;
    ctx.bekliyor(true);
  }

  async function sayfaKapat() {
    mesgul = true;
    ctx.bekliyor(false);
    const hepsi = [...duvar.children, ...yaziAlan.children];
    hepsi.forEach((e, i) => {
      e.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${H * 0.5}px) rotate(${rastgele(-25, 25)}deg)` }],
        { duration: 900, delay: i * 50, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    });
    await z.bekle(900 + hepsi.length * 50);
  }

  function buyut(i) {
    const p = ogeler[i];
    if (!p) return;
    mesgul = true;
    secili = i;
    gezilen = Math.max(gezilen, i);
    ctx.bekliyor(false);
    const perde = h('div', 'hk-pol-perde');
    const kart = h('div', 'hk-pol-buyuk');
    const kagit = h('div', 'hk-pol-kagit');
    const { w, h: hh } = sigdir(p.f, Math.min(W * 0.84, 380) - 20, H * 0.52);
    const cer = h('div', 'hk-pol-foto');
    cer.style.width = `${w}px`; cer.style.height = `${hh}px`;
    cer.appendChild(fotoImg(p.f));
    kagit.append(cer, h('div', 'hk-pol-alt hk-pol-alt-buyuk', p.oge.konum || ''));
    kart.appendChild(kagit);
    const not = h('div', 'hk-pol-not');
    if (p.oge.not) { const pp = h('p', 'hk-pol-not-yazi'); pp.appendChild(kelimeler(p.oge.not, { baslangic: 650, aralik: 100 }).el); not.appendChild(pp); }
    if (p.oge.konum) not.appendChild(konumEl(p.oge.konum));
    sk.el.append(perde, kart, not);
    sk.el.classList.add('hk-pol-acik');

    const k = kart.getBoundingClientRect();
    const s = p.kagit.getBoundingClientRect();
    const dx = s.left + s.width / 2 - (k.left + k.width / 2);
    const dy = s.top + s.height / 2 - (k.top + k.height / 2);
    const olcek = s.width / k.width;
    const bas = `translate(${dx}px, ${dy}px) rotate(${p.r}deg) scale(${olcek})`;
    p.kok.style.visibility = 'hidden';
    perde.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'forwards' });
    kart.animate([{ transform: bas }, { transform: `rotate(${rastgele(-1.5, 1.5)}deg)` }],
      { duration: 750, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    z.sonra(350, () => not.classList.add('hk-oynat'));
    buyuk = { perde, kart, not, bas, p };
    z.sonra(700, () => { mesgul = false; z.sonra(1800, () => ctx.bekliyor(true)); });
  }

  function kucult() {
    if (!buyuk) return Promise.resolve();
    const { perde, kart, not, bas, p } = buyuk;
    buyuk = null;
    secili = -1;
    sk.el.classList.remove('hk-pol-acik');
    mesgul = true;
    perde.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
    not.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
    const a = kart.animate([{ transform: getComputedStyle(kart).transform }, { transform: bas }],
      { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    return new Promise((coz) => {
      a.onfinish = () => {
        p.kok.style.visibility = '';
        perde.remove(); kart.remove(); not.remove();
        mesgul = false;
        coz();
      };
    });
  }

  async function akis() {
    await baslikGirisi(sk, bolum, z);
    if (!sayfalar.length) { ctx.bekliyor(true); return; }
    await sayfaAc(0);
  }

  async function sonrakiAdim() {
    if (buyuk) await kucult();
    if (z.olu) return;
    if (gezilen < ogeler.length - 1) { buyut(gezilen + 1); return; }
    if (sayfa < sayfalar.length - 1) {
      await sayfaKapat();
      await sayfaAc(sayfa + 1);
    }
  }

  return {
    el: sk.el,
    basla() { akis(); },
    dokun(e) {
      if (mesgul || buyuk) return false;
      const pol = e.target.closest && e.target.closest('.hk-pol');
      if (!pol || !duvar.contains(pol)) return false;
      buyut(+pol.dataset.i);
      return true;
    },
    ileri() {
      if (z.bekliyor) return z.simdi();
      if (mesgul) return true;
      const bitti = !buyuk && gezilen >= ogeler.length - 1 && sayfa >= sayfalar.length - 1;
      if (!sayfalar.length || bitti) return false;
      if (sayfa < 0) return true;
      sonrakiAdim();
      return true;
    },
    geri() {
      if (buyuk && !mesgul) { kucult(); return true; }
      return false;
    },
    bitir() { z.iptal(); },
  };
}
