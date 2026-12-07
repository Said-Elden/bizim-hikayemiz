// kilit.js - Ajan 1. Sifre ekrani, anahtar turetme, ses kilidini acma, 'kilit-acildi' olayi.
import { anahtarTuret, coz, normalizeSifre } from './kripto.js';

const kok = document.getElementById('kilit');
const hikaye = document.getElementById('hikaye');
const haneler = [...kok.querySelectorAll('.hane')];
const ipucu = kok.querySelector('.kilit-ipucu');
const orta = kok.querySelector('.kilit-orta');
const simge = kok.querySelector('.kilit-simge');
const tuslar = kok.querySelector('.kilit-tuslar');
const durum = document.getElementById('kilit-durum');

const HANE = 8;
const IPUCLARI = ['İpucu: bizim günümüz 💛', "Kasım'ı hatırla...", 'Bir yıl önce bugün gibi...'];
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

let rakamlar = '';
let mesgul = false;
let yanlisSayisi = 0;

// ---------- veri: sayfa acilir acilmaz onden yuklenir ----------
function base64Bayt(s) {
  const ikili = atob(s);
  const b = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) b[i] = ikili.charCodeAt(i);
  return b;
}
function veriYukle() {
  const s = (async () => {
    const r = await fetch('veri/kilit.json');
    if (!r.ok) throw new Error('kilit.json ' + r.status);
    const kilit = await r.json();
    const m = await fetch('veri/' + (kilit.dogrulama || 'manifest.bin'));
    if (!m.ok) throw new Error('manifest ' + m.status);
    return { tur: kilit.tur, tuz: base64Bayt(kilit.tuz), manifestBin: new Uint8Array(await m.arrayBuffer()) };
  })();
  s.catch(() => {});
  return s;
}
let veriSozu = veriYukle();

// ---------- ses: iOS kilidi kullanici dokunusu icinde acilir ----------
let sesBaglami = null;
let sessizCalindi = false;
function sesKilidiniAc() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!sesBaglami) sesBaglami = new AC();
    if (sesBaglami.state !== 'running') sesBaglami.resume().catch(() => {});
    if (!sessizCalindi) {
      const b = sesBaglami.createBuffer(1, 1, 22050);
      const k = sesBaglami.createBufferSource();
      k.buffer = b; k.connect(sesBaglami.destination); k.start(0);
      sessizCalindi = true;
    }
    kilitMuzigiBaslat();
  } catch (_) {}
}

// ---------- kilit muzigi: ilk dokunusta, ayni AudioContext ile, dongude ve yavas yukselerek ----------
// site/muzik/kilit.m4a sifresizdir (sifreden once calar). Yoksa / cozulemezse sessizce gecilir.
const kilitMuzik = { basladi: false, bitti: false, kazanc: null, kaynak: null };
function kilitMuzikDurumu(d) { document.documentElement.dataset.kilitMuzik = d; }
function kilitMuzigiBaslat() {
  if (kilitMuzik.basladi || !sesBaglami) return;
  kilitMuzik.basladi = true;
  kilitMuzikDurumu('yukleniyor');
  (async () => {
    try {
      const r = await fetch('muzik/kilit.m4a');
      if (!r.ok) return kilitMuzikDurumu('yok');
      const tampon = await sesBaglami.decodeAudioData(await r.arrayBuffer());
      if (kilitMuzik.bitti) return kilitMuzikDurumu('sondu');
      let sessiz = false;
      try { sessiz = localStorage.getItem('hk-sessiz') === '1'; } catch (_) {}
      const kazanc = sesBaglami.createGain();
      kazanc.connect(sesBaglami.destination);
      const kaynak = sesBaglami.createBufferSource();
      kaynak.buffer = tampon; kaynak.loop = true; kaynak.connect(kazanc);
      const t = sesBaglami.currentTime;
      kazanc.gain.setValueAtTime(0, t);
      kazanc.gain.linearRampToValueAtTime(sessiz ? 0 : 1, t + 3);
      kaynak.start(t);
      Object.assign(kilitMuzik, { kazanc, kaynak });
      kilitMuzikDurumu(sessiz ? 'sessiz' : 'caliyor');
    } catch (_) { kilitMuzikDurumu('yok'); }
  })();
}
function kilitMuzigiSondur(sn = 2) {
  kilitMuzik.bitti = true;
  const { kazanc, kaynak } = kilitMuzik;
  if (!kazanc || !sesBaglami) return;
  try {
    const t = sesBaglami.currentTime;
    kazanc.gain.cancelScheduledValues(t);
    kazanc.gain.setValueAtTime(kazanc.gain.value, t);
    kazanc.gain.linearRampToValueAtTime(0, t + sn);
    // Bellek: cozulmus tampon (~40 MB) hikaye sarkilarina yer acsin diye referanslar birakilir.
    kaynak.onended = () => {
      kaynak.disconnect(); kazanc.disconnect();
      kilitMuzik.kaynak = null; kilitMuzik.kazanc = null;
      kilitMuzikDurumu('sondu');
    };
    kaynak.stop(t + sn + 0.05);
    kilitMuzikDurumu('sonuyor');
  } catch (_) {}
}

