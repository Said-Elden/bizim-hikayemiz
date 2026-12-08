// planlar.js - "Date" sekmesi: fikir sec, gun ve saat sec, digerine bildirim gitsin; digeri "Varım" diye onaylar.
// Plan icerigi notlar gibi istemcide sifrelenir (not anahtari). Bildirim metni sunucudan gecer, saklanmaz.
import { el, SIMGE, AYLAR, ADLAR, digeri, kimOku, kimSecici } from './yardimci.js';
import { planlariAl, planGonder, planOnayla } from './api.js';
import { sifrele, coz } from './notlar.js';

const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export const FIKIRLER = [
  { simge: '🌅', ad: 'Sahilde gün batımı' },
  { simge: '🧺', ad: 'Piknik' },
  { simge: '🍳', ad: 'Uzun bir kahvaltı' },
  { simge: '🎬', ad: 'Sinemaya gidelim' },
  { simge: '🛋️', ad: 'Evde film gecesi' },
  { simge: '🍝', ad: 'Birlikte yemek yapalım' },
  { simge: '☕', ad: 'Yeni bir kafe keşfi' },
  { simge: '🍰', ad: 'Tatlıcı turu' },
  { simge: '🍦', ad: 'Dondurma ve yürüyüş' },
  { simge: '🎳', ad: 'Bowling' },
  { simge: '🎡', ad: 'Lunapark' },
  { simge: '🖼️', ad: 'Müze ya da sergi' },
  { simge: '📚', ad: 'Kitapçı gezmek' },
  { simge: '🎲', ad: 'Kutu oyunu gecesi' },
  { simge: '🎤', ad: 'Karaoke' },
  { simge: '📸', ad: 'Fotoğraf yürüyüşü' },
  { simge: '✨', ad: 'Yıldızları izlemek' },
  { simge: '🚗', ad: 'Günübirlik kaçamak' },
];

