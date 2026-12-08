// api.js - Ajan B. Notlar sunucusu (Cloudflare Worker) istemcisi. Sozlesme: docs/plan-2.md.
import { API } from './ayar.js';

export class BaglantiHatasi extends Error {
  constructor(mesaj, durum = 0) { super(mesaj); this.durum = durum; }
}

let erisim = '';
export function erisimAyarla(e) { erisim = e || ''; }

async function istek(yol, { method = 'GET', govde, yetkisiz = false, sure = 12000 } = {}) {
  if (!erisim && !yetkisiz) throw new BaglantiHatasi('erisim yok', 401);
  const iptal = new AbortController();
  const zaman = setTimeout(() => iptal.abort(), sure);
  let r;
  try {
    const basliklar = {};
    if (!yetkisiz) basliklar['X-Erisim'] = erisim;
    if (govde !== undefined) basliklar['Content-Type'] = 'application/json';
    r = await fetch(API + yol, {
      method, headers: basliklar, signal: iptal.signal, cache: 'no-store', mode: 'cors',
      body: govde === undefined ? undefined : JSON.stringify(govde),
    });
  } catch (h) {
    throw new BaglantiHatasi(h?.name === 'AbortError' ? 'zaman asimi' : 'ag hatasi');
  } finally {
    clearTimeout(zaman);
  }
  if (!r.ok) throw new BaglantiHatasi('sunucu ' + r.status, r.status);
  return r.json();
}

export const notlariAl = (once) => istek('/notlar' + (once ? '?once=' + encodeURIComponent(once) : ''));
export const notGonder = (kim, iv, veri) => istek('/notlar', { method: 'POST', govde: { kim, iv, veri } });
export const vapidAl = () => istek('/vapid', { yetkisiz: true });
export const abonelikGonder = (kim, abonelik) => istek('/abonelik', { method: 'POST', govde: { kim, abonelik } });
export const dusunduGonder = (kim) => istek('/dusunuyorum', { method: 'POST', govde: { kim } });
export const dusunceleriAl = () => istek('/dusunuyorum');
export const planlariAl = () => istek('/planlar');
export const planGonder = (kim, iv, veri, bildirim) => istek('/planlar', { method: 'POST', govde: { kim, iv, veri, bildirim } });
export const planOnayla = (id, kim, bildirim) => istek('/planlar/onay', { method: 'POST', govde: { id, kim, bildirim } });
