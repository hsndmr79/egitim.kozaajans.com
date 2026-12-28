// Umay Akademi: ücretsiz üyelik ve ders yorumları. Sunucu: uye-sunucu/
(() => {
  'use strict';
  const SUNUCU = window.UMAY_SUNUCU || '';                 // yayında Cloudflare adresi buraya yazılır
  const KAYIT = 'umayAkademiUye', kokEl = document.documentElement;
  const $ = id => document.getElementById(id);
  const yap = (ad, ozellik = {}, ...ic) => { const e = document.createElement(ad); for (const [k, v] of Object.entries(ozellik)) k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v); e.append(...ic); return e; };
  const KOK = new URL('..', document.currentScript.src).href, METIN = KOK + 'uyelik-aydinlatma/';
  const sen = !document.body.classList.contains('dosya') && !document.body.classList.contains('giris'), s = (a, b) => sen ? a : b;
  const bolum = $('bolumVeri') && JSON.parse($('bolumVeri').textContent), ders = bolum && `${bolum.dizi}/${bolum.bolum}`;

  let uye = null;
  try { uye = JSON.parse(localStorage.getItem(KAYIT)); } catch { /* depolama kapalı: üyelik yalnız bu sayfada sürer */ }
  if (!uye || !uye.ad) uye = null;

  // sunucuya ulaşılamazsa hata.ag = true olur
  const iste = async (yol, govde) => {
    const h = {}; if (govde) h['content-type'] = 'application/json'; if (uye && uye.jeton) h.authorization = 'Bearer ' + uye.jeton;
    let r, v;
    try { r = await fetch(SUNUCU + '/api/' + yol, {method: govde ? 'POST' : 'GET', headers: h, body: govde && JSON.stringify(govde), signal: AbortSignal.timeout(12000)}); v = await r.json(); }
    catch { throw Object.assign(new Error('Bağlantı kurulamadı. Biraz sonra yeniden ' + s('dene.', 'deneyin.')), {ag: true}); }
    if (!r.ok) throw Object.assign(new Error(v.hata || 'Bir sorun oldu.'), {kod: r.status, ag: r.status >= 500});
    return v;
  };
  const ayarla = yeni => {
    uye = yeni;
    try { if (yeni) localStorage.setItem(KAYIT, JSON.stringify(yeni)); else localStorage.removeItem(KAYIT); } catch { /* depolama kapalı */ }
    ac();
  };
  const ac = () => {
    kokEl.classList.toggle('uyesiz', !uye);
    const m = $('uyeBag'); if (m) m.textContent = uye ? 'Üyeliğim' : 'Üye ol';
    if ($('uyelikKutu')) ciz($('uyelikKutu'));
    if (uye && ders) yorumlar();
    if (uye) document.dispatchEvent(new Event('umay-uye'));
  };

  // ---- üyelik formu (ders sayfası ve akademi girişi)
  function form(kutu) {
    const ad = yap('input', {id: 'uyeAd', autocomplete: 'given-name', maxLength: 40, required: true}), eposta = yap('input', {id: 'uyeEposta', type: 'email', autocomplete: 'email', maxLength: 120, required: true});
    const web = yap('input', {tabIndex: -1, autocomplete: 'off', 'aria-hidden': 'true', className: 'gizli-alan'}), yas = yap('input', {type: 'checkbox', id: 'uyeYas', required: true});
    const not = yap('p', {className: 'uyari', role: 'alert'}), dugme = yap('button', {className: 'dugme ana', type: 'submit'}, 'Ücretsiz üye ol');
    const f = yap('form', {className: 'uye-form', noValidate: true},
      yap('div', {}, yap('label', {className: 'alan-ad', htmlFor: 'uyeAd'}, s('Adın', 'Adınız')), ad),
      yap('div', {}, yap('label', {className: 'alan-ad', htmlFor: 'uyeEposta'}, s('E-postan', 'E-postanız')), eposta), web,
      yap('label', {className: 'onay'}, yas, yap('span', {}, s('18 yaşında ya da daha büyüğüm. Küçüksen üyeliği annen, baban ya da velin açsın.', '18 yaşında ya da daha büyüğüm. Küçükseniz üyeliği veliniz açsın.'))),
      not, dugme,
      yap('p', {className: 'kucuk'}, s('Bilgilerini neden aldığımız ', 'Bilgilerinizi neden aldığımız '), yap('a', {href: METIN}, 'üyelik aydınlatma metninde'), ' yazıyor. Reklam e-postası göndermeyiz.'));
    f.onsubmit = async e => {
      e.preventDefault(); not.textContent = '';
      for (const [x, yazi] of [[ad, s('Adını yaz.', 'Adınızı yazın.')], [eposta, s('E-posta adresini kontrol et.', 'E-posta adresinizi kontrol edin.')], [yas, s('Devam etmek için yaş kutusunu işaretle.', 'Devam etmek için yaş kutusunu işaretleyin.')]]) {
        x.removeAttribute('aria-invalid'); if (x.type !== 'checkbox') x.value = x.value.trim();
        if (!x.checkValidity()) { x.setAttribute('aria-invalid', 'true'); not.textContent = yazi; x.focus(); return; }
      }
      dugme.disabled = true; dugme.textContent = s('Üyeliğin açılıyor', 'Üyeliğiniz açılıyor');
      try {
        const y = await iste('uye', {ad: ad.value, eposta: eposta.value, yas: yas.checked, web: web.value});
        ayarla({jeton: y.jeton, ad: y.ad, eposta: y.eposta});
        const b = $('uyeHos') || document.querySelector('h1'); b.tabIndex = -1; b.focus({preventScroll: !bolum});
      } catch (x) {
        dugme.disabled = false; dugme.textContent = 'Ücretsiz üye ol'; not.textContent = x.message;
        // Sunucu çalışmıyorsa ders kapalı kalmasın: yalnız bu sayfada açılır, üyelik sayılmaz
        if (x.ag && bolum && !f.querySelector('.yine')) not.after(yap('button', {type: 'button', className: 'dugme ikinci yine', onclick: () => { kokEl.classList.remove('uyesiz'); document.dispatchEvent(new Event('umay-uye')); }}, s('Dersi şimdilik üyeliksiz izle', 'Dersi şimdilik üyeliksiz izleyin')));
      }
    };
    kutu.replaceChildren(f);
  }
  function ciz(kutu) {
    if (!uye) return form(kutu);
    const not = yap('p', {className: 'bildirim', role: 'status'}); let an = 0;
    const sil = yap('button', {type: 'button', className: 'metin-dugme'}, 'Üyeliğimi ve yorumlarımı sil');
    sil.onclick = async () => {
      if (Date.now() - an > 6000) { an = Date.now(); sil.textContent = 'Silmek için bir kez daha basın'; setTimeout(() => { sil.textContent = 'Üyeliğimi ve yorumlarımı sil'; }, 6000); return; }
      try { await iste('sil', {}); ayarla(null); } catch (x) { if (x.kod === 401) ayarla(null); else not.textContent = x.message; }
    };
    kutu.replaceChildren(yap('p', {id: 'uyeHos'}, yap('b', {}, `Hoş geldiniz ${uye.ad}. `), 'Bütün dersler açık.'), yap('p', {className: 'kucuk'}, `Üyelik e-postanız: ${uye.eposta}`), sil, not);
  }

  // ---- yorumlar
  const gun = z => new Date(z).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'});
  async function yorumlar() {
    const l = $('yorumListe'); if (!l) return;
    try {
      const {yorumlar: y} = await iste('yorum?ders=' + ders);
      l.replaceChildren(...(y.length ? y.map(x => yap('li', {}, yap('p', {className: 'kucuk'}, yap('b', {}, x.ad), ' · ' + gun(x.zaman) + (x.bekliyor ? ' · Onay bekliyor' : '')), yap('p', {className: 'yorum-metin'}, x.metin))) : [yap('li', {className: 'kucuk'}, 'Henüz yorum yok.')]));
    } catch (x) {
      if (x.kod === 401) return ayarla(null);                // üyelik silinmiş
      l.replaceChildren(yap('li', {className: 'kucuk'}, 'Yorumlar şu an yüklenemedi.'));
    }
  }
  if ($('yorumForm')) $('yorumForm').onsubmit = async e => {
    e.preventDefault(); const t = $('notum'), d = e.submitter || $('yorumForm').querySelector('button'), not = $('yorumNot');
    if (!t.value.trim()) { not.textContent = s('Önce yorumunu yaz.', 'Önce yorumunuzu yazın.'); t.focus(); return; }
    if (!uye) { not.textContent = s('Yorum için önce üye ol.', 'Yorum için önce üye olun.'); return; }
    d.disabled = true; not.textContent = '';
    try { await iste('yorum', {ders, metin: t.value}); t.value = ''; t.dispatchEvent(new Event('input')); not.textContent = s('Yorumun bize ulaştı. Onaylanınca burada görünecek.', 'Yorumunuz bize ulaştı. Onaylanınca burada görünecek.'); await yorumlar(); }
    catch (x) { if (x.kod === 401) ayarla(null); not.textContent = x.message; }
    d.disabled = false;
  };

  if ($('uyeKart')) form($('uyeKart'));
  ac();
  addEventListener('storage', e => { if (e.key === KAYIT) location.reload(); });
})();