function gunYazisi(tarih, saat) {
  const d = new Date(`${tarih}T${saat || '00:00'}`);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${AYLAR[d.getMonth()]} ${GUNLER[d.getDay()]}${saat ? ' ' + saat : ''}`;
}
const iki = (n) => String(n).padStart(2, '0');
const yerelTarih = (d) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;

export function planlarKur(ortam) {
  const anahtar = ortam.notAnahtari;
  const p = el('section', { sinif: 'planlar', 'aria-label': 'Date' });
  const kaydir = el('div', { sinif: 'ana-kaydir' });
  p.append(kaydir);
  kaydir.append(el('header', { sinif: 'ana-baslik' }, el('p', { sinif: 'ana-ust-etiket', metin: 'ne yapalım' }), el('h1', { metin: 'Date' })));

  const secim = el('div', { sinif: 'kart plan-kim', hidden: true });
  const yaklasan = el('div', { sinif: 'plan-liste' });
  const durum = el('p', { sinif: 'plan-durum', 'aria-live': 'polite' });
  const izgara = el('div', { sinif: 'plan-izgara' });
  const gecmisBaslik = el('h2', { sinif: 'ana-ara-baslik', metin: 'Yaptıklarımız', hidden: true });
  const gecmis = el('div', { sinif: 'plan-liste plan-gecmis' });
  kaydir.append(secim, yaklasan, durum,
    el('h2', { sinif: 'ana-ara-baslik', metin: 'Bir fikir seç' }), izgara,
    gecmisBaslik, gecmis);

  // --- fikir kartlari ---
  for (const f of FIKIRLER) {
    izgara.append(el('button', { type: 'button', sinif: 'plan-fikir', onclick: () => formAc(f) },
      el('span', { sinif: 'plan-fikir-simge', metin: f.simge }), el('span', { sinif: 'plan-fikir-ad', metin: f.ad })));
  }
  izgara.append(el('button', { type: 'button', sinif: 'plan-fikir plan-fikir-kendi', onclick: () => formAc(null) },
    el('span', { sinif: 'plan-fikir-simge', metin: '💡' }), el('span', { sinif: 'plan-fikir-ad', metin: 'Kendi fikrim' })));

  // --- form (alttan acilan kart) ---
  const perde = el('div', { sinif: 'plan-perde', hidden: true, onclick: (e) => { if (e.target === perde) formKapat(); } });
  const formBaslik = el('p', { sinif: 'plan-form-baslik' });
  const kendiAlan = el('input', { type: 'text', sinif: 'plan-girdi', maxlength: '60', placeholder: 'Ne yapalım?', 'aria-label': 'Fikrin' });
  const tarihAlan = el('input', { type: 'date', sinif: 'plan-girdi', 'aria-label': 'Gün' });
  const saatAlan = el('input', { type: 'time', sinif: 'plan-girdi', value: '19:00', 'aria-label': 'Saat' });
  const notAlan = el('input', { type: 'text', sinif: 'plan-girdi', maxlength: '120', placeholder: 'Bir not eklemek ister misin? (isteğe bağlı)', 'aria-label': 'Not' });
  const formDurum = el('p', { sinif: 'plan-form-durum', 'aria-live': 'polite' });
  const planla = el('button', { type: 'button', sinif: 'plan-planla' }, 'Planla 💛');
  const vazgec = el('button', { type: 'button', sinif: 'plan-vazgec', onclick: () => formKapat() }, 'Vazgeç');
  const kendiSatir = el('label', { sinif: 'plan-etiket' }, el('span', { metin: 'Fikrin' }), kendiAlan);
  perde.append(el('div', { sinif: 'plan-form kart', role: 'dialog', 'aria-label': 'Date planla' },
    formBaslik, kendiSatir,
    el('div', { sinif: 'plan-iki' },
      el('label', { sinif: 'plan-etiket' }, el('span', { metin: 'Gün' }), tarihAlan),
      el('label', { sinif: 'plan-etiket' }, el('span', { metin: 'Saat' }), saatAlan)),
    el('label', { sinif: 'plan-etiket' }, el('span', { metin: 'Not' }), notAlan),
    formDurum, el('div', { sinif: 'plan-form-dugmeler' }, vazgec, planla)));
  ortam.kok.append(perde);

  let secili = null;
  function formAc(f) {
    if (!kimOku()) { kaydir.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    secili = f;
    formBaslik.textContent = f ? `${f.simge} ${f.ad}` : '💡 Kendi fikrin';
    kendiSatir.hidden = !!f;
    kendiAlan.value = '';
    const bugun = yerelTarih(new Date());
    tarihAlan.min = bugun;
    if (!tarihAlan.value || tarihAlan.value < bugun) tarihAlan.value = bugun;
    notAlan.value = '';
    formDurum.textContent = '';
    planla.disabled = false;
    perde.hidden = false;
    void perde.offsetWidth; // gecis animasyonu baslasin
    perde.classList.add('plan-perde-acik');
  }
  function formKapat() {
    perde.classList.remove('plan-perde-acik');
    setTimeout(() => { perde.hidden = true; }, 260);
  }

  planla.addEventListener('click', async () => {
    const k = kimOku();
    const fikir = secili ? secili.ad : kendiAlan.value.trim();
    const simge = secili ? secili.simge : '💡';
    if (!k) return;
    if (!fikir) { formDurum.textContent = 'Ne yapmak istediğini yaz'; kendiAlan.focus(); return; }
    if (!tarihAlan.value) { formDurum.textContent = 'Bir gün seç'; return; }
    if (!anahtar) { formDurum.textContent = 'Anahtar yok, uygulamayı yeniden aç'; return; }
    planla.disabled = true;
    formDurum.textContent = 'Gönderiliyor...';
    const icerik = { fikir, simge, tarih: tarihAlan.value, saat: saatAlan.value || '', not: notAlan.value.trim() };
    try {
      const { iv, veri } = await sifrele(anahtar, JSON.stringify(icerik));
      const bildirim = `${simge} ${fikir} · ${gunYazisi(icerik.tarih, icerik.saat)}`;
      const c = await planGonder(k, iv, veri, bildirim);
      planlar.set(c.id, { id: c.id, kim: k, zaman: c.zaman, onay: 0, ...icerik });
      ciz();
      formKapat();
      durum.textContent = `Planlandı, ${ADLAR[digeri(k)]}'${k === 'said' ? 'ya' : 'e'} haber gitti 💛`;
      setTimeout(() => { durum.textContent = ''; }, 4000);
    } catch {
      formDurum.textContent = 'Gönderemedim, birazdan tekrar dene';
      planla.disabled = false;
    }
  });

  // --- veri ---
  const planlar = new Map();
  async function yenile() {
    try {
      const gelen = await planlariAl();
      for (const r of Array.isArray(gelen) ? gelen : []) {
        const eski = planlar.get(r.id);
        if (eski) { eski.onay = r.onay; continue; }
        try {
          const icerik = JSON.parse(await coz(anahtar, r.iv, r.veri));
          planlar.set(r.id, { id: r.id, kim: r.kim, zaman: r.zaman, onay: r.onay, ...icerik });
        } catch { /* acilamadi: gosterme */ }
      }
      ciz();
    } catch {
      if (!planlar.size) durum.textContent = 'Şu an bağlanamadım, birazdan tekrar dene';
    }
  }

  function kartYap(pl, gecmisMi) {
    const k = kimOku();
    const benim = pl.kim === k;
    const kart = el('article', { sinif: `plan kart${pl.onay ? ' plan-onayli' : ''}${gecmisMi ? ' plan-gecti' : ''}` });
    kart.append(
      el('span', { sinif: 'plan-simge', metin: pl.simge || '💛' }),
      el('div', { sinif: 'plan-govde' },
        el('b', { sinif: 'plan-ad', metin: pl.fikir }),
        el('span', { sinif: 'plan-zaman', metin: gunYazisi(pl.tarih, pl.saat) }),
        pl.not ? el('span', { sinif: 'plan-not', metin: pl.not }) : null,
        el('span', { sinif: 'plan-kim-yazi', metin: benim ? 'Sen seçtin' : `${ADLAR[pl.kim]} seçti` })));
    if (gecmisMi) return kart;
    if (pl.onay) {
      kart.append(el('span', { sinif: 'plan-rozet', metin: benim ? `${ADLAR[digeri(pl.kim)]} varım dedi 💛` : 'Varım dedin 💛' }));
    } else if (!benim && k) {
      const d = el('button', { type: 'button', sinif: 'plan-onay' }, 'Varım 💛');
      d.addEventListener('click', async () => {
        d.disabled = true;
        try {
          await planOnayla(pl.id, k, `${pl.simge || ''} ${pl.fikir} · ${gunYazisi(pl.tarih, pl.saat)}`.trim());
          pl.onay = 1;
          ciz();
        } catch { d.disabled = false; d.textContent = 'Tekrar dene'; }
      });
      kart.append(d);
    } else {
      kart.append(el('span', { sinif: 'plan-rozet plan-bekliyor', metin: 'Cevap bekliyor' }));
    }
    return kart;
  }

  function ciz() {
    const k = kimOku();
    secim.hidden = !!k;
    secim.textContent = '';
    if (!k) secim.append(kimSecici(() => yenile()));
    const simdi = new Date();
    const bugun = yerelTarih(simdi);
    const hepsi = [...planlar.values()];
    const ileri = hepsi.filter((x) => x.tarih >= bugun).sort((a, b) => `${a.tarih}${a.saat}`.localeCompare(`${b.tarih}${b.saat}`));
    const geri = hepsi.filter((x) => x.tarih < bugun).sort((a, b) => `${b.tarih}${b.saat}`.localeCompare(`${a.tarih}${a.saat}`)).slice(0, 12);
    yaklasan.textContent = '';
    if (ileri.length) {
      yaklasan.append(el('h2', { sinif: 'ana-ara-baslik plan-ilk-baslik', metin: 'Sıradaki planlarımız' }));
      for (const pl of ileri) yaklasan.append(kartYap(pl, false));
    }
    gecmis.textContent = '';
    gecmisBaslik.hidden = !geri.length;
    for (const pl of geri) gecmis.append(kartYap(pl, true));
  }

  document.addEventListener('ana-kim-degisti', ciz);
  ciz();
  let zaman = 0;

  return {
    el: p,
    gorunurluk(aktif, anaGorunur) {
      clearInterval(zaman);
      if (anaGorunur) { yenile(); zaman = setInterval(yenile, 60000); }
    },
    en_ust() { kaydir.scrollTo({ top: 0, behavior: 'smooth' }); },
  };
}
