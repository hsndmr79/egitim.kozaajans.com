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

  // ---- Google ile giriş: sunucuya gidilir, dönüşte adresin sonunda tek kullanımlık kod gelir (#giris=...)
  const git = window.UMAY_GIT || (adres => location.assign(adres)), ANAHTAR = 'umayAkademiGiris';
  // Instagram, TikTok gibi uygulamaların içindeki tarayıcıda Google girişi çalışmaz
  const icTarayici = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|Bytedance|TikTok|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent), android = /Android/i.test(navigator.userAgent);
  const onalti = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  let girisNotu = '';
  function form(kutu) {
    const yas = yap('input', {type: 'checkbox', id: 'uyeYas'}), not = yap('p', {className: 'uyari', role: 'alert'}, girisNotu);
    const alt = yap('p', {className: 'kucuk'}, s('Bilgilerini neden aldığımız ', 'Bilgilerinizi neden aldığımız '), yap('a', {href: METIN}, 'üyelik aydınlatma metninde'), ' yazıyor. Reklam e-postası göndermeyiz.');
    if (icTarayici) {
      const adres = location.href.split('#')[0], bilgi = yap('p', {className: 'bildirim', role: 'status'});
      const kopya = yap('button', {type: 'button', className: 'dugme ' + (android ? 'ikinci' : 'ana'), onclick: async () => { try { await navigator.clipboard.writeText(adres); bilgi.textContent = s('Bağlantı kopyalandı. Tarayıcına yapıştır.', 'Bağlantı kopyalandı. Tarayıcınıza yapıştırın.'); } catch { bilgi.textContent = adres; } }}, 'Bağlantıyı kopyala');
      kutu.replaceChildren(yap('div', {className: 'uye-form'}, yap('p', {}, s("Google girişi bu uygulamanın içinde çalışmaz. Sayfayı Chrome ya da Safari'de aç.", "Google girişi bu uygulamanın içinde çalışmaz. Sayfayı Chrome ya da Safari'de açın.")),
        ...(android ? [yap('a', {className: 'dugme ana', href: `intent://${adres.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`}, "Chrome'da aç")] : []), kopya, bilgi, alt));
      return;
    }
    const dugme = yap('button', {className: 'dugme google', type: 'submit'}, yap('img', {src: KOK + 'varlik/google.svg', alt: '', width: 22, height: 22}), 'Google ile devam et');
    const f = yap('form', {className: 'uye-form', noValidate: true}, yap('label', {className: 'onay'}, yas, yap('span', {}, '18 yaşından büyüğüm. Çocuklar üye olmaz, dersleri anne baba izniyle izler.')), not, dugme, alt);
    f.onsubmit = async e => {
      e.preventDefault(); not.textContent = ''; yas.removeAttribute('aria-invalid');
      if (!yas.checked) { yas.setAttribute('aria-invalid', 'true'); not.textContent = s('Devam etmek için yaş kutusunu işaretle.', 'Devam etmek için yaş kutusunu işaretleyin.'); yas.focus(); return; }
      dugme.disabled = true;
      try {
        if (!(await iste('durum')).google) throw Object.assign(new Error('Google girişi şu an çalışmıyor.'), {ag: true});
        const anahtar = onalti(crypto.getRandomValues(new Uint8Array(32))); sessionStorage.setItem(ANAHTAR, anahtar);
        const o = onalti(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(anahtar)));
        git(`${SUNUCU}/google/basla?yas=1&o=${o}&d=${encodeURIComponent(location.pathname)}`);
      } catch (x) {
        not.textContent = x.message;
        // Sunucu çalışmıyorsa ders kapalı kalmasın: yalnız bu sayfada açılır, üyelik sayılmaz
        if (x.ag && bolum && !f.querySelector('.yine')) not.after(yap('button', {type: 'button', className: 'dugme ikinci yine', onclick: () => { kokEl.classList.remove('uyesiz'); document.dispatchEvent(new Event('umay-uye')); }}, s('Dersi şimdilik üyeliksiz izle', 'Dersi şimdilik üyeliksiz izleyin')));
      }
      dugme.disabled = false;
    };
    kutu.replaceChildren(f);
  }
  async function donus() {
    const m = /^#giris=(\w+)$/.exec(location.hash); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      if (m[1] === 'iptal') throw new Error('Google girişi yarıda kaldı.');
      if (m[1] === 'hata') throw new Error('Google girişi tamamlanamadı. Yeniden ' + s('dene.', 'deneyin.'));
      const anahtar = sessionStorage.getItem(ANAHTAR); sessionStorage.removeItem(ANAHTAR);
      const y = await iste('giris', {kod: m[1], anahtar});
      girisNotu = ''; ayarla({jeton: y.jeton, ad: y.ad, eposta: y.eposta});
    } catch (x) { girisNotu = x.message; if (!uye) ['uyeKart', 'uyelikKutu'].forEach(i => $(i) && form($(i))); }
    if (!bolum && $('uyelik')) $('uyelik').scrollIntoView();
  }
  function ciz(kutu) {
    if (!uye) return form(kutu);
    const not = yap('p', {className: 'bildirim', role: 'status'}); let an = 0;
    const sil = yap('button', {type: 'button', className: 'metin-dugme'}, 'Üyeliğimi ve yorumlarımı sil');
    sil.onclick = async () => {
      if (Date.now() - an > 6000) { an = Date.now(); sil.textContent = 'Silmek için bir kez daha basın'; setTimeout(() => { sil.textContent = 'Üyeliğimi ve yorumlarımı sil'; }, 6000); return; }
      try { await iste('sil', {}); ayarla(null); } catch (x) { if (x.kod === 401) ayarla(null); else not.textContent = x.message; }
    };
    const cik = yap('button', {type: 'button', className: 'metin-dugme', onclick: async () => { try { await iste('cikis', {}); } catch { /* cihazdaki kayıt yine de silinir */ } ayarla(null); }}, 'Çıkış yap');
    kutu.replaceChildren(yap('p', {id: 'uyeHos'}, yap('b', {}, `Hoş geldiniz ${uye.ad}. `), 'Bütün dersler açık.'), yap('p', {className: 'kucuk'}, `Google hesabınız: ${uye.eposta}`), yap('div', {className: 'uye-dugmeler'}, cik, sil), not);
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
  ac(); donus();
  addEventListener('storage', e => { if (e.key === KAYIT) location.reload(); });
})();
