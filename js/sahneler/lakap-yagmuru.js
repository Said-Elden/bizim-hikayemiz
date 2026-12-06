// sahneler/lakap-yagmuru.js - Ajan 2. Lakaplar gokten yagar; sonunda `son` ortada buyur ve kalir, digerleri etrafinda suzulur.
import { h, Zaman, iskelet, baslikGirisi, kelimeler, rastgele } from './ortak.js';

const RENKLER = ['var(--gul)', 'var(--altin)', 'var(--krem)', '#f4b6c2', 'var(--gul)'];
const STILLER = ['hk-ly-el', 'hk-ly-el', 'hk-ly-govde', 'hk-ly-ui'];

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'lakap-yagmuru');
  const gok = h('div', 'hk-ly-gok');
  const orta = h('div', 'hk-ly-orta');
  const alt = h('div', 'hk-ly-alt');
  sk.govde.append(gok, orta, alt);
  const W = ctx.en, H = ctx.boy;

  let liste = [];
  let son = '';
  const yazilar = [];
  for (const oge of bolum.ogeler || []) {
    if (oge.tip === 'lakaplar') { liste = liste.concat(oge.liste || []); if (oge.son) son = oge.son; }
    else if (oge.metin) yazilar.push(oge.metin);
  }
  if (!liste.length) liste = ['Semiha', 'Semişim'];
  if (!son) son = liste[liste.length - 1];

  // ilk yazi giriste, kalanlar sonda
  const girisYazi = yazilar.length > 1 ? yazilar[0] : null;
  const sonYazilar = yazilar.length > 1 ? yazilar.slice(1) : yazilar;

  let yagiyor = false;
  let finalGeldi = false;
  let finalT = 0;
  let sira = 0;
  const aktifler = new Set();

  function damla(hizli) {
    const l = liste[sira++ % liste.length];
    const derinlik = Math.random(); // 0 uzak, 1 yakin
    const stil = STILLER[(Math.random() * STILLER.length) | 0];
    const s = h('span', `hk-ly-damla ${stil}`, l);
    const boyut = (0.95 + derinlik * 1.5) * (stil === 'hk-ly-ui' ? 0.5 : 1);
    s.style.fontSize = `${boyut.toFixed(2)}rem`;
    s.style.color = RENKLER[(Math.random() * RENKLER.length) | 0];
    s.style.opacity = (0.45 + derinlik * 0.55).toFixed(2);
    gok.appendChild(s);
    const x = rastgele(-0.05, 0.75) * W;
    const kay = rastgele(-30, 30);
    const r0 = rastgele(-12, 12);
    const sure = (hizli ? 2600 : 4200) + (1 - derinlik) * 2600;
    const a = s.animate([
      { transform: `translate(${x}px, -60px) rotate(${r0}deg)` },
      { transform: `translate(${x + kay}px, ${H + 40}px) rotate(${r0 + rastgele(-10, 10)}deg)` },
    ], { duration: sure, easing: 'cubic-bezier(.35,.1,.65,.95)' });
    aktifler.add(s);
    a.onfinish = () => { s.remove(); aktifler.delete(s); };
  }

  async function yagmur() {
    yagiyor = true;
    const t0 = performance.now();
    const toplam = Math.max(6500, liste.length * 520);
    while (yagiyor && performance.now() - t0 < toplam) {
      const k = (performance.now() - t0) / toplam;
      damla(k > 0.5);
      if (k > 0.35 && Math.random() < 0.5) damla(true);
      await z.bekle(Math.max(120, 330 - k * 230));
    }
    yagiyor = false;
  }

  function finale() {
    if (finalGeldi) return;
    finalGeldi = true;
    finalT = performance.now();
    yagiyor = false;
    for (const s of aktifler) {
      const a = s.animate([{ opacity: getComputedStyle(s).opacity }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
      a.onfinish = () => s.remove();
    }
    aktifler.clear();

    // diger lakaplar etrafa dagilip hafifce suzulur
    // [taraf, yatay %, dikey %] - ortadaki bant ve alttaki yazi alani bos kalir
    const yuvalar = [
      ['l', 6, 19], ['r', 8, 23], ['l', 24, 29], ['r', 4, 33], ['l', 4, 37], ['r', 22, 16],
      ['l', 8, 62], ['r', 6, 66], ['l', 22, 72], ['r', 18, 76], ['l', 5, 79], ['r', 4, 58],
    ];
    const digerleri = liste.filter((l) => l !== son).slice(0, yuvalar.length);
    digerleri.forEach((l, i) => {
      const [taraf, x, y] = yuvalar[i];
      const s = h('span', `hk-ly-bulut ${i % 3 === 2 ? 'hk-ly-govde' : 'hk-ly-el'}`, l);
      s.style[taraf === 'l' ? 'left' : 'right'] = `${x}%`;
      s.style.top = `${y}%`;
      s.style.color = RENKLER[i % RENKLER.length];
      s.style.animationDelay = `${600 + i * 120}ms, ${-(i * 0.7).toFixed(1)}s`;
      gok.appendChild(s);
    });

    const b = h('div', 'hk-ly-son');
    const yazi = h('span', 'hk-ly-son-yazi', son);
    b.appendChild(yazi);
    orta.appendChild(b);
    b.animate([
      { transform: 'scale(.15)', opacity: 0 },
      { transform: 'scale(1.16)', opacity: 1, offset: 0.55 },
      { transform: 'scale(.95)', offset: 0.78 },
      { transform: 'scale(1)', opacity: 1 },
    ], { duration: 1300, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards', delay: 500 });
    z.sonra(1200, () => {
      const r = yazi.getBoundingClientRect();
      ctx.efekt.patlat(r.left + r.width / 2, r.top + r.height / 2, { adet: 26, guc: 1.1 });
      b.classList.add('hk-ly-son-salin');
    });
    let t = 1900;
    for (const m of sonYazilar) {
      const p = h('p', 'hk-ly-cumle');
      const k = kelimeler(m, { baslangic: t, aralik: 120 });
      p.appendChild(k.el);
      alt.appendChild(p);
      t = k.sure + 800;
    }
    alt.classList.add('hk-oynat');
    z.sonra(t + 800, () => ctx.bekliyor(true));
  }

  async function akis() {
    await baslikGirisi(sk, bolum, z, { bekleme: 1200 });
    if (girisYazi) {
      const p = h('p', 'hk-ly-giris');
      const k = kelimeler(girisYazi, { aralik: 120 });
      p.appendChild(k.el);
      orta.appendChild(p);
      p.classList.add('hk-oynat');
      await z.bekle(k.sure + 2200);
      const a = p.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 700, fill: 'forwards' });
      a.onfinish = () => p.remove();
      await z.bekle(500);
    }
    await yagmur();
    if (finalGeldi) return;
    await z.bekle(700);
    finale();
  }

  return {
    el: sk.el,
    basla() { akis(); },
    ileri() {
      if (yagiyor) { finale(); return true; }
      if (!finalGeldi) return z.simdi() || true;
      if (performance.now() - finalT < 2600) { alt.classList.add('hk-hemen'); return true; }
      return false;
    },
    bitir() { yagiyor = false; z.iptal(); },
  };
}
