// sahneler/final.js - Ajan 2. Kalp yagmuru, buyuk "Iyi ki", son fotograf, canli sayac. Dokunulan yerde kalpler patlar.
import { h, Zaman, iskelet, harfler, kelimeler, sigdir, fotoImg, sayac } from './ortak.js';

export function olustur(bolum, ctx) {
  const z = new Zaman();
  const sk = iskelet(bolum, 'final');
  sk.ust.remove();
  const W = ctx.en, H = ctx.boy;

  const sutun = h('div', 'hk-fn');
  sk.govde.appendChild(sutun);

  const parcalar = []; // { el, sure, sayac? } sirayla belirir
  let t = 600;
  if (bolum.baslik) {
    const b = h('h1', 'hk-fn-baslik');
    const hr = harfler(bolum.baslik, { baslangic: 0, aralik: 120 });
    b.appendChild(hr.el);
    sutun.appendChild(b);
    parcalar.push({ el: b, t, sure: hr.sure + 500 });
    t += hr.sure + 700;
  }
  if (bolum.altbaslik) {
    const a = h('p', 'hk-fn-alt');
    const k = kelimeler(bolum.altbaslik, { aralik: 170 });
    a.appendChild(k.el);
    sutun.appendChild(a);
    parcalar.push({ el: a, t, sure: k.sure });
    t += k.sure + 1200;
  }

  // foto oncelikli; bir tanesi buyuk cerceveye girer
  const fotoOge = (bolum.ogeler || []).find((o) => o.tip === 'foto' && ctx.foto(o.foto));
  const sayacSayisi = (bolum.ogeler || []).filter((o) => o.tip === 'sayac').length;
  const yaziSayisi = (bolum.ogeler || []).filter((o) => o.metin && o.tip !== 'sayac').length;
  const fotoMaxH = H * Math.max(0.2, 0.36 - yaziSayisi * 0.035 - sayacSayisi * 0.06);

  for (const oge of bolum.ogeler || []) {
    if (oge.tip === 'foto') {
      if (oge !== fotoOge) continue;
      const f = ctx.foto(oge.foto);
      const { w, h: hh } = sigdir(f, Math.min(W * 0.72, 320), fotoMaxH);
      const fig = h('figure', 'hk-fn-foto');
      const cer = h('div', 'hk-fn-cerceve');
      cer.style.width = `${w}px`; cer.style.height = `${hh}px`;
      const img = fotoImg(f);
      img.classList.add('hk-kb', 'hk-kb-yavas');
      cer.appendChild(img);
      fig.appendChild(cer);
      sutun.appendChild(fig);
      parcalar.push({ el: fig, t, sure: 1600 });
      t += 1600;
      if (oge.not) {
        const p = h('p', 'hk-fn-not');
        const k = kelimeler(oge.not, { aralik: 140 });
        p.appendChild(k.el);
        sutun.appendChild(p);
        parcalar.push({ el: p, t, sure: k.sure });
        t += k.sure + 1300;
      }
    } else if (oge.tip === 'sayac') {
      const s = sayac(oge, z, { kucuk: true });
      sutun.appendChild(s.el);
      parcalar.push({ el: s.el, t, sure: 2600, sayac: s });
      t += 3000;
    } else if (oge.metin) {
      const p = h('p', 'hk-fn-yazi');
      const k = kelimeler(oge.metin, { aralik: 130 });
      p.appendChild(k.el);
      sutun.appendChild(p);
      parcalar.push({ el: p, t, sure: k.sure });
      t += k.sure + 1400;
    }
  }

  // son dugmeler: ana sayfaya gec (birincil) ve bastan izle
  const dugmeler = h('div', 'hk-fn-dugmeler');
  const ana = h('button', 'hk-fn-dugme hk-fn-ana');
  ana.type = 'button';
  ana.innerHTML = '<span>Ana sayfamıza geç</span><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  ana.addEventListener('click', (e) => { e.stopPropagation(); ctx.anaEkran?.(); });
  const bastan = h('button', 'hk-fn-dugme hk-fn-bastan');
  bastan.type = 'button';
  bastan.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Baştan izle</span>';
  bastan.addEventListener('click', (e) => { e.stopPropagation(); ctx.bastan(); });
  dugmeler.append(ana, bastan);
  sk.govde.appendChild(dugmeler);

  let bitis = 0;

  function oynat(hemen) {
    for (const p of parcalar) {
      const goster = () => {
        if (p.el.classList.contains('hk-oynat')) return;
        p.el.classList.add('hk-oynat', 'hk-fn-gorunur');
        if (hemen) p.el.classList.add('hk-hemen');
        if (p.sayac) p.sayac.basla(hemen ? 600 : 2400);
      };
      if (hemen) goster(); else z.sonra(p.t, goster);
    }
  }

  return {
    el: sk.el,
    basla() {
      ctx.efekt.kalpYagmuru({ yogunluk: 0.55 });
      oynat(false);
      bitis = performance.now() + t;
      z.sonra(t + 2500, () => dugmeler.classList.add('hk-fn-dugmeler-gorunur'));
    },
    // Son bolum: dokunus akisi hizlandirmaz, sadece dokunulan yerde kalpler patlar.
    ileri(olay) {
      if (olay && olay.clientX != null) ctx.efekt.patlat(olay.clientX, olay.clientY, { adet: 16 });
      else ctx.efekt.patlat(W / 2, H / 2, { adet: 20 });
      return true;
    },
    bitir() { z.iptal(); ctx.efekt.yagmuruDurdur(); },
  };
}
