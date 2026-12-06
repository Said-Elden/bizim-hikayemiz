// Ortak kripto: node (araclar/) ve tarayici (site/js/kripto.js) ayni dosyayi kullanir.
// site/js/kripto.js bu dosyanin birebir kopyasidir (hazirla.mjs kopyalar, test denetler).
// Bicim: [12 bayt IV][AES-256-GCM sifreli veri + 16 bayt etiket]

const IV_BOYU = 12;

// Sadece rakamlari al, GG.AA.YYYY olarak noktala. Eksik girdi kismi noktalanir.
export function normalizeSifre(s) {
  const r = String(s ?? '').replace(/\D/g, '').slice(0, 8);
  let out = r.slice(0, 2);
  if (r.length > 2) out += '.' + r.slice(2, 4);
  if (r.length > 4) out += '.' + r.slice(4, 8);
  return out;
}

export async function anahtarTuret(sifre, tuzBytes, tur) {
  const subtle = globalThis.crypto.subtle;
  const ham = await subtle.importKey(
    'raw', new TextEncoder().encode(normalizeSifre(sifre)), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: tuzBytes, iterations: tur },
    ham, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function sifrele(key, veri) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BOYU));
  const s = new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, veri));
  const out = new Uint8Array(IV_BOYU + s.length);
  out.set(iv, 0);
  out.set(s, IV_BOYU);
  return out;
}

export async function coz(key, paket) {
  const p = paket instanceof Uint8Array ? paket : new Uint8Array(paket);
  if (p.length < IV_BOYU + 16) throw new Error('Sifreli veri cok kisa');
  const iv = p.subarray(0, IV_BOYU);
  const d = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, p.subarray(IV_BOYU));
  return new Uint8Array(d);
}