// ---------- ana ekrana ekle ipucu ----------
// iPhone'da "yukle" dugmesi yapilamaz (Apple izin vermiyor); sadece nasil eklenecegi gosterilir.
(function anaEkranIpucu() {
  const p = document.querySelector('.kilit-ekle');
  if (!p) return;
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const uygulama = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (!ios || uygulama) return;
  const paylas = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const uygulamaIci = /Instagram|FBAN|FBAV|WhatsApp|Telegram|Snapchat|TikTok|Line\//.test(ua);
  p.innerHTML = uygulamaIci
    ? 'Uygulama gibi açmak için bu sayfayı <b>Safari</b>\'de aç'
    : 'Uygulama olarak: ' + paylas + ' <b>Paylaş</b> › <b>Ana Ekrana Ekle</b>';
  p.hidden = false;
})();

// ---------- gosterge ----------
function ciz(yeniIndeks = -1) {
  haneler.forEach((h, i) => {
    const dolu = i < rakamlar.length;
    h.classList.toggle('dolu', dolu);
    h.classList.toggle('siradaki', i === rakamlar.length && !mesgul);
    if (dolu) {
      if (i === yeniIndeks || !h.firstElementChild) {
        h.replaceChildren(Object.assign(document.createElement('b'), { textContent: rakamlar[i] }));
      }
    } else if (h.firstElementChild && !h.classList.contains('cikiyor')) {
      h.replaceChildren();
    }
  });
}

function haneyiCikar(i) {
  const h = haneler[i];
  if (!h.firstElementChild) return;
  h.classList.add('cikiyor');
  setTimeout(() => { h.classList.remove('cikiyor'); if (i >= rakamlar.length) h.replaceChildren(); }, 220);
}

function ipucuGoster(metin, vurgu = false) {
  const eski = ipucu.querySelector('span:not(.giden)');
  if (eski && eski.textContent === metin) return;
  if (eski) { eski.classList.add('giden'); setTimeout(() => eski.remove(), 500); }
  const yeni = document.createElement('span');
  yeni.className = 'gelen' + (vurgu ? ' vurgu' : '');
  yeni.textContent = metin;
  ipucu.append(yeni);
}

// ---------- giris ----------
function rakamEkle(d) {
  if (mesgul || rakamlar.length >= HANE) return;
  sesKilidiniAc();
  rakamlar += d;
  ciz(rakamlar.length - 1);
  if (rakamlar.length === HANE) dene();
}
function sil() {
  if (mesgul || !rakamlar.length) return;
  sesKilidiniAc();
  rakamlar = rakamlar.slice(0, -1);
  haneyiCikar(rakamlar.length);
  ciz();
}

function bas(tus) {
  tus.classList.add('basili');
  clearTimeout(tus._t);
  tus._t = setTimeout(() => tus.classList.remove('basili'), 140);
}
tuslar.addEventListener('pointerdown', (e) => {
  const t = e.target.closest('.tus');
  if (t && !mesgul) { t.classList.add('basili'); clearTimeout(t._t); }
});
const birak = (e) => {
  const t = e.target.closest?.('.tus');
  if (t) { clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('basili'), 90); }
};
tuslar.addEventListener('pointerup', birak);
tuslar.addEventListener('pointercancel', birak);
tuslar.addEventListener('pointerleave', birak, true);
// 'click' kullanici etkinlestirmesi sayilir: iOS'ta AudioContext burada acilabilir.
tuslar.addEventListener('click', (e) => {
  const t = e.target.closest('.tus');
  if (!t) return;
  if (t.hasAttribute('data-sil')) sil();
  else rakamEkle(t.dataset.rakam);
});
document.addEventListener('keydown', (e) => {
  if (!kok.isConnected || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^[0-9]$/.test(e.key)) {
    const t = tuslar.querySelector(`[data-rakam="${e.key}"]`);
    if (t && !mesgul) bas(t);
    rakamEkle(e.key);
    e.preventDefault();
  } else if (e.key === 'Backspace') {
    const t = tuslar.querySelector('[data-sil]');
    if (t && !mesgul) bas(t);
    sil();
    e.preventDefault();
  }
});

