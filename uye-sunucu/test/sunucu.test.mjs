// Gerçek çalıştırıcıda (wrangler dev) uçtan uca sınama.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const KAPI = 8791, B = `http://127.0.0.1:${KAPI}`, KOK = 'https://egitim.kozaajans.com', SIFRE = 'deneme-sifresi-123';
let s;
before(async () => {
  s = spawn('npx', ['wrangler', 'dev', '--port', KAPI, '--ip', '127.0.0.1', '--var', 'YONETIM_SIFRE:' + SIFRE, '--persist-to', mkdtempSync(tmpdir() + '/akademi-')], { detached: true, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/yonetim')).ok) return; } catch { /* açılıyor */ } await new Promise(r => setTimeout(r, 500)); }
  throw new Error('sunucu açılmadı');
});
after(() => { try { process.kill(-s.pid); } catch { /* kapanmış */ } });
const cagir = async (yol, { v, jeton, cerez, kok = KOK } = {}) => { const r = await fetch(B + yol, { method: v ? 'POST' : 'GET', headers: { origin: kok, ...(v ? { 'content-type': 'application/json' } : {}), ...(jeton ? { authorization: 'Bearer ' + jeton } : {}), ...(cerez ? { cookie: cerez } : {}) }, body: v && JSON.stringify(v) }); return { kod: r.status, v: await r.json(), h: r.headers }; };
const uyeOl = async (ad, eposta) => (await cagir('/api/uye', { v: { ad, eposta, yas: true } })).v.jeton;
const yonet = async () => { const r = await cagir('/y/giris', { v: { sifre: SIFRE }, kok: B }); assert.equal(r.kod, 200); return r.h.get('set-cookie').split(';')[0]; };

test('eksik ya da bozuk bilgiyle üye olunmaz', async () => {
  for (const v of [{ ad: '', eposta: 'a@b.co', yas: true }, { ad: 'Ada', eposta: 'yok', yas: true }, { ad: 'Ada', eposta: 'a@b.co' }, { ad: 'Ada', eposta: 'a@b.co', yas: true, web: 'x' }]) assert.equal((await cagir('/api/uye', { v })).kod, 400);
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
  const g = await oku(b); assert.deepEqual([g[0].ad, g[0].metin, g[0].bekliyor], ['Ayşe Işık', '<b>Güzel</b>\nders', false]); assert.ok(!('eposta' in g[0]));
  await cagir('/y/karar', { cerez: c, kok: B, v: { id: y.id, durum: 'red' } }); assert.equal((await oku(b)).length, 0);
});
test('aynı e-postayla yeniden üye olan eski kaydın bilgisini göremez', async () => {
  const a = await uyeOl('Ela', 'ela@ornek.com'); await cagir('/api/yorum', { jeton: a, v: { ders: 'gorev-cuzdan/3', metin: 'gizli taslak' } });
  const b = await uyeOl('Başkası', 'ela@ornek.com'); assert.deepEqual((await cagir('/api/ben', { jeton: b })).v.yorumlar, []);
  assert.equal((await cagir('/y/liste', { cerez: await yonet(), kok: B })).v.uyeler.filter(x => x.eposta === 'ela@ornek.com').length, 1);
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
