// efektler.js - Ajan 2. Tek canvas uzerinde kalp, parcacik ve isik efektleri.
// Hazir cizilmis sprite'lar + requestAnimationFrame; is yokken ya da sayfa gizliyken dongu durur.

const KALP_RENK = ['#e8a0a8', '#b5566a', '#e9c98b', '#f6c9cf', '#fbf3ea', '#d9788c'];
const ISIK_RENK = ['#e9c98b', '#fbf3ea', '#e8a0a8'];
const AZAMI = 180;

function kalpSprite(renk, boyut) {
  const c = document.createElement('canvas');
  const pay = Math.round(boyut * 0.35);
  c.width = c.height = boyut + pay * 2;
  const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2 + boyut * 0.04);
  const o = boyut / 34;
  g.beginPath();
  for (let i = 0; i <= 80; i++) {
    const t = (i / 80) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    i ? g.lineTo(x * o, y * o) : g.moveTo(x * o, y * o);
  }
  g.closePath();
  g.shadowColor = renk;
  g.shadowBlur = boyut * 0.3;
  const dg = g.createLinearGradient(-boyut / 2, -boyut / 2, boyut / 2, boyut / 2);
  dg.addColorStop(0, '#ffffff');
  dg.addColorStop(0.18, renk);
  dg.addColorStop(1, renk);
  g.fillStyle = dg;
  g.globalAlpha = 0.95;
  g.fill();
  g.shadowBlur = 0;
  // kucuk parlama
  g.globalAlpha = 0.35;
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(-boyut * 0.2, -boyut * 0.17, boyut * 0.1, boyut * 0.06, -0.6, 0, Math.PI * 2);
  g.fill();
  return c;
}

function isikSprite(renk, boyut) {
  const c = document.createElement('canvas');
  c.width = c.height = boyut;
  const g = c.getContext('2d');
  const r = boyut / 2;
  const dg = g.createRadialGradient(r, r, 0, r, r, r);
  dg.addColorStop(0, renk);
  dg.addColorStop(0.25, renk + 'aa');
  dg.addColorStop(1, renk + '00');
  g.fillStyle = dg;
  g.fillRect(0, 0, boyut, boyut);
  return c;
}

const rastgele = (a, b) => a + Math.random() * (b - a);
const sec = (dizi) => dizi[(Math.random() * dizi.length) | 0];

