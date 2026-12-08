// yardimci.js - Ajan B. Kucuk ortak yardimcilar.

export function el(etiket, ozellik = {}, ...cocuklar) {
  const e = document.createElement(etiket);
  for (const [k, v] of Object.entries(ozellik)) {
    if (v == null || v === false) continue;
    if (k === 'sinif') e.className = v;
    else if (k === 'metin') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of cocuklar.flat()) if (c != null && c !== false) e.append(c);
  return e;
}

export function baytBase64(b) {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
export function base64Bayt(s) {
  const ikili = atob(s);
  const b = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) b[i] = ikili.charCodeAt(i);
  return b;
}
export function base64urlBayt(s) {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  return base64Bayt(t + '==='.slice((t.length + 3) % 4));
}

export function yerelOku(ad, varsayilan = null) {
  try { const v = localStorage.getItem(ad); return v == null ? varsayilan : v; } catch { return varsayilan; }
}
export function yerelYaz(ad, deger) {
  try { if (deger == null) localStorage.removeItem(ad); else localStorage.setItem(ad, deger); } catch { /* gizli mod */ }
}

export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const gunBasi = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
export function gunEtiketi(zaman, simdi = new Date()) {
  const d = new Date(zaman);
  const fark = Math.round((gunBasi(simdi) - gunBasi(d)) / 86400000);
  if (fark === 0) return 'Bugün';
  if (fark === 1) return 'Dün';
  const s = `${d.getDate()} ${AYLAR[d.getMonth()]}`;
  return d.getFullYear() === simdi.getFullYear() ? s : `${s} ${d.getFullYear()}`;
}
export function saatEtiketi(zaman) {
  const d = new Date(zaman);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

export const ADLAR = { said: 'Said', semiha: 'Semiha' };
export const digeri = (kim) => (kim === 'said' ? 'semiha' : 'said');
export const kimOku = () => { const k = yerelOku('kim'); return k === 'said' || k === 'semiha' ? k : null; };

// "Bu telefon kimin?" kucuk secici (Notlar disindaki sekmeler icin). Secince sonra() cagrilir.
export function kimSecici(sonra) {
  const sec = (k) => () => { yerelYaz('kim', k); document.dispatchEvent(new CustomEvent('ana-kim-degisti')); sonra?.(); };
  return el('div', { sinif: 'kim-kucuk' },
    el('p', { metin: 'Önce bu telefonun kimin olduğunu seç' }),
    el('div', { sinif: 'kim-dugmeler' },
      el('button', { type: 'button', sinif: 'kim-dugme', onclick: sec('semiha') }, el('b', { metin: 'Semiha' })),
      el('button', { type: 'button', sinif: 'kim-dugme', onclick: sec('said') }, el('b', { metin: 'Said' }))));
}

export const SIMGE = {
  kalp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3C7 16.7 3.2 13.6 3.2 9.3 3.2 6.6 5.3 4.6 7.8 4.6c1.7 0 3.2 1 4.2 2.4 1-1.4 2.5-2.4 4.2-2.4 2.5 0 4.6 2 4.6 4.7 0 4.3-3.8 7.4-8.8 11z"/></svg>',
  foto: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/></svg>',
  zarf: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7l7.5 6 7.5-6"/></svg>',
  oynat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.2v11.6c0 .6.7 1 1.2.6l8.4-5.8c.4-.3.4-.9 0-1.2L9.7 5.6c-.5-.4-1.2 0-1.2.6z"/></svg>',
  gonder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5.5M6 11.5l6-6 6 6"/></svg>',
  kapat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11m0-11l-11 11"/></svg>',
  zil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z"/><path d="M10 20.2a2.2 2.2 0 0 0 4 0"/></svg>',
  takvim: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3.5v4M16 3.5v4"/><path d="M12 17.2c-1.9-1.3-3.2-2.3-3.2-3.7 0-.9.7-1.6 1.6-1.6.7 0 1.2.4 1.6.9.4-.5.9-.9 1.6-.9.9 0 1.6.7 1.6 1.6 0 1.4-1.3 2.4-3.2 3.7z"/></svg>',
  paylas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14.5V4M8 7.5l4-4 4 4"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>',
};
