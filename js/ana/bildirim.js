// bildirim.js - Ajan B. Web Push aboneligi: izin, pushManager.subscribe, POST /abonelik.
import { el, SIMGE, yerelOku, yerelYaz, base64urlBayt } from './yardimci.js';
import { vapidAl, abonelikGonder } from './api.js';

const ipad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || ipad;
export const anaEkrandan = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const destek = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;

async function swKaydi(sure = 5000) {
  if (!('serviceWorker' in navigator)) return null;
  const k = await navigator.serviceWorker.getRegistration().catch(() => null);
  if (!k) return null;
  return Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), sure))]);
}

let vapidSozu = null;
const vapid = () => {
  if (!vapidSozu) { vapidSozu = vapidAl(); vapidSozu.catch(() => { vapidSozu = null; }); }
  return vapidSozu;
};

async function aboneOl(kim) {
  const kayit = await swKaydi();
  if (!kayit) throw new Error('service worker yok');
  let abonelik = await kayit.pushManager.getSubscription();
  if (!abonelik) {
    const { publicKey } = await vapid();
    abonelik = await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64urlBayt(publicKey) });
  }
  await abonelikGonder(kim, abonelik.toJSON());
}

// Notlar sekmesinin ustundeki kucuk bildirim karti. kimAl(): 'said' | 'semiha' | null
export function bildirimAlani(kimAl) {
  const kutu = el('div', { sinif: 'bildirim', hidden: true });
  let mesgul = false;
  let tazelendi = false;

  function ciz(hata = '') {
    kutu.textContent = '';
    const kim = kimAl();
    if (!kim) { kutu.hidden = true; return; }

    if (!anaEkrandan() && (ios || destek())) {
      if (yerelOku('bildirim-ipucu-kapali') === '1') { kutu.hidden = true; return; }
      kutu.hidden = false;
      kutu.className = 'bildirim bildirim-ipucu';
      kutu.append(
        el('span', { sinif: 'bildirim-simge', html: SIMGE.zil }),
        el('div', { sinif: 'bildirim-yazi' },
          el('b', { metin: 'Önce Ana Ekrana ekle' }),
          el('span', {}, 'Not gelince haberin olsun diye: Safari\'de ',
            el('span', { sinif: 'bildirim-paylas', html: SIMGE.paylas }), ' Paylaş > Ana Ekrana Ekle, sonra uygulamayı oradan aç.')),
        el('button', { type: 'button', sinif: 'bildirim-gizle', 'aria-label': 'Gizle', html: SIMGE.kapat,
          onclick: () => { yerelYaz('bildirim-ipucu-kapali', '1'); ciz(); } }));
      return;
    }
    if (!destek()) { kutu.hidden = true; return; }

    const izin = Notification.permission;
    if (izin === 'granted') {
      kutu.hidden = true;
      // her acilista aboneligi sessizce tazele (endpoint degismis olabilir, kim degismis olabilir)
      if (!tazelendi) { tazelendi = true; aboneOl(kim).catch(() => { tazelendi = false; }); }
      return;
    }
    if (izin === 'denied') {
      if (yerelOku('bildirim-red-kapali') === '1') { kutu.hidden = true; return; }
      kutu.hidden = false;
      kutu.className = 'bildirim bildirim-ipucu';
      kutu.append(
        el('span', { sinif: 'bildirim-simge', html: SIMGE.zil }),
        el('div', { sinif: 'bildirim-yazi' }, el('b', { metin: 'Bildirimler kapalı' }),
          el('span', { metin: 'Açmak istersen: Ayarlar > Bildirimler > Semişim.' })),
        el('button', { type: 'button', sinif: 'bildirim-gizle', 'aria-label': 'Gizle', html: SIMGE.kapat,
          onclick: () => { yerelYaz('bildirim-red-kapali', '1'); ciz(); } }));
      return;
    }

    // izin henuz sorulmadi: dugme
    vapid().catch(() => {});
    kutu.hidden = false;
    kutu.className = 'bildirim';
    const dugme = el('button', { type: 'button', sinif: 'bildirim-dugme', onclick: ac }, mesgul ? 'Açılıyor...' : 'Bildirimleri aç');
    if (mesgul) dugme.disabled = true;
    kutu.append(
      el('span', { sinif: 'bildirim-simge', html: SIMGE.zil }),
      el('div', { sinif: 'bildirim-yazi' },
        el('b', { metin: 'Not gelince haberin olsun' }),
        el('span', { metin: hata || 'Sana not yazıldığında telefonun seni dürtsün.' })),
      dugme);
  }

  async function ac() {
    if (mesgul) return;
    mesgul = true;
    let hata = '';
    try {
      // iOS: izin istegi dokunusun icinde, baska await'ten once olmali
      const izin = await Notification.requestPermission();
      if (izin === 'granted') { await aboneOl(kimAl()); tazelendi = true; }
    } catch (h) {
      console.warn('[ana] bildirim aboneligi', h?.message);
      hata = 'Şu an açamadım, birazdan tekrar dene.';
      tazelendi = false;
    }
    mesgul = false;
    ciz(hata);
  }

  return { el: kutu, ciz };
}