// ---------- deneme ----------
async function dene() {
  mesgul = true;
  ciz();
  kok.classList.add('hazir', 'bekliyor');
  durum.textContent = 'Kontrol ediliyor';
  const bas0 = performance.now();
  const enAz = () => bekle(Math.max(0, 750 - (performance.now() - bas0)));

  let veri;
  try {
    veri = await veriSozu;
  } catch (_) {
    veriSozu = veriYukle();
    await enAz();
    kok.classList.remove('bekliyor');
    ipucuGoster('Bağlantı yok gibi, internete bağlanıp tekrar dene', true);
    return temizle(false);
  }

  let manifest, key;
  try {
    key = await anahtarTuret(rakamlar, veri.tuz, veri.tur);
    const ham = await coz(key, veri.manifestBin);
    manifest = JSON.parse(new TextDecoder().decode(ham));
  } catch (_) {
    await enAz();
    kok.classList.remove('bekliyor');
    return yanlis();
  }
  await enAz();
  kok.classList.remove('bekliyor');
  ac(key, manifest, notBilgileri(rakamlar));
}

async function temizle(titret) {
  if (titret) {
    orta.classList.remove('titre'); void orta.offsetWidth; orta.classList.add('titre');
  }
  await bekle(titret ? 650 : 200);
  for (let i = HANE - 1; i >= 0; i--) {
    rakamlar = rakamlar.slice(0, i);
    haneyiCikar(i);
    await bekle(26);
  }
  rakamlar = '';
  await bekle(160);
  kok.classList.remove('yanlis');
  orta.classList.remove('titre');
  mesgul = false;
  ciz();
}

function yanlis() {
  yanlisSayisi++;
  kok.classList.add('yanlis');
  durum.textContent = 'Olmadı, tekrar dene';
  ipucuGoster(IPUCLARI[(yanlisSayisi - 1) % IPUCLARI.length], true);
  return temizle(true);
}

// ---------- dosyaAl: 'f-07.bin' -> cozulmus blob: URL (onbellekli) ----------
function dosyaAlYap(key, manifest) {
  const mimeler = new Map();
  for (const grup of [manifest.fotolar, manifest.sarkilar]) {
    for (const k of Object.values(grup || {})) mimeler.set(k.dosya, k.mime);
  }
  const onbellek = new Map();
  return function dosyaAl(dosya) {
    if (!onbellek.has(dosya)) {
      const s = (async () => {
        const r = await fetch('veri/' + encodeURIComponent(dosya));
        if (!r.ok) throw new Error(`${dosya} yüklenemedi (${r.status})`);
        const bayt = await coz(key, new Uint8Array(await r.arrayBuffer()));
        return URL.createObjectURL(new Blob([bayt], { type: mimeler.get(dosya) || 'application/octet-stream' }));
      })();
      onbellek.set(dosya, s);
      s.catch(() => onbellek.delete(dosya));
    }
    return onbellek.get(dosya);
  };
}

// ---------- notlar (Ajan B): erisim belirteci ve not anahtari ----------
// erisim = hex(PBKDF2-SHA256(sifre, "bizim-notlar-erisim-v1", 100000, 256 bit)) -> sunucuya X-Erisim basligi.
// notAnahtari: sabit tuzlu ayri AES-GCM anahtari. Icerik anahtari kullanilmaz, cunku hazirla.mjs her
// calistiginda tuzu yeniler; notlar icerik anahtariyla sifrelenseydi her yeniden hazirlamada eski notlar acilamazdi.
async function notBilgileri(sifre) {
  try {
    const subtle = crypto.subtle;
    const yaz = (m) => new TextEncoder().encode(m);
    const ham = await subtle.importKey('raw', yaz(normalizeSifre(sifre)), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
    const [bitler, notAnahtari] = await Promise.all([
      subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: yaz('bizim-notlar-erisim-v1'), iterations: 100000 }, ham, 256),
      subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: yaz('bizim-notlar-anahtar-v1'), iterations: 100000 },
        ham, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
    ]);
    const erisim = [...new Uint8Array(bitler)].map((b) => b.toString(16).padStart(2, '0')).join('');
    return { erisim, notAnahtari };
  } catch (_) {
    return { erisim: '', notAnahtari: null };
  }
}

