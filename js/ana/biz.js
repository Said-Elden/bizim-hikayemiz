// biz.js - Ajan B. "Biz" sekmesi: birlikte gecen zaman, tekrar izle, gunun fotografi, son not.
import { el, SIMGE, AYLAR, ADLAR, gunEtiketi, saatEtiketi, yerelOku } from './yardimci.js';
import { fotoListesi } from './fotolar.js';

const BASLANGIC = new Date('2025-11-15T00:00:00+03:00');
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

// 15 Kasım 2025'ten bugune takvim farki: yil, ay, gun
function takvimFarki(simdi) {
  let y = simdi.getFullYear() - 2025;
  let a = simdi.getMonth() - 10;
  let g = simdi.getDate() - 15;
  if (g < 0) { a--; g += new Date(simdi.getFullYear(), simdi.getMonth(), 0).getDate(); }
  if (a < 0) { y--; a += 12; }
  return { y, a, g };
}

function sonrakiGun(simdi) {
  const bugun = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate());
  if (simdi.getDate() === 15) return { bugun: true, yildonumu: simdi.getMonth() === 10 };
  let hedef = new Date(simdi.getFullYear(), simdi.getMonth(), 15);
  if (hedef < bugun) hedef = new Date(simdi.getFullYear(), simdi.getMonth() + 1, 15);
  const kalan = Math.round((hedef - bugun) / 86400000);
  return { kalan, ay: hedef.getMonth(), yildonumu: hedef.getMonth() === 10 };
}

