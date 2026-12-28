// Umay Akademi üyelik sunucusu. Kayit: bütün kayıtların durduğu tek SQLite nesnesi (AB içinde).
import { DurableObject } from 'cloudflare:workers';
import YONETIM from './yonetim.html';

const SITE = 'https://egitim.kozaajans.com';
const DIZILER = ['gorev-cuzdan', 'kayip-para-dosyasi', 'gorev-cuzdan-2', 'kayip-para-dosyasi-2'];
const SAAT = 36e5, GUN = 864e5, YIL = 365 * GUN;
const YONETIM_SURE = 12 * SAAT;
const GUVENLIK = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'strict-transport-security': 'max-age=31536000', 'cache-control': 'no-store' };
const json = (kod, v, ek = {}) => new Response(JSON.stringify(v), { status: kod, headers: { ...GUVENLIK, 'content-type': 'application/json; charset=utf-8', ...ek } });
const hata = (kod, yazi) => json(kod, { hata: yazi });
const onaltilik = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rastgele = () => onaltilik(crypto.getRandomValues(new Uint8Array(32)));
const ozet = async s => onaltilik(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const tekSatir = s => (typeof s === 'string' ? s : '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim();
const cokSatir = s => (typeof s === 'string' ? s : '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/[^\P{C}\n]/gu, '').replace(/\n{3,}/g, '\n\n').trim();
const dersGecerli = d => { const [dizi, no, fazla] = String(d).split('/'); return fazla === undefined && DIZILER.includes(dizi) && /^([1-9]|10)$/.test(no); };

export default {
  async fetch(q, env) {
    const u = new URL(q.url), yerel = ['localhost', '127.0.0.1'].includes(u.hostname);
    const izinli = [SITE, ...(env.IZINLI ? env.IZINLI.split(',') : [])], kok = q.headers.get('origin');
    const cors = izinli.includes(kok) ? { 'access-control-allow-origin': kok, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400', vary: 'origin' } : { vary: 'origin' };
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (u.pathname === '/yonetim' && q.method === 'GET') return new Response(YONETIM, { headers: { ...GUVENLIK, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
    if (!/^\/(api|y)\//.test(u.pathname)) return hata(404, 'Bulunamadı.');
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
    for (const s of [
      'CREATE TABLE IF NOT EXISTS uye(id INTEGER PRIMARY KEY AUTOINCREMENT, ad TEXT NOT NULL, eposta TEXT NOT NULL, jeton TEXT NOT NULL UNIQUE, zaman INTEGER NOT NULL, son INTEGER NOT NULL)',
      'CREATE INDEX IF NOT EXISTS uye_eposta ON uye(eposta)',
      'CREATE TABLE IF NOT EXISTS yorum(id INTEGER PRIMARY KEY AUTOINCREMENT, uye INTEGER NOT NULL, ders TEXT NOT NULL, metin TEXT NOT NULL, zaman INTEGER NOT NULL, durum TEXT NOT NULL)',
      'CREATE INDEX IF NOT EXISTS yorum_ders ON yorum(ders, durum)',
      'CREATE INDEX IF NOT EXISTS yorum_uye ON yorum(uye)',
      'CREATE TABLE IF NOT EXISTS yonetim(jeton TEXT PRIMARY KEY, son INTEGER NOT NULL)'
    ]) this.sql.exec(s);
    ctx.blockConcurrencyWhile(async () => { if (await ctx.storage.getAlarm() === null) await ctx.storage.setAlarm(Date.now() + GUN); });
  }
  async alarm() {
    const eski = Date.now() - YIL;
    for (const { id } of this.hepsi('SELECT id FROM uye WHERE son < ?', eski)) this.uyeSil(id);
    this.sql.exec('DELETE FROM yonetim WHERE son < ?', Date.now());
    await this.ctx.storage.setAlarm(Date.now() + GUN);
  }
  hepsi(s, ...d) { return this.sql.exec(s, ...d).toArray(); }
  uyeSil(id) { this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM yorum WHERE uye = ?', id); this.sql.exec('DELETE FROM uye WHERE id = ?', id); }); }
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
      const t = await q.text(); if (t.length > 8000) return hata(413, 'Çok uzun.');
      try { v = JSON.parse(t); } catch { return hata(400, 'Okunamadı.'); }
      if (!v || typeof v !== 'object') return hata(400, 'Okunamadı.');
    } else if (q.method !== 'GET') return hata(405, 'Olmaz.');
    return p.startsWith('/y/') ? this.yonetim(q, u, p.slice(3), v, ip) : this.acik(q, u, p.slice(5), v, ip);
  }

  async uyeBul(q) {
    const m = /^Bearer ([0-9a-f]{64})$/.exec(q.headers.get('authorization') || ''); if (!m) return null;
    const x = this.hepsi('SELECT id, ad, eposta, zaman, son FROM uye WHERE jeton = ?', await ozet(m[1]))[0]; if (!x) return null;
    if (Date.now() - x.son > GUN) this.sql.exec('UPDATE uye SET son = ? WHERE id = ?', Date.now(), x.id);
    return x;
  }

  async acik(q, u, is, v, ip) {
    const post = q.method === 'POST';
    if (is === 'uye' && post) {
      const ad = tekSatir(v.ad), eposta = tekSatir(v.eposta).toLowerCase();
      if (v.web) return hata(400, 'Üyelik açılamadı.');               // görünmeyen alanı yalnız otomatik doldurucular yazar
      if ([...ad].length < 2 || [...ad].length > 40 || !/\p{L}/u.test(ad)) return hata(400, 'Adını yaz (en çok 40 harf).');
      if (eposta.length > 120 || !/^[^\s@<>"',;:]+@[^\s@<>"',;:.]+(\.[^\s@<>"',;:.]+)+$/.test(eposta)) return hata(400, 'E-posta adresini kontrol et.');
      if (v.yas !== true) return hata(400, 'Yaş kutusunu işaretle.');
      if (this.doldu('uye ' + ip, 60)) return hata(429, 'Bu bağlantıdan çok fazla üyelik açıldı. Bir saat sonra yeniden dene.');
      const jeton = rastgele(), an = Date.now();
      this.sql.exec('INSERT INTO uye(ad, eposta, jeton, zaman, son) VALUES(?,?,?,?,?)', ad, eposta, await ozet(jeton), an, an);
      return json(200, { jeton, ad, eposta });
    }
    const uye = await this.uyeBul(q);
    if (!uye) return hata(401, 'Önce üye ol.');
    if (is === 'ben' && !post) return json(200, { ad: uye.ad, eposta: uye.eposta, zaman: uye.zaman, yorumlar: this.hepsi('SELECT ders, metin, zaman, durum FROM yorum WHERE uye = ? ORDER BY id', uye.id) });
    if (is === 'sil' && post) { this.uyeSil(uye.id); return json(200, { tamam: true }); }
    if (is === 'yorum' && !post) {
      const ders = u.searchParams.get('ders'); if (!dersGecerli(ders)) return hata(400, 'Ders bulunamadı.');
      return json(200, { yorumlar: this.hepsi(`SELECT y.id, u.ad, y.metin, y.zaman, y.durum = 'bekliyor' AS bekliyor FROM yorum y JOIN uye u ON u.id = y.uye
        WHERE y.ders = ? AND (y.durum = 'onayli' OR (y.durum = 'bekliyor' AND y.uye = ?)) ORDER BY y.id DESC LIMIT 100`, ders, uye.id).map(y => ({ ...y, bekliyor: !!y.bekliyor })) });
    }
    if (is === 'yorum' && post) {
      const metin = cokSatir(v.metin); if (!dersGecerli(v.ders)) return hata(400, 'Ders bulunamadı.');
      if ([...metin].length < 2) return hata(400, 'Yorumunu yaz.'); if ([...metin].length > 600) return hata(400, 'Yorum en çok 600 harf olabilir.');
      if (this.doldu('yorum ' + uye.id, 10) || this.doldu('yorum-ip ' + ip, 60)) return hata(429, 'Çok sık yorum gönderildi. Bir saat sonra yeniden dene.');
      this.sql.exec("INSERT INTO yorum(uye, ders, metin, zaman, durum) VALUES(?,?,?,?,'bekliyor')", uye.id, v.ders, metin, Date.now());
      return json(200, { tamam: true });
    }
    return hata(404, 'Bulunamadı.');
  }

  async yonetim(q, u, is, v, ip) {
    const post = q.method === 'POST', guvenli = u.protocol === 'https:', cerezAd = (guvenli ? '__Host-' : '') + 'akademi-y';
    const cerez = d => ({ 'set-cookie': `${cerezAd}=${d}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${d ? YONETIM_SURE / 1000 : 0}${guvenli ? '; Secure' : ''}` });
    if (post && q.headers.get('origin') !== u.origin) return hata(403, 'İzin yok.');
    const sifre = String(this.env.YONETIM_SIFRE || '').trim();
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
      const yorum = d => this.hepsi(`SELECT y.id, y.ders, y.metin, y.zaman, y.durum, u.id AS uye, u.ad, u.eposta FROM yorum y JOIN uye u ON u.id = y.uye WHERE y.durum = ? ORDER BY y.id ${d === 'bekliyor' ? 'ASC' : 'DESC'} LIMIT 300`, d);
      return json(200, { bekliyor: yorum('bekliyor'), onayli: yorum('onayli'), red: yorum('red'), sayi: this.hepsi('SELECT count(DISTINCT eposta) AS kisi FROM uye')[0].kisi,
        uyeler: this.hepsi('SELECT max(id) AS id, ad, eposta, min(zaman) AS zaman, max(son) AS son, (SELECT count(*) FROM yorum y JOIN uye a ON a.id = y.uye WHERE a.eposta = uye.eposta) AS yorum FROM uye GROUP BY eposta ORDER BY zaman DESC LIMIT 1000') });
    }
    if (is === 'karar' && post) {
      if (!Number.isInteger(v.id) || !['onayli', 'red', 'sil'].includes(v.durum)) return hata(400, 'Okunamadı.');
      if (v.durum === 'sil') this.sql.exec('DELETE FROM yorum WHERE id = ?', v.id); else this.sql.exec('UPDATE yorum SET durum = ? WHERE id = ?', v.durum, v.id);
      return json(200, { tamam: true });
    }
    // e-postaya bağlı bütün kayıtlar silinir (KVKK silme isteği)
    if (is === 'uye-sil' && post) { for (const { id } of this.hepsi('SELECT id FROM uye WHERE eposta = ?', String(v.eposta || ''))) this.uyeSil(id); return json(200, { tamam: true }); }
    return hata(404, 'Bulunamadı.');
  }
}
