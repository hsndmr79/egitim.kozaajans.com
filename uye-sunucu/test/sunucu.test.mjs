// Gerçek çalıştırıcıda (wrangler dev) uçtan uca sınama.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
const KAPI = 8791, B = `http://127.0.0.1:${KAPI}`, KOK = 'https://egitim.kozaajans.com', SIFRE = 'deneme-sifresi-123';
let s, sahte, kimlik = {};                  // sahte: Google yerine geçen deneme sunucusu
const ozet = x => createHash('sha256').update(x).digest('hex');
before(async () => {
  sahte = createServer((q, r) => { let g = ''; q.on('data', x => { g += x; }).on('end', () => { const p = new URLSearchParams(g), k = { iss: 'https://accounts.google.com', aud: 'istemci', exp: Date.now() / 1000 + 600, email_verified: true, ...kimlik };
    if (createHash('sha256').update(p.get('code_verifier') || '').digest('base64url') !== kimlik.sinama) { r.statusCode = 400; return r.end('{}'); }
    r.end(JSON.stringify({ id_token: 'a.' + Buffer.from(JSON.stringify(k)).toString('base64url') + '.c' })); }); }).listen(8792);
  s = spawn('npx', ['wrangler', 'dev', '--port', KAPI, '--ip', '127.0.0.1', '--var', 'YONETIM_SIFRE:' + SIFRE, '--var', 'GOOGLE_ID:istemci', '--var', 'GOOGLE_GIZLI:gizli', '--var', 'GOOGLE_DENEME:http://127.0.0.1:8792', '--persist-to', mkdtempSync(tmpdir() + '/akademi-')], { detached: true, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/yonetim')).ok) return; } catch { /* açılıyor */ } await new Promise(r => setTimeout(r, 500)); }
  throw new Error('sunucu açılmadı');
});
after(() => { sahte.close(); try { process.kill(-s.pid); } catch { /* kapanmış */ } });
const cagir = async (yol, { v, jeton, cerez, kok = KOK } = {}) => { const r = await fetch(B + yol, { method: v ? 'POST' : 'GET', headers: { origin: kok, ...(v ? { 'content-type': 'application/json' } : {}), ...(jeton ? { authorization: 'Bearer ' + jeton } : {}), ...(cerez ? { cookie: cerez } : {}) }, body: v && JSON.stringify(v) }); return { kod: r.status, v: await r.json(), h: r.headers }; };
const basla = async (d = '/', o = ozet('anahtar'), yas = 1) => { const r = await fetch(`${B}/google/basla?yas=${yas}&d=${encodeURIComponent(d)}&o=${o}`, { redirect: 'manual' }); return { kod: r.status, g: r.headers.get('location') && new URL(r.headers.get('location')), cerez: (r.headers.get('set-cookie') || '').split(';')[0] }; };
const don = async (b, cerez = b.cerez) => (await fetch(`${B}/google/don?code=x&state=${b.g.searchParams.get('state')}`, { redirect: 'manual', headers: { cookie: cerez } })).headers.get('location');
const google = async (k, d) => { const b = await basla(d); kimlik = { nonce: b.g.searchParams.get('nonce'), sinama: b.g.searchParams.get('code_challenge'), ...k }; return { b, yer: await don(b) }; };
const uyeOl = async (name, email, sub = email) => { const { yer } = await google({ sub, email, name, given_name: name.split(' ')[0] }); return (await cagir('/api/giris', { v: { kod: yer.split('=')[1], anahtar: 'anahtar' } })).v.jeton; };
const yonet = async () => { const r = await cagir('/y/giris', { v: { sifre: SIFRE }, kok: B }); assert.equal(r.kod, 200); return r.h.get('set-cookie').split(';')[0]; };

test('Google dönüşü derse geri getirir, kod bir kez ve yalnız başlatan tarayıcıda çalışır', async () => {
  const { yer } = await google({ sub: '1', email: 'x@ornek.com', name: 'X Y' }, '/finansal-okuryazarlik/gorev-cuzdan/02-beyninle-pazarlik/');
  assert.match(yer, /^https:\/\/egitim\.kozaajans\.com\/finansal-okuryazarlik\/gorev-cuzdan\/02-beyninle-pazarlik\/#giris=[0-9a-f]{64}$/);
  const kod = yer.split('=')[1]; assert.equal((await cagir('/api/giris', { v: { kod, anahtar: 'baska' } })).kod, 400); assert.equal((await cagir('/api/giris', { v: { kod, anahtar: 'anahtar' } })).kod, 400);
});
test('başka siteye dönüş, yaş onaysız başlangıç, çerezsiz ve tekrarlanan dönüş kabul edilmez', async () => {
  for (const d of ['//kotu.com', 'https://kotu.com', '/\\kotu.com']) assert.equal((await basla(d)).kod, 400);
  assert.equal((await fetch(`${B}/google/basla?o=${ozet('a')}`, { redirect: 'manual' })).status, 400);
  const b = await basla(); kimlik = { sub: '2', email: 'c@ornek.com', nonce: b.g.searchParams.get('nonce'), sinama: b.g.searchParams.get('code_challenge') };
  assert.match(await don(b, 'x=1'), /giris=hata$/); assert.match(await don(b), /giris=hata$/);
});
test('giriş yap yolu yeni üyelik açmaz, var olanı açar', async () => {
  const gir = async () => { const b = await basla('/', undefined, 0); kimlik = { sub: 'g9', email: 'g9@ornek.com', name: 'Su', nonce: b.g.searchParams.get('nonce'), sinama: b.g.searchParams.get('code_challenge') }; return don(b); };
  assert.match(await gir(), /giris=yok$/); await uyeOl('Su', 'g9@ornek.com', 'g9'); assert.match(await gir(), /giris=[0-9a-f]{64}$/);
});
test('uymayan kimlik kabul edilmez', async () => {
  for (const k of [{ aud: 'baska' }, { nonce: 'baska' }, { iss: 'https://kotu.com' }, { exp: 1 }, { email_verified: false }]) assert.match((await google({ sub: '3', email: 'd@ornek.com', name: 'D', ...k })).yer, /giris=hata$/);
});
test('üye olmayan yorum yazamaz ve okuyamaz', async () => {
  assert.equal((await cagir('/api/yorum', { v: { ders: 'gorev-cuzdan/1', metin: 'merhaba' } })).kod, 401);
  assert.equal((await cagir('/api/yorum?ders=gorev-cuzdan/1')).kod, 401);
});
test('yorum onaydan sonra herkese görünür, reddedilince kalkar', async () => {
  const a = await uyeOl('Ayşe Işık', 'Ayse@Ornek.com'), b = await uyeOl('Can', 'can@ornek.com'), ders = 'gorev-cuzdan/2', oku = async j => (await cagir('/api/yorum?ders=' + ders, { jeton: j })).v.yorumlar;
  assert.equal((await cagir('/api/yorum', { jeton: a, v: { ders, metin: '<b>Güzel</b>\nders' } })).kod, 200);
  assert.equal((await oku(a))[0].bekliyor, true); assert.equal((await oku(b)).length, 0);
  const c = await yonet(), l = (await cagir('/y/liste', { cerez: c, kok: B })).v, y = l.bekliyor.find(x => x.ders === ders);
  assert.equal(y.eposta, 'ayse@ornek.com'); assert.equal(y.ad, 'Ayşe Işık');
  await cagir('/y/karar', { cerez: c, kok: B, v: { id: y.id, durum: 'onayli' } });
  const g = await oku(b); assert.deepEqual([g[0].ad, g[0].metin, g[0].bekliyor], ['Ayşe', '<b>Güzel</b>\nders', false]); assert.ok(!('eposta' in g[0]));
  await cagir('/y/karar', { cerez: c, kok: B, v: { id: y.id, durum: 'red' } }); assert.equal((await oku(b)).length, 0);
});
test('aynı Google hesabı başka cihazda aynı üyeliği açar, aynı e-postalı başka hesap açmaz', async () => {
  const a = await uyeOl('Ela', 'ela@ornek.com', 'g1'); await cagir('/api/yorum', { jeton: a, v: { ders: 'gorev-cuzdan/3', metin: 'benim yorumum' } });
  assert.equal((await cagir('/api/ben', { jeton: await uyeOl('Ela', 'ela@ornek.com', 'g1') })).v.yorumlar.length, 1);
  assert.equal((await cagir('/api/ben', { jeton: await uyeOl('Ela', 'ela@ornek.com', 'g2') })).v.yorumlar.length, 0);
  assert.equal((await cagir('/api/cikis', { jeton: a, v: {} })).kod, 200); assert.equal((await cagir('/api/ben', { jeton: a })).kod, 401);
});
test('e-posta ve şifreyle üyelik: giriş, yanlış şifre, tekrar üyelik ve Google hesabından ayrılık', async () => {
  const S = 'a'.repeat(128), v = { ad: 'Can Er', eposta: ' Can@Ornek.com ', sifre: S, yas: true };
  for (const b of [{ yas: false }, { eposta: 'can' }, { ad: ' ' }, { sifre: 'duz sifre' }]) assert.equal((await cagir('/api/uye', { v: { ...v, ...b } })).kod, 400);
  const a = await cagir('/api/uye', { v }); assert.deepEqual([a.kod, a.v.ad, a.v.eposta], [200, 'Can', 'can@ornek.com']);
  assert.equal((await cagir('/api/uye', { v })).kod, 409);
  assert.equal((await cagir('/api/gir', { v: { eposta: 'can@ornek.com', sifre: S } })).kod, 200);
  const yanlis = await cagir('/api/gir', { v: { eposta: 'can@ornek.com', sifre: 'b'.repeat(128) } }), yok = await cagir('/api/gir', { v: { eposta: 'yok@ornek.com', sifre: S } }); assert.deepEqual([yanlis.kod, yanlis.v], [yok.kod, yok.v]); assert.equal(yok.kod, 400);
  await cagir('/api/yorum', { jeton: a.v.jeton, v: { ders: 'gorev-cuzdan/4', metin: 'şifreli üyenin yorumu' } });
  assert.equal((await cagir('/api/ben', { jeton: await uyeOl('Can', 'can@ornek.com', 'can-g') })).v.yorumlar.length, 0);
  for (let i = 0; i < 9; i++) await cagir('/api/gir', { v: { eposta: 'can@ornek.com', sifre: 'b'.repeat(128) } });
  assert.equal((await cagir('/api/gir', { v: { eposta: 'can@ornek.com', sifre: S } })).kod, 429);
});
test('üyeliğini silen kişinin yorumu ve oturumu da silinir', async () => {
  const a = await uyeOl('Deniz', 'deniz@ornek.com'); await cagir('/api/yorum', { jeton: a, v: { ders: 'gorev-cuzdan/4', metin: 'silinecek' } });
  assert.equal((await cagir('/api/sil', { jeton: a, v: {} })).kod, 200); assert.equal((await cagir('/api/ben', { jeton: a })).kod, 401);
  assert.ok(!(await cagir('/y/liste', { cerez: await yonet(), kok: B })).v.bekliyor.some(x => x.metin === 'silinecek'));
});
test('yönetim şifresiz, yanlış şifreyle ve başka siteden açılmaz', async () => {
  assert.equal((await cagir('/y/liste', { kok: B })).kod, 401); assert.equal((await cagir('/y/giris', { kok: B, v: { sifre: 'yanlis' } })).kod, 401);
  assert.equal((await cagir('/y/karar', { cerez: await yonet(), v: { id: 1, durum: 'onayli' } })).kod, 403);
});
test('olmayan ders, uzun yorum ve yabancı site kabul edilmez', async () => {
  const a = await uyeOl('Efe', 'efe@ornek.com');
  for (const v of [{ ders: 'baska/1', metin: 'aa' }, { ders: 'gorev-cuzdan/11', metin: 'aa' }, { ders: 'gorev-cuzdan/1', metin: 'a'.repeat(601) }]) assert.equal((await cagir('/api/yorum', { jeton: a, v })).kod, 400);
  assert.equal((await cagir('/api/ben', { jeton: a, kok: 'https://baska.com' })).h.get('access-control-allow-origin'), null);
});
test('bir üye saatte en çok 10 yorum yollar', async () => {
  const a = await uyeOl('Su', 'su@ornek.com'); let son; for (let i = 0; i < 11; i++) son = (await cagir('/api/yorum', { jeton: a, v: { ders: 'gorev-cuzdan/5', metin: 'yorum ' + i } })).kod; assert.equal(son, 429);
});