// ---------- acilis: kilit kalbe donusur, atar, patlar, isik yayilir ----------
async function ac(key, manifest, notSozu) {
  durum.textContent = 'Kilit açıldı';
  const dosyaAl = dosyaAlYap(key, manifest);
  if (sesBaglami && sesBaglami.state !== 'running') sesBaglami.resume().catch(() => {});
  kilitMuzigiSondur(2);                 // kalp animasyonu boyunca soner; hikayenin ilk sarkisi temiz baslar

  const r = simge.getBoundingClientRect();
  const hedefY = window.innerHeight * 0.45;
  kok.style.setProperty('--merkez-y', `${hedefY - (r.top + r.height / 2)}px`);
  kok.style.setProperty('--isik-y', `${hedefY}px`);

  kok.classList.add('acik');            // asma kalkar, yazilar ve tuslar sonar, simge ortaya suzulur
  await bekle(560);
  kok.classList.add('donustu');         // kilit kalbe donusur
  await bekle(620);
  kok.classList.add('atiyor');          // kalp iki kez atar
  await bekle(980);
  kok.classList.add('patladi');         // kalp patlar, isik yayilir
  gok.patlat(window.innerWidth / 2, hedefY);
  await bekle(480);

  const { erisim, notAnahtari } = await notSozu; // animasyon sirasinda turetildi, burada beklemez
  hikaye.hidden = false;
  const detail = { manifest, dosyaAl, sesBaglami, erisim, notAnahtari };
  window.kilitDetay = detail;           // olaydan sonra yuklenen modul icin yedek
  document.dispatchEvent(new CustomEvent('kilit-acildi', { detail }));

  kok.classList.add('kapaniyor');
  await bekle(1100);
  gok.dur();
  kok.remove();
}

