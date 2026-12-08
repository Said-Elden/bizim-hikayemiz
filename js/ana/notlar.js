// notlar.js - Ajan B. "Notlar" sekmesi: kim secimi, not yazma (AES-GCM, istemcide sifreli), liste, yenileme.
import { el, SIMGE, ADLAR, digeri, gunEtiketi, saatEtiketi, yerelOku, yerelYaz, baytBase64, base64Bayt } from './yardimci.js';
import { notlariAl, notGonder } from './api.js';
import { bildirimAlani } from './bildirim.js';

const YENILE_MS = 30000;
const SAYFA = 100;
const EN_FAZLA_HARF = 2000;
const BAGLANAMADIM = 'Şu an bağlanamadım, birazdan tekrar dene';

export async function sifrele(anahtar, metin) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const s = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, anahtar, new TextEncoder().encode(metin)));
  return { iv: baytBase64(iv), veri: baytBase64(s) };
}
export async function coz(anahtar, iv, veri) {
  const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64Bayt(iv) }, anahtar, base64Bayt(veri));
  return new TextDecoder().decode(d);
}

export function notlarKur(ortam) {
  const anahtar = ortam.notAnahtari;
  const notlar = new Map();          // id -> { id, kim, zaman, metin | null }
  const hamlar = new Map();          // id -> sunucudan gelen sifreli kayit (onbellek icin)
  let dahaEskiVar = false;
  let yukleniyor = false;
  let ilkYukleme = true;
  let hataVar = false;
  let zaman = 0;
  let aktifGorunur = false;
  const kim = () => { const k = yerelOku('kim'); return k === 'said' || k === 'semiha' ? k : null; };

  // --- iskelet ---
  const p = el('section', { sinif: 'notlar', 'aria-label': 'Notlar' });
  const kaydir = el('div', { sinif: 'ana-kaydir' });
  p.append(kaydir);
  const kimSatiri = el('p', { sinif: 'ana-ust-etiket notlar-kim' });
  kaydir.append(el('header', { sinif: 'ana-baslik' }, kimSatiri, el('h1', { metin: 'Notlarımız' })));

  const secim = el('div', { sinif: 'kim-secim kart', hidden: true });
  const bildirim = bildirimAlani(kim);
  const yazAlan = el('textarea', {
    sinif: 'not-yaz-alan', rows: '2', maxlength: String(EN_FAZLA_HARF), enterkeyhint: 'enter',
    'aria-label': 'Not', autocapitalize: 'sentences', spellcheck: 'true',
  });
  const gonder = el('button', { type: 'button', sinif: 'not-gonder', 'aria-label': 'Gönder', html: SIMGE.gonder, disabled: true });
  const yazDurum = el('p', { sinif: 'not-yaz-durum', 'aria-live': 'polite' });
  const yaz = el('div', { sinif: 'not-yaz kart', hidden: true }, el('div', { sinif: 'not-yaz-satir' }, yazAlan, gonder), yazDurum);
  const durum = el('div', { sinif: 'notlar-durum', hidden: true, 'aria-live': 'polite' });
  const liste = el('div', { sinif: 'not-liste' });
  const eskiDugme = el('button', { type: 'button', sinif: 'not-eski', hidden: true, onclick: () => eskileriYukle() }, 'Daha eski notlar');
  kaydir.append(secim, bildirim.el, yaz, durum, liste, eskiDugme);

  // --- kim secimi ---
  function secimCiz() {
    secim.textContent = '';
    const sec = (k) => () => { yerelYaz('kim', k); document.dispatchEvent(new CustomEvent('ana-kim-degisti')); yenile(); };
    secim.append(
      el('p', { sinif: 'kim-soru', metin: 'Bu telefon kimin?' }),
      el('p', { sinif: 'kim-aciklama', metin: 'Bir kere seçmen yeter. Notlar bu isimle gider.' }),
      el('div', { sinif: 'kim-dugmeler' },
        el('button', { type: 'button', sinif: 'kim-dugme', onclick: sec('semiha') }, el('b', { metin: 'Semiha' }), el('small', { metin: 'benim telefonum' })),
        el('button', { type: 'button', sinif: 'kim-dugme', onclick: sec('said') }, el('b', { metin: 'Said' }), el('small', { metin: 'benim telefonum' }))));
  }
  function kimGuncelle() {
    const k = kim();
    secim.hidden = !!k;
    yaz.hidden = !k;
    kimSatiri.textContent = '';
    if (!k) { secimCiz(); kimSatiri.textContent = 'ikimizin köşesi'; }
    else {
      kimSatiri.append(`${ADLAR[k]} olarak yazıyorsun · `,
        el('button', { type: 'button', sinif: 'kim-degistir', onclick: () => { yerelYaz('kim', null); document.dispatchEvent(new CustomEvent('ana-kim-degisti')); } }, 'değiştir'));
      yazAlan.placeholder = `${ADLAR[digeri(k)]}'${k === 'said' ? 'ya' : 'e'} bir not bırak...`;
    }
    listeCiz();
  }

  // --- yazma ---
  yazAlan.value = yerelOku('not-taslak', '');
  function yazBoyut() {
    yazAlan.style.height = 'auto';
    yazAlan.style.height = Math.min(yazAlan.scrollHeight, 220) + 'px';
    gonder.disabled = !yazAlan.value.trim() || gonder.classList.contains('gidiyor');
  }
  yazAlan.addEventListener('input', () => { yazBoyut(); yerelYaz('not-taslak', yazAlan.value || null); yazDurum.textContent = ''; });
  gonder.addEventListener('click', gonderNot);

  async function gonderNot() {
    const metin = yazAlan.value.trim();
    const k = kim();
    if (!metin || !k || gonder.classList.contains('gidiyor')) return;
    if (!anahtar) { yazDurum.textContent = 'Not anahtarı yok, uygulamayı yeniden aç.'; return; }
    gonder.classList.add('gidiyor');
    gonder.disabled = true;
    yazDurum.textContent = '';
    try {
      const { iv, veri } = await sifrele(anahtar, metin);
      const cevap = await notGonder(k, iv, veri);
      const kayit = { id: cevap.id, kim: k, iv, veri, zaman: cevap.zaman || Date.now() };
      hamlar.set(kayit.id, kayit);
      notlar.set(kayit.id, { id: kayit.id, kim: k, zaman: kayit.zaman, metin, yeni: true });
      yazAlan.value = '';
      yerelYaz('not-taslak', null);
      onbellekYaz();
      listeCiz();
      yazDurum.textContent = 'Gönderildi 💌';
      setTimeout(() => { if (yazDurum.textContent === 'Gönderildi 💌') yazDurum.textContent = ''; }, 2600);
    } catch (h) {
      console.warn('[ana] not gonderilemedi', h?.message);
      yazDurum.textContent = 'Gönderemedim, birazdan tekrar dene. Yazdığın burada duruyor.';
    }
    gonder.classList.remove('gidiyor');
    yazBoyut();
  }

  // --- veri ---
  async function ekle(kayitlar) {
    const yeniler = kayitlar.filter((r) => r && r.id != null && !notlar.has(r.id));
    await Promise.all(yeniler.map(async (r) => {
      hamlar.set(r.id, r);
      let metin = null;
      try { if (anahtar) metin = await coz(anahtar, r.iv, r.veri); } catch { /* baska anahtar */ }
      notlar.set(r.id, { id: r.id, kim: r.kim, zaman: Number(r.zaman) || 0, metin });
    }));
    return yeniler.length;
  }
  function onbellekYaz() {
    const son = [...hamlar.values()].sort((a, b) => b.zaman - a.zaman).slice(0, SAYFA);
    yerelYaz('notlar-onbellek', JSON.stringify(son));
  }
  async function onbellekOku() {
    try { await ekle(JSON.parse(yerelOku('notlar-onbellek', '[]'))); } catch { /* bozuk */ }
  }

  async function yenile() {
    if (yukleniyor) return;
    yukleniyor = true;
    if (ilkYukleme && !notlar.size) durumGoster('yukleniyor');
    try {
      const gelen = await notlariAl();
      const dizi = Array.isArray(gelen) ? gelen : [];
      // sunucuda silinen/olmayanlari temizlemek icin ilk sayfayi esas al
      if (ilkYukleme) { for (const id of [...notlar.keys()]) if (!dizi.some((r) => r.id === id)) { notlar.delete(id); hamlar.delete(id); } }
      await ekle(dizi);
      if (ilkYukleme) dahaEskiVar = dizi.length >= SAYFA;
      ilkYukleme = false;
      hataVar = false;
      onbellekYaz();
      durumGoster(null);
    } catch (h) {
      console.warn('[ana] notlar alinamadi', h?.message);
      hataVar = true;
      durumGoster('hata');
    }
    yukleniyor = false;
    listeCiz();
  }
  async function eskileriYukle() {
    const enEski = [...notlar.values()].reduce((m, n) => Math.min(m, n.zaman), Infinity);
    if (!Number.isFinite(enEski)) return;
    eskiDugme.disabled = true;
    eskiDugme.textContent = 'Yükleniyor...';
    try {
      const gelen = await notlariAl(enEski);
      await ekle(Array.isArray(gelen) ? gelen : []);
      dahaEskiVar = Array.isArray(gelen) && gelen.length >= SAYFA;
    } catch {
      durumGoster('hata');
    }
    eskiDugme.disabled = false;
    eskiDugme.textContent = 'Daha eski notlar';
    listeCiz();
  }

  function durumGoster(tur) {
    durum.textContent = '';
    durum.className = 'notlar-durum';
    if (!tur) { durum.hidden = true; return; }
    durum.hidden = false;
    if (tur === 'yukleniyor') {
      durum.classList.add('notlar-durum-yuk');
      durum.append(el('span', { sinif: 'notlar-nabiz', html: SIMGE.kalp }), el('span', { metin: 'Notlar geliyor...' }));
    } else {
      durum.classList.add('notlar-durum-hata');
      durum.append(el('span', { metin: BAGLANAMADIM }),
        el('button', { type: 'button', sinif: 'notlar-tekrar', onclick: () => yenile() }, 'Tekrar dene'));
    }
  }

  // --- liste ---
  function listeCiz() {
    const k = kim();
    const sirali = [...notlar.values()].sort((a, b) => b.zaman - a.zaman);
    liste.textContent = '';
    eskiDugme.hidden = !dahaEskiVar || !sirali.length;
    if (!sirali.length) {
      if (!ilkYukleme && !hataVar) {
        liste.append(el('div', { sinif: 'not-bos' },
          el('span', { sinif: 'not-bos-simge', html: SIMGE.zarf }),
          el('p', { metin: 'Henüz not yok.' }),
          el('p', { sinif: 'not-bos-alt', metin: k ? 'İlk notu sen bırak, o görünce gülümsesin.' : 'Önce bu telefonun kimin olduğunu seç.' })));
      }
    }
    let sonGun = '';
    const simdi = new Date();
    for (const n of sirali) {
      const gun = gunEtiketi(n.zaman, simdi);
      if (gun !== sonGun) { sonGun = gun; liste.append(el('p', { sinif: 'not-gun', metin: gun })); }
      const benim = k && n.kim === k;
      const kart = el('article', { sinif: `not ${benim ? 'not-benim' : 'not-onun'} not-${n.kim}${n.yeni ? ' not-yeni' : ''}` });
      if (n.metin == null) kart.append(el('p', { sinif: 'not-metin not-acilamadi', metin: 'Bu not açılamadı.' }));
      else kart.append(el('p', { sinif: 'not-metin', metin: n.metin }));
      kart.append(el('p', { sinif: 'not-alt' },
        el('span', { sinif: 'not-kimden', metin: benim ? 'Sen' : (ADLAR[n.kim] || n.kim) }),
        el('span', { metin: saatEtiketi(n.zaman) })));
      n.yeni = false;
      liste.append(kart);
    }
    okunmamisHesapla(sirali);
    const sonNot = sirali.find((n) => n.metin);
    ortam.kok.dispatchEvent(new CustomEvent('ana-son-not', { detail: sonNot || null }));
  }

  function okunmamisHesapla(sirali) {
    const k = kim();
    const son = sirali.length ? sirali[0].zaman : 0;
    if (aktifGorunur) {
      if (son > Number(yerelOku('notlar-son-bakis', '0'))) yerelYaz('notlar-son-bakis', String(son));
      try { navigator.clearAppBadge?.().catch(() => {}); } catch { /* yok */ }
    }
    const bakis = Number(yerelOku('notlar-son-bakis', '0'));
    ortam.okunmamis(!!k && sirali.some((n) => n.kim !== k && n.zaman > bakis));
  }

  // --- zamanlama ---
  function zamanla(acik) {
    clearInterval(zaman);
    if (acik) zaman = setInterval(yenile, YENILE_MS);
  }

  document.addEventListener('ana-kim-degisti', () => { kimGuncelle(); bildirim.ciz(); });
  onbellekOku().then(() => { kimGuncelle(); });
  yazBoyut();

  return {
    el: p,
    gorunurluk(aktif, anaGorunur) {
      const once = aktifGorunur;
      aktifGorunur = aktif;
      zamanla(anaGorunur);
      if (anaGorunur) yenile();
      if (aktif && !once) { bildirim.ciz(); requestAnimationFrame(yazBoyut); listeCiz(); }
    },
    en_ust() { kaydir.scrollTo({ top: 0, behavior: 'smooth' }); },
  };
}
