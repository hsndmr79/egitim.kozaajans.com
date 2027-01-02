// Umay Akademi üyelik sunucusu. Kayit: bütün kayıtların durduğu tek SQLite nesnesi (AB içinde).
import { DurableObject } from 'cloudflare:workers';
import YONETIM from './yonetim.html';

const SITE = 'https://egitim.kozaajans.com';
const DIZILER = ['gorev-cuzdan', 'kayip-para-dosyasi', 'gorev-cuzdan-2', 'kayip-para-dosyasi-2', 'yapay-zeka-temel'];
const SAAT = 36e5, GUN = 864e5, YIL = 365 * GUN;
const YONETIM_SURE = 12 * SAAT, GIRIS_SURE = 10 * 6e4;
const GOOGLE = { giris: 'https://accounts.google.com/o/oauth2/v2/auth', jeton: 'https://oauth2.googleapis.com/token' };
const GUVENLIK = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'strict-transport-security': 'max-age=31536000', 'cache-control': 'no-store' };
const json = (kod, v, ek = {}) => new Response(JSON.stringify(v), { status: kod, headers: { ...GUVENLIK, 'content-type': 'application/json; charset=utf-8', ...ek } });
const hata = (kod, yazi) => json(kod, { hata: yazi });
const onaltilik = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rastgele = () => onaltilik(crypto.getRandomValues(new Uint8Array(32)));
const ozet = async s => onaltilik(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const tekSatir = s => (typeof s === 'string' ? s : '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim();
const cokSatir = s => (typeof s === 'string' ? s : '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[^\P{C}\n]/gu, '').replace(/\n{3,}/g, '\n\n').trim();
const b64url = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const jwtOku = j => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const git = (adres, cerez) => new Response(null, { status: 302, headers: { ...GUVENLIK, location: adres, ...(cerez ? { 'set-cookie': cerez } : {}) } });
const epostaAl = s => { const e = tekSatir(s).toLowerCase(); return e.length <= 200 && /^[^\s@<>"&]+@[^\s@<>"&]+\.[^\s@<>"&]{2,}$/.test(e) ? e : ''; };
// Şifre buraya hiç gelmez: tarayıcı 300 bin turluk PBKDF2 sonucunu yollar, burada ayrıca tuzlanıp özetlenir
const ISLENMIS = /^[0-9a-f]{128}$/, sifreYap = async (p, tuz = rastgele()) => tuz + ':' + await ozet(tuz + p);
// Profil resmi tarayıcıda küçültülüp JPEG'e çevrilir; burada yalnız küçük bir JPEG kabul edilir
const RESIM = /^\/9j\/[A-Za-z0-9+/]{100,40000}={0,2}$/;
const adAl = s => [...tekSatir(s)].slice(0, 80).join(''), ilkAd = ad => [...ad.split(' ')[0]].slice(0, 40).join('');
const dersGecerli = d => { const [dizi, no, fazla] = String(d).split('/'); return fazla === undefined && DIZILER.includes(dizi) && (dizi === 'yapay-zeka-temel' ? /^(1?\d|2[0-8])$/ : /^([1-9]|10)$/).test(no); };   // yapay zeka: 0 tanışma, 1-28 ders

export default {
  async fetch(q, env) {
    const u = new URL(q.url), yerel = ['localhost', '127.0.0.1'].includes(u.hostname);
    const izinli = [SITE, ...(env.IZINLI ? env.IZINLI.split(',') : [])], kok = q.headers.get('origin');
    const cors = izinli.includes(kok) ? { 'access-control-allow-origin': kok, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400', vary: 'origin' } : { vary: 'origin' };
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (u.pathname === '/yonetim' && q.method === 'GET') return new Response(YONETIM, { headers: { ...GUVENLIK, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; img-src data:" } });
    if (!/^\/(api|y|google)\//.test(u.pathname)) return hata(404, 'Bulunamadı.');
    let r;
    try {
      const alan = env.KAYIT.jurisdiction && !yerel ? env.KAYIT.jurisdiction('eu') : env.KAYIT;
      r = await alan.get(alan.idFromName('akademi')).fetch(q);
    } catch (e) {
      console.error(JSON.stringify({ message: 'cokme ' + u.pathname, hata: String(e?.stack || e).slice(0, 600) }));
      r = hata(500, 'Bir sorun oldu. Biraz sonra yeniden dene.');
    }
    const h = new Headers(r.headers); for (const [a, b] of Object.entries(cors)) h.set(a, b);
    return new Response(r.body, { status: r.status, headers: h });
  }
};

export class Kayit extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql; this.sayac = new Map();
    // kimlik: Google numarasının ya da e-postanın özeti. sifre yalnız e-postayla üye olanda doludur.
    for (const s of [
      'CREATE TABLE IF NOT EXISTS uye(id INTEGER PRIMARY KEY AUTOINCREMENT, kimlik TEXT NOT NULL UNIQUE, sifre TEXT, ad TEXT NOT NULL, ilkad TEXT NOT NULL, eposta TEXT NOT NULL, zaman INTEGER NOT NULL, son INTEGER NOT NULL)',
      'CREATE TABLE IF NOT EXISTS oturum(jeton TEXT PRIMARY KEY, uye INTEGER NOT NULL)',
      'CREATE INDEX IF NOT EXISTS oturum_uye ON oturum(uye)',
      // Google'a gidip dönerken en çok on dakika duran tek kullanımlık kayıtlar
      'CREATE TABLE IF NOT EXISTS gecici(k TEXT PRIMARY KEY, v TEXT NOT NULL, son INTEGER NOT NULL)',
      'CREATE TABLE IF NOT EXISTS yorum(id INTEGER PRIMARY KEY AUTOINCREMENT, uye INTEGER NOT NULL, ders TEXT NOT NULL, metin TEXT NOT NULL, zaman INTEGER NOT NULL, durum TEXT NOT NULL)',
      'CREATE INDEX IF NOT EXISTS yorum_ders ON yorum(ders, durum)',
      'CREATE INDEX IF NOT EXISTS yorum_uye ON yorum(uye)',
      'CREATE TABLE IF NOT EXISTS yonetim(jeton TEXT PRIMARY KEY, son INTEGER NOT NULL)',
      // Yalnız hangi dizinin bittiği ve günü. Sertifikaya yazılan ad ve fotoğraf cihazda kalır, buraya gelmez.
      'CREATE TABLE IF NOT EXISTS sertifika(uye INTEGER NOT NULL, dizi TEXT NOT NULL, tarih TEXT NOT NULL, PRIMARY KEY(uye, dizi))',
      // durum: bekliyor, onayli ya da red (reddedilen resmin verisi silinir)
      'CREATE TABLE IF NOT EXISTS resim(uye INTEGER PRIMARY KEY, veri TEXT NOT NULL, durum TEXT NOT NULL, zaman INTEGER NOT NULL)'
    ]) this.sql.exec(s);
    const ekle = (tablo, sutun, tur) => { if (this.hepsi(`SELECT 1 FROM pragma_table_info('${tablo}') WHERE name = ?`, sutun).length) return false; this.sql.exec(`ALTER TABLE ${tablo} ADD COLUMN ${sutun} ${tur}`); return true; };
    ekle('uye', 'engel', 'INTEGER NOT NULL DEFAULT 0');
    // Yorum, yazıldığı günkü adla görünür: ad sonradan değişince onaylanmış yoruma incelenmemiş ad girmesin
    if (ekle('yorum', 'ad', 'TEXT')) this.sql.exec('UPDATE yorum SET ad = (SELECT ilkad FROM uye WHERE id = yorum.uye)');
    ctx.blockConcurrencyWhile(async () => { if (await ctx.storage.getAlarm() === null) await ctx.storage.setAlarm(Date.now() + GUN); });
  }
  async alarm() {
    const eski = Date.now() - YIL;
    for (const { id } of this.hepsi('SELECT id FROM uye WHERE son < ?', eski)) this.uyeSil(id);
    this.sql.exec('DELETE FROM yonetim WHERE son < ?', Date.now()); this.sql.exec('DELETE FROM gecici WHERE son < ?', Date.now());
    await this.ctx.storage.setAlarm(Date.now() + GUN);
  }
  hepsi(s, ...d) { return this.sql.exec(s, ...d).toArray(); }
  uyeSil(id) { this.ctx.storage.transactionSync(() => { for (const x of ['yorum', 'oturum', 'resim', 'sertifika']) this.sql.exec(`DELETE FROM ${x} WHERE uye = ?`, id); this.sql.exec('DELETE FROM uye WHERE id = ?', id); }); }
  async geciciKoy(k, v, sure = GIRIS_SURE) { this.sql.exec('DELETE FROM gecici WHERE son < ?', Date.now()); this.sql.exec('INSERT INTO gecici(k, v, son) VALUES(?,?,?)', await ozet(k), JSON.stringify(v), Date.now() + sure); }
  async geciciAl(k) { const x = this.hepsi('DELETE FROM gecici WHERE k = ? RETURNING v, son', await ozet(k))[0]; return x && x.son > Date.now() ? JSON.parse(x.v) : null; }
  async oturumAc(id) { const uye = this.hepsi('SELECT ilkad, eposta FROM uye WHERE id = ?', id)[0]; if (!uye) return hata(400, 'Üyelik bulunamadı.'); const jeton = rastgele(); this.sql.exec('INSERT INTO oturum(jeton, uye) VALUES(?,?)', await ozet(jeton), id); return json(200, { jeton, ad: uye.ilkad, eposta: uye.eposta }); }
  // Bir saatlik sayaç, yalnız bellekte. true dönerse sınır dolmuştur.
  doldu(ad, sinir, ekle = 1) {
    const an = Date.now(); if (this.sayac.size > 5000) for (const [k, v] of this.sayac) if (v.bit < an) this.sayac.delete(k);
    let s = this.sayac.get(ad); if (!s || s.bit < an) this.sayac.set(ad, s = { n: 0, bit: an + SAAT });
    if (s.n >= sinir) return true; s.n += ekle; return false;
  }

  async fetch(q) {
    const u = new URL(q.url), p = u.pathname, ip = q.headers.get('cf-connecting-ip') || 'yerel';
    let v = {};
    if (q.method === 'POST') {
      if (!/^application\/json/.test(q.headers.get('content-type') || '')) return hata(415, 'Olmaz.');
      const t = await q.text(); if (t.length > (p === '/api/resim' ? 45000 : 8000)) return hata(413, 'Çok uzun.');
      try { v = JSON.parse(t); } catch { return hata(400, 'Okunamadı.'); }
      if (!v || typeof v !== 'object') return hata(400, 'Okunamadı.');
    } else if (q.method !== 'GET') return hata(405, 'Olmaz.');
    if (p.startsWith('/google/')) return q.method === 'POST' ? hata(405, 'Olmaz.') : this.google(q, u, p.slice(8), ip);
    return p.startsWith('/y/') ? this.yonetim(q, u, p.slice(3), v, ip) : this.acik(q, u, p.slice(5), v, ip);
  }

  sertifikalar(id) { return this.hepsi('SELECT dizi, tarih FROM sertifika WHERE uye = ?', id); }
  async uyeBul(q) {
    const m = /^Bearer ([0-9a-f]{64})$/.exec(q.headers.get('authorization') || ''); if (!m) return null;
    const x = this.hepsi('SELECT u.id, u.ad, u.ilkad, u.eposta, u.zaman, u.son, u.sifre, u.engel, o.jeton FROM oturum o JOIN uye u ON u.id = o.uye WHERE o.jeton = ?', await ozet(m[1]))[0]; if (!x) return null;
    if (Date.now() - x.son > GUN) this.sql.exec('UPDATE uye SET son = ? WHERE id = ?', Date.now(), x.id);
    return x;
  }

  async acik(q, u, is, v, ip) {
    const post = q.method === 'POST';
    if (is === 'durum' && !post) return json(200, { google: await this.googleHazir(u) });
    // Google'dan dönen tek kullanımlık kod, yalnız girişi başlatan tarayıcının bildiği anahtarla oturuma çevrilir
    if (is === 'giris' && post) {
      const x = /^[0-9a-f]{64}$/.test(v.kod) && await this.geciciAl('kod ' + v.kod);
      if (!x || await ozet(String(v.anahtar)) !== x.o) return hata(400, 'Girişin süresi doldu. Yeniden Google ile devam et.');
      return this.oturumAc(x.uye);
    }
    // E-posta ve şifreyle üyelik. Aynı e-postalı Google üyeliğinden ayrıdır, çünkü burada e-posta doğrulanmaz.
    if (is === 'uye' && post) {
      const ad = adAl(v.ad), eposta = epostaAl(v.eposta), an = Date.now();
      if (!ad) return hata(400, 'Adını yaz.'); if (!eposta) return hata(400, 'E-posta adresini kontrol et.');
      if (v.yas !== true) return hata(400, 'Üyelik yalnız 18 yaşından büyükler içindir.'); if (!ISLENMIS.test(v.sifre)) return hata(400, 'Okunamadı.');
      if (this.doldu('uye ' + ip, 60)) return hata(429, 'Çok fazla deneme oldu. Bir saat sonra yeniden dene.');
      const x = this.hepsi('INSERT INTO uye(kimlik, sifre, ad, ilkad, eposta, zaman, son) VALUES(?,?,?,?,?,?,?) ON CONFLICT(kimlik) DO NOTHING RETURNING id', await ozet('eposta/' + eposta), await sifreYap(v.sifre), ad, ilkAd(ad), eposta, an, an)[0];
      return x ? this.oturumAc(x.id) : hata(409, 'Bu e-postayla üyelik var. Giriş yap.');
    }
    if (is === 'gir' && post) {
      const eposta = epostaAl(v.eposta), S = [['gir ' + ip + ' ' + eposta, 10], ['gir-e ' + eposta, 50], ['gir-ip ' + ip, 200]];
      if (!eposta || !ISLENMIS.test(v.sifre)) return hata(400, 'E-posta adresini kontrol et.');
      if (S.some(([a, n]) => this.doldu(a, n, 0))) return hata(429, 'Çok fazla yanlış deneme. Bir saat sonra yeniden dene.');
      const x = this.hepsi('SELECT id, sifre FROM uye WHERE kimlik = ?', await ozet('eposta/' + eposta))[0];
      if (!x || await sifreYap(v.sifre, x.sifre.split(':')[0]) !== x.sifre) { for (const [a, n] of S) this.doldu(a, n); return hata(400, 'E-posta ya da şifre yanlış.'); }
      this.sql.exec('UPDATE uye SET son = ? WHERE id = ?', Date.now(), x.id); return this.oturumAc(x.id);
    }
    // Yönetimin yolladığı yenileme bağlantısı: şifresiz çağrı yalnız e-postayı söyler, şifreyle çağrı kodu tüketir
    if (is === 'yenile' && post) {
      const k = 'sifre ' + v.kod, eski = () => hata(400, 'Bağlantının süresi doldu. Yenisini iste.'); if (!/^[0-9a-f]{64}$/.test(v.kod)) return eski();
      if (v.sifre === undefined) { const x = this.hepsi('SELECT v FROM gecici WHERE k = ? AND son > ?', await ozet(k), Date.now())[0], y = x && this.hepsi('SELECT eposta FROM uye WHERE id = ?', JSON.parse(x.v).uye)[0]; return y ? json(200, y) : eski(); }
      if (!ISLENMIS.test(v.sifre)) return hata(400, 'Okunamadı.');
      const x = await this.geciciAl(k); if (!x) return eski();
      const yeni = await sifreYap(v.sifre); this.sql.exec('UPDATE uye SET sifre = ? WHERE id = ?', yeni, x.uye); this.sql.exec('DELETE FROM oturum WHERE uye = ?', x.uye);
      return this.oturumAc(x.uye);
    }
    const uye = await this.uyeBul(q);
    if (!uye) return hata(401, 'Önce üye ol.');
    if (is === 'ben' && !post) return json(200, { ad: uye.ad, eposta: uye.eposta, zaman: uye.zaman, sifreli: !!uye.sifre, resim: this.hepsi('SELECT veri, durum FROM resim WHERE uye = ?', uye.id)[0] || null, sertifikalar: this.sertifikalar(uye.id),
      yorumlar: this.hepsi('SELECT id, ders, metin, zaman, durum FROM yorum WHERE uye = ? ORDER BY id DESC', uye.id) });
    if (is === 'ad' && post) {
      const ad = adAl(v.ad); if (!ad) return hata(400, 'Adınızı yazın.');
      if (this.doldu('ad ' + uye.id, 10)) return hata(429, 'Çok sık değiştirildi. Bir saat sonra yeniden deneyin.');
      this.sql.exec('UPDATE uye SET ad = ?, ilkad = ? WHERE id = ?', ad, ilkAd(ad), uye.id); return json(200, { ad: ilkAd(ad) });
    }
    if (is === 'sifre' && post) {
      if (!uye.sifre) return hata(400, 'Google ile giriyorsunuz, burada şifreniz yok.'); if (!ISLENMIS.test(v.eski) || !ISLENMIS.test(v.yeni)) return hata(400, 'Okunamadı.');
      if (this.doldu('sifre ' + uye.id, 10, 0)) return hata(429, 'Çok fazla yanlış deneme. Bir saat sonra yeniden deneyin.');
      if (await sifreYap(v.eski, uye.sifre.split(':')[0]) !== uye.sifre) { this.doldu('sifre ' + uye.id, 10); return hata(400, 'Şu anki şifreniz yanlış.'); }
      this.sql.exec('UPDATE uye SET sifre = ? WHERE id = ?', await sifreYap(v.yeni), uye.id);
      this.sql.exec('DELETE FROM oturum WHERE uye = ? AND jeton <> ?', uye.id, uye.jeton); return json(200, { tamam: true });
    }
    if (is === 'resim' && post) {
      if (!RESIM.test(v.veri)) return hata(400, 'Bu resim açılamadı. Başka bir resim seçin.');
      if (this.doldu('resim ' + uye.id, 10)) return hata(429, 'Çok sık değiştirildi. Bir saat sonra yeniden deneyin.');
      this.sql.exec("INSERT INTO resim(uye, veri, durum, zaman) VALUES(?,?,'bekliyor',?) ON CONFLICT(uye) DO UPDATE SET veri = excluded.veri, durum = excluded.durum, zaman = excluded.zaman", uye.id, v.veri, Date.now());
      return json(200, { tamam: true });
    }
    if (is === 'sertifika' && post) {
      if (!Array.isArray(v.diziler) || !v.diziler.every(d => DIZILER.includes(d))) return hata(400, 'Okunamadı.');
      const bugun = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
      for (const d of new Set(v.diziler)) this.sql.exec('INSERT INTO sertifika(uye, dizi, tarih) VALUES(?,?,?) ON CONFLICT DO NOTHING', uye.id, d, bugun);
      return json(200, { sertifikalar: this.sertifikalar(uye.id) });
    }
    if (is === 'resim-sil' && post) { this.sql.exec('DELETE FROM resim WHERE uye = ?', uye.id); return json(200, { tamam: true }); }
    if (is === 'yorum-sil' && post) { if (!Number.isInteger(v.id)) return hata(400, 'Okunamadı.'); this.sql.exec('DELETE FROM yorum WHERE id = ? AND uye = ?', v.id, uye.id); return json(200, { tamam: true }); }
    if (is === 'cikis' && post) { this.sql.exec('DELETE FROM oturum WHERE jeton = ?', await ozet(q.headers.get('authorization').slice(7))); return json(200, { tamam: true }); }
    if (is === 'sil' && post) { this.uyeSil(uye.id); return json(200, { tamam: true }); }
    if (is === 'yorum' && !post) {
      const ders = u.searchParams.get('ders'); if (!dersGecerli(ders)) return hata(400, 'Ders bulunamadı.');
      const l = this.hepsi(`SELECT y.id, y.uye, y.ad, y.metin, y.zaman, y.durum = 'bekliyor' AS bekliyor FROM yorum y
        WHERE y.ders = ? AND (y.durum = 'onayli' OR (y.durum = 'bekliyor' AND y.uye = ?)) ORDER BY y.id DESC LIMIT 100`, ders, uye.id);
      // Her resim bir kez gider, yorum sırasını gösterir. Üye numarası siteye çıkmaz.
      const kim = [...new Set(l.map(y => y.uye))], bul = new Map(kim.length ? this.hepsi(`SELECT uye, veri FROM resim WHERE durum = 'onayli' AND uye IN (${kim.map(Number).join(',')})`).map(x => [x.uye, x.veri]) : []), sira = [...bul.keys()];
      return json(200, { resimler: [...bul.values()], yorumlar: l.map(({ uye: k, ...y }) => ({ ...y, bekliyor: !!y.bekliyor, resim: sira.indexOf(k) })) });
    }
    if (is === 'yorum' && post) {
      if (uye.engel) return hata(403, 'Yorum yazman kapatıldı. Bir yanlışlık varsa bilgi@kozaajans.com adresine yaz.');
      const metin = cokSatir(v.metin); if (!dersGecerli(v.ders)) return hata(400, 'Ders bulunamadı.');
      if ([...metin].length < 2) return hata(400, 'Yorumunu yaz.'); if ([...metin].length > 600) return hata(400, 'Yorum en çok 600 harf olabilir.');
      if (this.doldu('yorum ' + uye.id, 10) || this.doldu('yorum-ip ' + ip, 60)) return hata(429, 'Çok sık yorum gönderildi. Bir saat sonra yeniden dene.');
      this.sql.exec("INSERT INTO yorum(uye, ad, ders, metin, zaman, durum) VALUES(?,?,?,?,?,'bekliyor')", uye.id, uye.ilkad, v.ders, metin, Date.now());
      return json(200, { tamam: true });
    }
    return hata(404, 'Bulunamadı.');
  }

  // İki gizli değer elle girilir: Google anahtarı hep GOCSPX- ile başladığından, yerleri karışsa da doğru okunur
  gizliler() {
    const g = String(this.env.GOOGLE_GIZLI || '').trim(), y = String(this.env.YONETIM_SIFRE || '').trim(), bul = d => d.match(/GOCSPX-[\w-]+/)?.[0];
    return !bul(g) && bul(y) ? { gizli: bul(y), sifre: g } : { gizli: bul(g) || g, sifre: y };
  }

  googleAyar(u) {
    const yerel = ['localhost', '127.0.0.1'].includes(u.hostname), { gizli } = this.gizliler();
    return { id: this.env.GOOGLE_ID, gizli, yerel,
      adres: yerel && this.env.GOOGLE_DENEME ? { giris: this.env.GOOGLE_DENEME + '/giris', jeton: this.env.GOOGLE_DENEME + '/jeton' } : GOOGLE };
  }

  // Gizli değer yanlışsa Google geçersiz koda 401 döner, doğruysa 400. Sonuç bellekte tutulur, her istekte sorulmaz.
  async googleHazir(u) {
    const { id, gizli, adres } = this.googleAyar(u); if (!id || !gizli) return false;
    if (this.gSon > Date.now()) return this.gHazir;
    this.gHazir ??= true; this.gSon = Date.now() + 60000;
    try {
      const r = await fetch(adres.jeton, { method: 'POST', body: new URLSearchParams({ code: 'deneme', client_id: id, client_secret: gizli, redirect_uri: u.origin + '/google/don', grant_type: 'authorization_code' }), signal: AbortSignal.timeout(5000) });
      this.gHazir = r.status !== 401; if (this.gHazir) this.gSon = Date.now() + 3600000;
      else console.error(JSON.stringify({ message: 'google gizli değeri yanlış', hata: `${gizli.length} karakter, başı ${gizli.startsWith('GOCSPX-') ? 'doğru' : 'yanlış'}` }));
    } catch {}
    return this.gHazir;
  }

  // Google ile giriş: yönlendirme, PKCE ve tek kullanımlık durum kaydı. Google betiği siteye konmaz.
  async google(q, u, is, ip) {
    const { id, gizli, yerel, adres } = this.googleAyar(u), site = yerel && this.env.IZINLI ? this.env.IZINLI.split(',')[0] : SITE;
    const cerezAd = (yerel ? '' : '__Host-') + 'akademi-g', cerez = d => `${cerezAd}=${d}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${d ? GIRIS_SURE / 1000 : 0}${yerel ? '' : '; Secure'}`;
    if (is === 'basla') {
      const d = u.searchParams.get('d') || '/', o = u.searchParams.get('o') || '', yas = u.searchParams.get('yas');
      if (!id || !gizli) return hata(503, 'Google girişi henüz ayarlanmadı.');
      if (!/^\/(?!\/)[\w/-]*$/.test(d) || !/^[0-9a-f]{64}$/.test(o) || !['0', '1'].includes(yas)) return hata(400, 'Okunamadı.');
      if (this.doldu('giris-g ' + ip, 120)) return hata(429, 'Çok fazla deneme oldu. Bir saat sonra yeniden dene.');
      const durum = rastgele(), nonce = rastgele(), dogrula = rastgele(); await this.geciciKoy('durum ' + durum, { d, o, yas, nonce, dogrula });
      const g = new URL(adres.giris);
      for (const [a, b] of Object.entries({ client_id: id, redirect_uri: u.origin + '/google/don', response_type: 'code', scope: 'openid email profile', state: durum, nonce, code_challenge: b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(dogrula))), code_challenge_method: 'S256', prompt: 'select_account', hl: 'tr' })) g.searchParams.set(a, b);
      return git(g, cerez(durum));
    }
    if (is !== 'don') return hata(404, 'Bulunamadı.');
    const durum = u.searchParams.get('state') || '', x = await this.geciciAl('durum ' + durum), don = s => git(site + (x ? x.d : '/') + '#giris=' + s, cerez(''));
    if (!x || !(q.headers.get('cookie') || '').split(';').some(c => c.trim() === `${cerezAd}=${durum}`)) return don('hata');
    if (!u.searchParams.get('code')) return don('iptal');
    try {
      const r = await fetch(adres.jeton, { method: 'POST', body: new URLSearchParams({ code: u.searchParams.get('code'), client_id: id, client_secret: gizli, redirect_uri: u.origin + '/google/don', grant_type: 'authorization_code', code_verifier: x.dogrula }), signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error('jeton ' + r.status + ' ' + ((await r.json().catch(() => ({}))).error || ''));
      // Kimlik doğrudan Google'dan, şifreli bağlantıyla alındığı için imza yerine alanları denetlenir
      const k = jwtOku((await r.json()).id_token);
      if (k.aud !== id || !['https://accounts.google.com', 'accounts.google.com'].includes(k.iss) || k.nonce !== x.nonce || k.exp * 1000 < Date.now() || !k.sub || !k.email || k.email_verified !== true) throw new Error('kimlik uymuyor');
      const eposta = tekSatir(k.email).toLowerCase().slice(0, 200), ad = [...(tekSatir(k.name) || eposta.split('@')[0])].slice(0, 80).join(''), ilkad = [...(tekSatir(k.given_name) || ad.split(' ')[0])].slice(0, 40).join(''), an = Date.now();
      // Giriş yap sekmesinden gelen yeni hesap, yaş onayı olmadan üye yapılmaz
      const kimlik = await ozet('google/' + k.sub); if (x.yas !== '1' && !this.hepsi('SELECT 1 FROM uye WHERE kimlik = ?', kimlik).length) return don('yok');
      const uye = this.hepsi('INSERT INTO uye(kimlik, ad, ilkad, eposta, zaman, son) VALUES(?,?,?,?,?,?) ON CONFLICT(kimlik) DO UPDATE SET eposta = excluded.eposta, son = excluded.son RETURNING id', kimlik, ad, ilkad, eposta, an, an)[0].id;
      const kod = rastgele(); await this.geciciKoy('kod ' + kod, { uye, o: x.o });
      return don(kod);
    } catch (e) { console.error(JSON.stringify({ message: 'google girişi', hata: String(e?.message || e).slice(0, 200) })); return don('hata'); }
  }

  async yonetim(q, u, is, v, ip) {
    const post = q.method === 'POST', guvenli = u.protocol === 'https:', cerezAd = (guvenli ? '__Host-' : '') + 'akademi-y';
    const cerez = d => ({ 'set-cookie': `${cerezAd}=${d}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${d ? YONETIM_SURE / 1000 : 0}${guvenli ? '; Secure' : ''}` });
    if (post && q.headers.get('origin') !== u.origin) return hata(403, 'İzin yok.');
    const { sifre } = this.gizliler();
    if (sifre.length < 12) return hata(503, 'Yönetim şifresi henüz ayarlanmadı.');
    if (is === 'giris' && post) {
      if (this.doldu('giris ' + ip, 10, 0) || this.doldu('giris', 100, 0)) return hata(429, 'Çok fazla yanlış deneme. Bir saat sonra yeniden dene.');
      if (await ozet('y' + String(v.sifre ?? '').trim()) !== await ozet('y' + sifre)) { this.doldu('giris ' + ip, 10); this.doldu('giris', 100); return hata(401, 'Şifre yanlış.'); }
      const jeton = rastgele(); this.sql.exec('INSERT INTO yonetim(jeton, son) VALUES(?,?)', await ozet(jeton + sifre), Date.now() + YONETIM_SURE);
      return json(200, { tamam: true }, cerez(jeton));
    }
    const m = (q.headers.get('cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(cerezAd + '='))?.slice(cerezAd.length + 1);
    // özete şifre de girer: şifre değişince eski oturumlar kapanır
    const anahtar = m && await ozet(m + sifre);
    if (!anahtar || !this.hepsi('SELECT 1 FROM yonetim WHERE jeton = ? AND son > ?', anahtar, Date.now()).length) return hata(401, 'Giriş yap.');
    if (is === 'cikis' && post) { this.sql.exec('DELETE FROM yonetim WHERE jeton = ?', anahtar); return json(200, { tamam: true }, cerez('')); }
    if (is === 'liste' && !post) {
      const yorum = d => this.hepsi(`SELECT y.id, y.ders, y.metin, y.zaman, y.durum, y.ad AS gorunen, u.id AS uye, u.ad, u.eposta FROM yorum y JOIN uye u ON u.id = y.uye WHERE y.durum = ? ORDER BY y.id ${d === 'bekliyor' ? 'ASC' : 'DESC'} LIMIT 300`, d);
      const say = (t, k = '1', ...d) => this.hepsi(`SELECT count(*) AS n FROM ${t} WHERE ${k}`, ...d)[0].n, hafta = Date.now() - 7 * GUN;
      return json(200, { bekliyor: yorum('bekliyor'), onayli: yorum('onayli'), red: yorum('red'), sayi: say('uye'),
        ozet: { uye: say('uye'), yeni: say('uye', 'zaman > ?', hafta), etkin: say('uye', 'son > ?', hafta), yorum: say('yorum'), haftaYorum: say('yorum', 'zaman > ?', hafta), onayli: say('yorum', "durum = 'onayli'"), bekliyor: say('yorum', "durum = 'bekliyor'"), resim: say('resim', "durum = 'bekliyor'"), sertifika: say('sertifika') },
        dersler: this.hepsi("SELECT ders, count(*) AS n FROM yorum WHERE durum <> 'red' GROUP BY ders ORDER BY n DESC, ders LIMIT 5"),
        resimler: this.hepsi("SELECT r.uye AS id, r.veri, r.zaman, u.ad, u.eposta FROM resim r JOIN uye u ON u.id = r.uye WHERE r.durum = 'bekliyor' ORDER BY r.zaman LIMIT 60"),
        uyeler: this.hepsi("SELECT id, ad, eposta, zaman, son, engel, sifre IS NOT NULL AS sifreli, (SELECT count(*) FROM yorum y WHERE y.uye = uye.id) AS yorum, (SELECT count(*) FROM sertifika s WHERE s.uye = uye.id) AS sertifika, (SELECT durum FROM resim r WHERE r.uye = uye.id AND r.durum <> 'red') AS resim FROM uye ORDER BY id DESC LIMIT 1000") });
    }
    if (is === 'karar' && post) {
      const no = v.idler ?? [v.id];
      if (!Array.isArray(no) || !no.length || no.length > 300 || !no.every(Number.isInteger) || !['onayli', 'red', 'sil'].includes(v.durum)) return hata(400, 'Okunamadı.');
      this.ctx.storage.transactionSync(() => { for (const id of no) { if (v.durum === 'sil') this.sql.exec('DELETE FROM yorum WHERE id = ?', id); else this.sql.exec('UPDATE yorum SET durum = ? WHERE id = ?', v.durum, id); } });
      return json(200, { tamam: true });
    }
    if (is === 'sifre' && post) {
      if (!Number.isInteger(v.id) || !this.hepsi('SELECT 1 FROM uye WHERE id = ? AND sifre IS NOT NULL', v.id).length) return hata(400, 'Bu üye Google ile giriyor.');
      const kod = rastgele(); await this.geciciKoy('sifre ' + kod, { uye: v.id }, GUN); return json(200, { bag: `${SITE}/#sifre=${kod}` });
    }
    if (is === 'resim' && post) {
      if (!Number.isInteger(v.id) || !['onayli', 'red'].includes(v.durum)) return hata(400, 'Okunamadı.');
      // zaman: bakılan resim ile onaylanan resim aynı olsun, arada değiştiyse yenisi yeniden incelenir
      if (v.durum === 'onayli') { if (!this.hepsi("UPDATE resim SET durum = 'onayli' WHERE uye = ? AND zaman = ? AND durum = 'bekliyor' RETURNING uye", v.id, v.zaman ?? 0).length) return hata(409, 'Üye resmini değiştirmiş. Sayfayı yenile.'); }
      else this.sql.exec("UPDATE resim SET durum = 'red', veri = '' WHERE uye = ?", v.id);
      return json(200, { tamam: true });
    }
    if (is === 'engel' && post) { if (!Number.isInteger(v.id)) return hata(400, 'Okunamadı.'); this.sql.exec('UPDATE uye SET engel = ? WHERE id = ?', v.engel ? 1 : 0, v.id); return json(200, { tamam: true }); }
    if (is === 'uye-sil' && post) { if (!Number.isInteger(v.id)) return hata(400, 'Okunamadı.'); this.uyeSil(v.id); return json(200, { tamam: true }); }
    return hata(404, 'Bulunamadı.');
  }
}