// ---------- gok: yildizlar, suzulen kalpler, kayan yildiz, patlama ----------
function gokYap(canvas) {
  const ctx = canvas.getContext('2d');
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dpr = 1, raf = 0, son = 0, calisiyor = false, bitti = false;
  let yildizlar = [], kalpler = [], parcalar = [], kayan = null, kayanZaman = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  const kalpYolu = new Path2D('M32 55C19 46 9 38 9 26.5 9 19.5 14.3 14 21 14c4.6 0 8.6 2.6 11 6.4C34.4 16.6 38.4 14 43 14c6.7 0 12 5.5 12 12.5C55 38 45 46 32 55Z');
  function kalpSprite(renk) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d');
    x.translate(16, 14); x.shadowColor = renk; x.shadowBlur = 14; x.fillStyle = renk; x.fill(kalpYolu);
    return c;
  }
  function yildizSprite() {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,250,236,1)'); g.addColorStop(.18, 'rgba(250,232,200,.85)');
    g.addColorStop(.45, 'rgba(233,201,139,.18)'); g.addColorStop(1, 'rgba(233,201,139,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return c;
  }
  const S = { gul: kalpSprite('#e8a0a8'), altin: kalpSprite('#e9c98b'), krem: kalpSprite('#fbf3ea'), yildiz: yildizSprite() };

  function yeniKalp(ilk) {
    return {
      x0: rnd(0, w), y: ilk ? rnd(0, h) : h + rnd(10, 60), s: rnd(8, 20), v: rnd(7, 16),
      faz: rnd(0, 6.28), salinim: rnd(8, 22), a: rnd(.16, .38), don: rnd(-.35, .35),
      sp: Math.random() < .65 ? S.gul : S.altin,
    };
  }
  function boyutla() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!yildizlar.length) {
      const n = Math.min(120, Math.round((w * h) / 4200));
      for (let i = 0; i < n; i++) {
        yildizlar.push({ fx: Math.random(), fy: Math.pow(Math.random(), 1.35), r: rnd(.5, 1.6),
          a: rnd(.35, 1), hiz: rnd(.0006, .0018), faz: rnd(0, 6.28) });
      }
      const k = azHareket ? 5 : Math.round(Math.min(16, Math.max(9, w / 30)));
      for (let i = 0; i < k; i++) kalpler.push(yeniKalp(true));
    }
  }

  function kare(t) {
    raf = calisiyor ? requestAnimationFrame(kare) : 0;
    const dt = Math.min(0.05, (t - (son || t)) / 1000);
    son = t;
    ctx.clearRect(0, 0, w, h);

    // yildizlar
    for (const y of yildizlar) {
      const p = azHareket ? .8 : .55 + .45 * Math.sin(t * y.hiz + y.faz);
      ctx.globalAlpha = y.a * p;
      const r = y.r * 4.5;
      ctx.drawImage(S.yildiz, y.fx * w - r, y.fy * h - r, r * 2, r * 2);
    }

    // kayan yildiz (ara sira)
    if (!azHareket) {
      if (!kayan && t > kayanZaman) {
        kayan = { x: rnd(w * .15, w * .9), y: rnd(h * .03, h * .3), aci: rnd(2.55, 2.85), hiz: rnd(520, 760), omur: 0, sure: rnd(.7, 1.1) };
      }
      if (kayan) {
        kayan.omur += dt;
        const k = kayan.omur / kayan.sure;
        const dx = Math.cos(kayan.aci), dy = Math.sin(kayan.aci);
        const bx = kayan.x + dx * kayan.hiz * kayan.omur, by = kayan.y + dy * kayan.hiz * kayan.omur;
        const uz = 90;
        const g = ctx.createLinearGradient(bx, by, bx - dx * uz, by - dy * uz);
        g.addColorStop(0, 'rgba(251,243,234,.9)'); g.addColorStop(1, 'rgba(251,243,234,0)');
        ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, k));
        ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - dx * uz, by - dy * uz); ctx.stroke();
        if (k >= 1) { kayan = null; kayanZaman = t + rnd(6000, 12000); }
      }
    }

    // suzulen kalpler
    for (let i = 0; i < kalpler.length; i++) {
      const k = kalpler[i];
      k.y -= k.v * dt;
      if (k.y < -40) { kalpler[i] = yeniKalp(false); continue; }
      const x = k.x0 + Math.sin(t * .0005 + k.faz) * k.salinim;
      // ustte ve altta yumusak gorunme
      const kenar = Math.min(1, (h - k.y) / 120, (k.y + 40) / 160);
      ctx.globalAlpha = k.a * Math.max(0, kenar);
      const boy = k.s * 1.5;
      ctx.save();
      ctx.translate(x, k.y); ctx.rotate(k.don + Math.sin(t * .0007 + k.faz) * .12);
      ctx.drawImage(k.sp, -boy / 2, -boy / 2, boy, boy);
      ctx.restore();
    }

    // patlama parcaciklari
    if (parcalar.length) {
      const surt = Math.pow(0.08, dt);
      for (let i = parcalar.length - 1; i >= 0; i--) {
        const p = parcalar[i];
        p.yas += dt;
        if (p.yas >= p.omur) { parcalar.splice(i, 1); continue; }
        p.vx *= surt; p.vy = p.vy * surt - 30 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        const k = p.yas / p.omur;
        ctx.globalAlpha = (1 - k * k) * p.a;
        const boy = p.s * (p.yildiz ? 1 : 1.5) * (1 + k * .3);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.drawImage(p.sp, -boy / 2, -boy / 2, boy, boy);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  function baslat() {
    if (calisiyor || bitti || document.hidden) return;
    calisiyor = true; son = 0; raf = requestAnimationFrame(kare);
  }
  function durdur() { calisiyor = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  boyutla();
  kayanZaman = performance.now() + 3500;
  window.addEventListener('resize', boyutla);
  document.addEventListener('visibilitychange', () => (document.hidden ? durdur() : baslat()));
  baslat();

  return {
    patlat(x, y) {
      const n = azHareket ? 14 : 54;
      for (let i = 0; i < n; i++) {
        const aci = rnd(0, Math.PI * 2), hiz = rnd(160, 620);
        const yildiz = Math.random() < .35;
        parcalar.push({
          x, y, vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz, r: rnd(-.5, .5), vr: rnd(-2, 2),
          s: yildiz ? rnd(8, 16) : rnd(9, 24), yas: 0, omur: rnd(1.1, 1.9), a: rnd(.7, 1), yildiz,
          sp: yildiz ? S.yildiz : [S.gul, S.altin, S.krem][i % 3],
        });
      }
    },
    dur() { bitti = true; durdur(); window.removeEventListener('resize', boyutla); },
  };
}

const gok = gokYap(kok.querySelector('.kilit-gok'));
ciz();
setTimeout(() => kok.classList.add('hazir'), 2600);