export function efektHazirla(kap) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hk-efekt';
  canvas.setAttribute('aria-hidden', 'true');
  kap.appendChild(canvas);
  const g = canvas.getContext('2d');

  const kalpler = KALP_RENK.map((r) => kalpSprite(r, 64));
  const isiklar = ISIK_RENK.map((r) => isikSprite(r, 48));

  let en = 0, boy = 0, dpr = 1;
  let parcalar = [];
  let ortamMod = null;
  let yagmur = null; // { hiz, birikim, bitis }
  let rafNo = 0, sonZaman = 0;

  function boyutla() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    en = kap.clientWidth || window.innerWidth;
    boy = kap.clientHeight || window.innerHeight;
    canvas.width = Math.round(en * dpr);
    canvas.height = Math.round(boy * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  boyutla();
  window.addEventListener('resize', boyutla);

  function isikEkle(ilk) {
    parcalar.push({
      tur: 'isik', img: sec(isiklar),
      x: rastgele(0, en), y: ilk ? rastgele(0, boy) : boy + 20,
      vx: rastgele(-6, 6), vy: rastgele(-14, -5),
      s: rastgele(0.1, 0.3), a: 0, hedefA: rastgele(0.3, 0.75),
      faz: rastgele(0, 6.28), hizF: rastgele(0.6, 1.4), omur: Infinity,
    });
  }

  function yagmurKalbi() {
    const s = rastgele(0.28, 0.75);
    parcalar.push({
      tur: 'yagmur', img: sec(kalpler),
      x: rastgele(-10, en + 10), y: -30,
      vy: 34 + s * 70, vx: 0, salin: rastgele(10, 30), faz: rastgele(0, 6.28), hizF: rastgele(0.5, 1.2),
      s, a: rastgele(0.35, 0.75), r: rastgele(-0.4, 0.4), vr: rastgele(-0.5, 0.5), omur: Infinity,
    });
  }

  function dongu(t) {
    rafNo = 0;
    const dt = Math.min(0.05, sonZaman ? (t - sonZaman) / 1000 : 0.016);
    sonZaman = t;
    g.clearRect(0, 0, en, boy);

    if (yagmur) {
      if (yagmur.bitis && t > yagmur.bitis) yagmur = null;
      else {
        yagmur.birikim += dt * yagmur.hiz;
        while (yagmur.birikim >= 1 && parcalar.length < AZAMI) { yagmur.birikim -= 1; yagmurKalbi(); }
        if (yagmur.birikim > 1) yagmur.birikim = 0;
      }
    }
    if (ortamMod === 'isik') {
      let n = 0;
      for (const p of parcalar) if (p.tur === 'isik') n++;
      if (n < 22 && Math.random() < 0.06) isikEkle(false);
    }

    const kalan = [];
    for (const p of parcalar) {
      p.omur -= dt;
      if (p.tur === 'isik') {
        p.faz += dt * p.hizF;
        p.x += (p.vx + Math.sin(p.faz) * 4) * dt;
        p.y += p.vy * dt;
        const hedef = ortamMod === 'isik' ? p.hedefA * (0.6 + 0.4 * Math.sin(p.faz * 1.7)) : 0;
        p.a += (hedef - p.a) * Math.min(1, dt * 1.5);
        if (p.y < -30 || (ortamMod !== 'isik' && p.a < 0.01)) continue;
        const w = 48 * p.s * 2;
        g.globalAlpha = p.a;
        g.drawImage(p.img, p.x - w / 2, p.y - w / 2, w, w);
      } else if (p.tur === 'yagmur') {
        p.faz += dt * p.hizF;
        p.y += p.vy * dt;
        p.r += p.vr * dt * 0.5;
        const x = p.x + Math.sin(p.faz) * p.salin;
        if (p.son) p.a -= dt * 1.2;
        if (p.y > boy + 40 || p.a <= 0) continue;
        const w = 64 * 1.7 * p.s * 0.6;
        g.globalAlpha = p.a;
        g.setTransform(dpr, 0, 0, dpr, x * dpr, p.y * dpr);
        g.rotate(p.r);
        g.drawImage(p.img, -w / 2, -w / 2, w, w);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else if (p.tur === 'patlama') {
        if (p.omur <= 0) continue;
        p.vx *= 1 - 1.6 * dt;
        p.vy = p.vy * (1 - 1.6 * dt) + 150 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        const k = p.omur / p.ilkOmur;
        const w = 64 * 1.7 * p.s * 0.6 * (0.6 + 0.4 * k);
        g.globalAlpha = Math.min(1, k * 1.8);
        g.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
        g.rotate(p.r);
        g.drawImage(p.img, -w / 2, -w / 2, w, w);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      kalan.push(p);
    }
    parcalar = kalan;
    g.globalAlpha = 1;

    if (parcalar.length || yagmur || ortamMod) iste();
    else { g.clearRect(0, 0, en, boy); sonZaman = 0; }
  }

  function iste() {
    if (!rafNo && !document.hidden) rafNo = requestAnimationFrame(dongu);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (rafNo) cancelAnimationFrame(rafNo); rafNo = 0; sonZaman = 0; }
    else iste();
  });

  return {
    canvas,
    /** Surekli, yumusak kalp yagmuru. sure (ms) verilmezse durdurulana kadar. */
    kalpYagmuru({ yogunluk = 1, sure } = {}) {
      yagmur = { hiz: 5 * yogunluk, birikim: 0, bitis: sure ? performance.now() + sure : 0 };
      iste();
    },
    yagmuruDurdur() { yagmur = null; for (const p of parcalar) if (p.tur === 'yagmur') p.son = true; },
    /** x,y noktasindan kalp patlamasi (ekran koordinati). */
    patlat(x, y, { adet = 18, guc = 1 } = {}) {
      const r = kap.getBoundingClientRect();
      x -= r.left; y -= r.top;
      for (let i = 0; i < adet && parcalar.length < AZAMI + 40; i++) {
        const aci = rastgele(0, Math.PI * 2);
        const hiz = rastgele(90, 280) * guc;
        const omur = rastgele(1.1, 1.9);
        parcalar.push({
          tur: 'patlama', img: sec(kalpler), x, y,
          vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz - 90 * guc,
          r: rastgele(-0.5, 0.5), vr: rastgele(-2, 2), s: rastgele(0.35, 0.8),
          omur, ilkOmur: omur,
        });
      }
      iste();
    },
    /** 'isik' -> yavasca yukselen altin isik zerreleri; null -> kapat (yumusakca soner). */
    ortam(mod) {
      ortamMod = mod || null;
      if (ortamMod === 'isik' && !parcalar.some((p) => p.tur === 'isik')) for (let i = 0; i < 14; i++) isikEkle(true);
      iste();
    },
    temizle() { parcalar = []; yagmur = null; },
  };
}
