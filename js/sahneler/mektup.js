// sahneler/mektup.js - Ajan 2. Muhurlu zarf acilir, mektup kagidi buyuyerek ekrani doldurur, metin yavasca yazilir.
// Desteklenen bicim: bos satirla ayrilan paragraflar, **kalin**, paragraf ici tek satir sonu.
// Kisa son paragraf ("Senin Said'in") imza gibi el yazisiyla, "Not:" ile baslayan paragraf dipnot gibi yazilir.
import { h, Zaman, iskelet, baslikGirisi, kelimeler } from './ortak.js';

const KALP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3C7 16.7 3.2 13.6 3.2 9.3 3.2 6.6 5.3 4.6 7.8 4.6c1.7 0 3.2 1 4.2 2.4 1-1.4 2.5-2.4 4.2-2.4 2.5 0 4.6 2 4.6 4.7 0 4.3-3.8 7.4-8.8 11z" fill="currentColor"/></svg>';

function paragraflar(md) {
  return String(md || '')
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => p.replace(/^#+\s*/, ''));
}

/** Mektup govdesini kelime span'leri olarak kurar; her kelimenin gecikmesini dondurur. */
function mektupKur(md, kap) {
  const ps = paragraflar(md);
  const kelimeEl = [];
  const gecikme = [];
  let t = 400;
  const ARALIK = 165;
  ps.forEach((metin, pi) => {
    const kelimeSay = metin.split(/\s+/).length;
    const notMu = /^(not|p\.?s\.?)\s*[:.]/i.test(metin);
    const imzaMi = !notMu && pi >= ps.length - 3 && kelimeSay <= 5 && (pi === ps.length - 1 || /said|senin/i.test(metin));
    const hitapMi = pi === 0 && kelimeSay <= 3 && ps.length > 1;
    const p = h('p', imzaMi ? 'hk-mk-imza' : notMu ? 'hk-mk-not' : hitapMi ? 'hk-mk-p hk-mk-hitap' : 'hk-mk-p');
    if (imzaMi || notMu) t += 1400;
    if (imzaMi) {
      // imza harf harf, el yazisiyla
      for (const harf of Array.from(metin.replace(/\*\*/g, ''))) {
        const s = h('span', 'hk-mk-h', harf);
        s.style.setProperty('--g', `${t}ms`);
        p.appendChild(s);
        kelimeEl.push(s); gecikme.push(t);
        t += /\s/.test(harf) ? 60 : 95;
      }
      const kalp = h('span', 'hk-mk-kalp');
      kalp.innerHTML = KALP;
      kalp.style.setProperty('--g', `${t + 200}ms`);
      p.appendChild(kalp);
      t += 900;
    } else {
      let kalin = false;
      // satir sonlarini koru, **...** ile kalinlastir
      const satirlar = metin.split('\n');
      satirlar.forEach((satir, si) => {
        if (si) p.appendChild(h('br'));
        const parcalar = satir.split('**');
        parcalar.forEach((parca, k) => {
          if (k > 0) kalin = !kalin;
          const hedef = kalin ? p.appendChild(h('strong', 'hk-mk-kalin')) : p;
          for (const kelime of parca.split(/(\s+)/)) {
            if (!kelime) continue;
            if (/^\s+$/.test(kelime)) { hedef.appendChild(document.createTextNode(' ')); continue; }
            const s = h('span', 'hk-mk-k', kelime);
            s.style.setProperty('--g', `${Math.round(t)}ms`);
            hedef.appendChild(s);
            kelimeEl.push(s); gecikme.push(t);
            t += kalin ? ARALIK * 1.6 : ARALIK;
            if (/[.!?…]["')]*$/.test(kelime)) t += ARALIK * 3.4;
            else if (/[,;:]$/.test(kelime)) t += ARALIK * 1.5;
          }
        });
      });
      t += 950; // paragraf arasi nefes
    }
    kap.appendChild(p);
  });
  return { kelimeEl, gecikme, sure: t };
}

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'mektup');
  const W = ctx.en;

  let md = String(ctx.mektup || '').trim();
  if (!md) md = (bolum.ogeler || []).filter((o) => o.metin).map((o) => o.metin).join('\n\n');

  // zarf
  const sahne = h('div', 'hk-mk-sahne');
  const zarf = h('div', 'hk-zarf');
  const zw = Math.round(Math.min(W * 0.78, 320));
  zarf.style.width = `${zw}px`;
  zarf.style.height = `${Math.round(zw / 1.5)}px`;
  const arka = h('div', 'hk-zarf-arka');
  const kart = h('div', 'hk-zarf-kart');
  kart.appendChild(h('span', 'hk-zarf-kart-yazi', 'Semişim'));
  const on = h('div', 'hk-zarf-on');
  const kapak = h('div', 'hk-zarf-kapak');
  const muhur = h('div', 'hk-zarf-muhur');
  muhur.innerHTML = KALP;
  zarf.append(arka, kart, on, kapak, muhur);
  const zarfKap = h('div', 'hk-zarf-kap');
  zarfKap.appendChild(zarf);
  sahne.appendChild(zarfKap);

  // kagit
  const kagit = h('div', 'hk-kagit');
  const ic = h('div', 'hk-kagit-ic');
  ic.dataset.kaydir = '1';
  const metin = h('div', 'hk-kagit-metin');
  ic.appendChild(metin);
  kagit.appendChild(ic);
  sahne.appendChild(kagit);
  sk.govde.appendChild(sahne);

  const yapi = mektupKur(md, metin);
  let yaziT0 = 0;
  let yaziyor = false;
  let bitti = false;
  let sonDokunma = 0;
  let sonIleri = 0;
  ic.addEventListener('touchstart', () => { sonDokunma = performance.now(); }, { passive: true });
  ic.addEventListener('wheel', () => { sonDokunma = performance.now(); }, { passive: true });

  function simdikiKelime(gecen) {
    const g = yapi.gecikme;
    let lo = 0, hi = g.length - 1, s = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (g[m] <= gecen) { s = m; lo = m + 1; } else hi = m - 1; }
    return s;
  }

  function takip() {
    if (!yaziyor) return;
    const gecen = performance.now() - yaziT0;
    const i = simdikiKelime(gecen);
    if (i >= 0 && performance.now() - sonDokunma > 3500) {
      const el = yapi.kelimeEl[i];
      const y = el.offsetTop;
      if (y + el.offsetHeight > ic.scrollTop + ic.clientHeight * 0.7) {
        ic.scrollTo({ top: Math.max(0, y - ic.clientHeight * 0.42), behavior: 'smooth' });
      }
    }
    if (gecen > yapi.sure) bitir();
  }

  function bitir() {
    if (bitti) return;
    bitti = true;
    yaziyor = false;
    kagit.classList.add('hk-kagit-bitti');
    z.sonra(1500, () => ctx.bekliyor(true));
  }

  async function akis() {
    await baslikGirisi(sk, bolum, z, { bekleme: 1300 });
    zarfKap.classList.add('hk-zarf-gorunur');
    await z.bekle(2000);
    // muhur kirilir
    const mr = muhur.getBoundingClientRect();
    muhur.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }],
      { duration: 500, easing: 'ease-out', fill: 'forwards' });
    ctx.efekt.patlat(mr.left + mr.width / 2, mr.top + mr.height / 2, { adet: 12, guc: 0.6 });
    await z.bekle(250);
    // kapak acilir
    kapak.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }],
      { duration: 900, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    z.sonra(450, () => kapak.classList.add('hk-zarf-kapak-arkada'));
    await z.bekle(800);
    // kart zarftan yukselir
    const zh = zarf.offsetHeight;
    kart.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-zh * 0.62}px)` }],
      { duration: 1000, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'forwards' });
    await z.bekle(1150);
    // kart buyuyup kagida donusur
    const kr = kart.getBoundingClientRect();
    const pr = kagit.getBoundingClientRect();
    const olcek = kr.width / pr.width;
    const dx = kr.left + kr.width / 2 - (pr.left + pr.width / 2);
    const dy = kr.top + kr.height / 2 - (pr.top + pr.height / 2);
    kagit.classList.add('hk-kagit-gorunur');
    kagit.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${olcek})`, opacity: 0 },
      { opacity: 1, offset: 0.3 },
      { transform: 'none', opacity: 1 },
    ], { duration: 1100, easing: 'cubic-bezier(.3,.7,.2,1)' });
    zarfKap.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(120px) scale(.9)' }],
      { duration: 900, easing: 'ease-in', fill: 'forwards' });
    await z.bekle(1200);
    zarfKap.remove();
    // yazi baslar
    yaziT0 = performance.now();
    yaziyor = true;
    metin.classList.add('hk-oynat');
    z.aralik(400, takip);
  }

  return {
    el: sk.el,
    basla() { akis(); },
    ileri() {
      if (bitti) return false;
      if (yaziyor) {
        // yazarken dokunus mektubu atlatmaz; hizli iki dokunus hepsini gosterir
        const simdi = performance.now();
        if (simdi - sonIleri < 1200) { metin.classList.add('hk-hemen'); bitir(); }
        sonIleri = simdi;
        return true;
      }
      z.simdi();
      return true;
    },
    bitir() { z.iptal(); },
  };
}