// gunun fotografi: tarihe gore sabit, her gun degisir
function gununIndeksi(n, simdi) {
  const anahtar = `${simdi.getFullYear()}-${simdi.getMonth() + 1}-${simdi.getDate()}`;
  let h = 2166136261;
  for (let i = 0; i < anahtar.length; i++) { h ^= anahtar.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % n;
}

export function bizKur(ortam) {
  const p = el('section', { sinif: 'biz', 'aria-label': 'Biz' });
  const kaydir = el('div', { sinif: 'ana-kaydir' });
  p.append(kaydir);

  const tarihSatiri = el('p', { sinif: 'ana-ust-etiket' });
  kaydir.append(el('header', { sinif: 'ana-baslik' }, tarihSatiri, el('h1', { metin: 'Biz' })));

  // --- sayac ---
  const gunSayi = el('span', { sinif: 'biz-gun-sayi' });
  const saat = el('b'), dakika = el('b'), saniye = el('b');
  const birim = (b, ad) => el('span', { sinif: 'biz-birim' }, b, el('small', { metin: ad }));
  const ozet = el('p', { sinif: 'biz-ozet' });
  const sonraki = el('p', { sinif: 'biz-sonraki' });
  kaydir.append(el('div', { sinif: 'biz-sayac kart' },
    el('p', { sinif: 'biz-sayac-ust', metin: "15 Kasım 2025'ten beri" }),
    el('div', { sinif: 'biz-gun' }, gunSayi, el('span', { sinif: 'biz-gun-ad', metin: 'gündür birlikteyiz' })),
    el('div', { sinif: 'biz-birimler' }, birim(saat, 'saat'), el('i', { metin: ':' }), birim(dakika, 'dakika'), el('i', { metin: ':' }), birim(saniye, 'saniye')),
    ozet, sonraki,
  ));

  // --- tekrar izle ---
  const izle = el('button', { type: 'button', sinif: 'biz-izle', onclick: () => ortam.hikayeBaslat() },
    el('span', { sinif: 'biz-izle-simge', html: SIMGE.oynat }),
    el('span', { sinif: 'biz-izle-yazi' }, el('b', { metin: 'Hikayemizi tekrar izle' }), el('small', { metin: 'sarkılarıyla, baştan sona' })));
  kaydir.append(izle);

  // --- gunun fotografi ---
  const liste = fotoListesi(ortam.manifest);
  const gunFoto = el('figure', { sinif: 'biz-foto' });
  if (liste.length) kaydir.append(el('h2', { sinif: 'ana-ara-baslik', metin: 'Günün fotoğrafı' }), gunFoto);
  let gosterilenGun = '';
  async function fotoCiz(simdi) {
    const g = simdi.toDateString();
    if (!liste.length || g === gosterilenGun) return;
    gosterilenGun = g;
    const f = liste[gununIndeksi(liste.length, simdi)];
    gunFoto.textContent = '';
    const img = el('img', { alt: f.not || 'Günün fotoğrafı', decoding: 'async' });
    const cerceve = el('button', { type: 'button', sinif: 'biz-foto-cerceve', 'aria-label': 'Fotoğrafı büyüt', onclick: () => ortam.fotoGoster?.(f.id) }, img);
    cerceve.style.aspectRatio = `${f.en} / ${f.boy}`;
    gunFoto.append(cerceve);
    if (f.not || f.konum) {
      gunFoto.append(el('figcaption', {},
        f.not ? el('span', { sinif: 'biz-foto-not', metin: f.not }) : null,
        f.konum ? el('span', { sinif: 'biz-foto-konum', metin: f.konum }) : null));
    }
    try {
      img.src = await ortam.dosyaAl(f.dosya);
      await img.decode().catch(() => {});
      cerceve.classList.add('yuklendi');
    } catch (h) {
      console.warn('[ana] gunun fotografi yuklenemedi', h?.message);
    }
  }

  // --- son not ---
  const sonNot = el('button', { type: 'button', sinif: 'biz-son-not kart', hidden: true, onclick: () => ortam.sekmeSec('notlar') });
  kaydir.append(sonNot);
  ortam.kok.addEventListener('ana-son-not', (e) => {
    const n = e.detail;
    if (!n || !n.metin) { sonNot.hidden = true; return; }
    const kim = yerelOku('kim');
    const kimden = n.kim === kim ? 'Senin son notun' : `${ADLAR[n.kim] || ''} yazdı`;
    sonNot.textContent = '';
    sonNot.append(
      el('span', { sinif: 'biz-son-not-ust' }, el('span', { html: SIMGE.zarf }), el('span', { metin: `${kimden} · ${gunEtiketi(n.zaman)} ${saatEtiketi(n.zaman)}` })),
      el('span', { sinif: 'biz-son-not-metin', metin: n.metin }),
      el('span', { sinif: 'biz-son-not-alt', metin: 'Notlara git' }));
    sonNot.hidden = false;
  });

  kaydir.append(el('p', { sinif: 'ana-imza', metin: 'Semiha & Said' }));

  // --- zamanlayici ---
  let zaman = 0;
  const iki = (n) => String(n).padStart(2, '0');
  function guncelle() {
    const simdi = new Date();
    const fark = Math.max(0, simdi - BASLANGIC);
    const gun = Math.floor(fark / 86400000);
    const kalanSn = Math.floor((fark % 86400000) / 1000);
    gunSayi.textContent = gun.toLocaleString('tr-TR');
    saat.textContent = iki(Math.floor(kalanSn / 3600));
    dakika.textContent = iki(Math.floor((kalanSn % 3600) / 60));
    saniye.textContent = iki(kalanSn % 60);
    tarihSatiri.textContent = `${simdi.getDate()} ${AYLAR[simdi.getMonth()]} ${GUNLER[simdi.getDay()]}`;
    const t = takvimFarki(simdi);
    ozet.textContent = [t.y && `${t.y} yıl`, t.a && `${t.a} ay`, t.g && `${t.g} gün`].filter(Boolean).join(', ') || 'Bugün başladık';
    const s = sonrakiGun(simdi);
    sonraki.textContent = s.bugun
      ? (s.yildonumu ? 'Bugün yıl dönümümüz 💛' : 'Bugün bizim günümüz 💛')
      : s.kalan === 1
        ? (s.yildonumu ? 'Yıl dönümümüz yarın 💛' : "Yarın bizim 15'imiz")
        : (s.yildonumu ? `Yıl dönümümüze ${s.kalan} gün var` : `Bir sonraki 15'imize ${s.kalan} gün var`);
    fotoCiz(simdi);
  }
  guncelle();

  return {
    el: p,
    gorunurluk(aktifGorunur) {
      clearInterval(zaman);
      if (aktifGorunur) { guncelle(); zaman = setInterval(guncelle, 1000); }
    },
    en_ust() { kaydir.scrollTo({ top: 0, behavior: 'smooth' }); },
  };
}
