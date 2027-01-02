// Umay Akademi: ücretsiz üyelik ve ders yorumları. Sunucu: uye-sunucu/
(() => {
  'use strict';
  const SUNUCU = window.UMAY_SUNUCU || 'https://umay-akademi-uyelik.umayablam.workers.dev';
  const GOOGLE_ACIK = window.UMAY_GOOGLE ?? true;          // false olursa Google düğmesi gizlenir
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
    uye = yeni; if (!yeni) sonKip = 'gir';
    try { if (yeni) localStorage.setItem(KAYIT, JSON.stringify(yeni)); else localStorage.removeItem(KAYIT); } catch { /* depolama kapalı */ }
    ac();
  };
  // Bitirilen dizinin sertifikası üyeliğe işlenir: yalnız dizi ve gün gider, ad ve fotoğraf gitmez
  const sertifikaAl = async () => (await iste('sertifika', {diziler: window.UmayBelge.bitenler()})).sertifikalar;
  const ac = () => {
    kokEl.classList.toggle('uyesiz', !uye);
    const m = $('uyeBag'); if (m) { m.dataset.yer ??= m.getAttribute('href'); m.textContent = uye ? 'Üyeliğim' : 'Giriş yap / Üye ol'; m.setAttribute('href', !uye && $('uyeKart') ? '#uyeKart' : m.dataset.yer); }
    if ($('uyelikKutu')) ciz($('uyelikKutu'));
    if (uye && ders) yorumlar();
    if (uye && $('belgeForm')) sertifikaAl().then(window.UmayBelge.haklar, () => {});
    if (uye) document.dispatchEvent(new Event('umay-uye'));
  };

  // ---- Giriş. Google: sunucuya gidilir, dönüşte adresin sonunda tek kullanımlık kod gelir (#giris=...)
  const git = window.UMAY_GIT || (adres => location.assign(adres)), ANAHTAR = 'umayAkademiGiris';
  // Instagram, TikTok gibi uygulamaların içindeki tarayıcıda Google girişi çalışmaz
  const icTarayici = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|Bytedance|TikTok|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent), android = /Android/i.test(navigator.userAgent);
  const onalti = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  let girisNotu = '', sonKip = 'uye';
  // Şifre siteden çıkmaz: tarayıcıda PBKDF2 ile işlenir, sunucuya yalnız sonucu gider. Tur sayısı ya da tuz değişirse eski şifreler açılmaz.
  const sifreIsle = async (eposta, sifre) => {
    const m = x => new TextEncoder().encode(x.normalize('NFC')), k = await crypto.subtle.importKey('raw', m(sifre), 'PBKDF2', false, ['deriveBits']);
    return onalti(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-512', salt: m('umay-akademi/' + eposta), iterations: 300000}, k, 512));
  };
  const duzelt = x => x.normalize('NFC').trim().toLowerCase();
  // kip: uye (üye ol), gir (giriş yap), yeni (yenileme bağlantısı; veri: {kod, eposta})
  function form(kutu, kip = sonKip, veri) {
    const alan = (id, ad, oz) => { const g = yap('input', {id, required: true, ...oz}); return [g, yap('div', {className: 'alan'}, yap('label', {className: 'alan-ad', htmlFor: id}, ad), g)]; };
    const metinDugme = (yazi, onclick) => yap('button', {type: 'button', className: 'metin-dugme', onclick}, yazi);
    const yas = yap('input', {type: 'checkbox', id: 'uyeYas'}), not = yap('p', {className: 'uyari', role: 'alert'}, girisNotu);
    const yasSatir = yap('label', {className: 'onay'}, yas, yap('span', {}, '18 yaşından büyüğüm. Çocuklar üye olmaz, dersleri anne baba izniyle izler.'));
    const alt = yap('p', {className: 'kucuk'}, s('Bilgilerini neden aldığımız ', 'Bilgilerinizi neden aldığımız '), yap('a', {href: METIN}, 'üyelik aydınlatma metninde'), ' yazıyor. Reklam e-postası göndermeyiz.');
    const yanlis = (g, yazi) => { g.setAttribute('aria-invalid', 'true'); not.textContent = yazi; g.focus(); return false; };
    const yasTamam = () => yas.checked || yanlis(yas, s('Devam etmek için yaş kutusunu işaretle.', 'Devam etmek için yaş kutusunu işaretleyin.'));
    const f = yap('form', {className: 'uye-form', noValidate: true});
    const calistir = async (dugme, denetle, is) => {
      dugme.before(not); not.textContent = ''; f.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
      if (!denetle()) return;
      dugme.disabled = true;
      try { await is(); }
      catch (x) {
        not.textContent = x.message;
        // Sunucu çalışmıyorsa ders kapalı kalmasın: yalnız bu sayfada açılır, üyelik sayılmaz
        if (x.ag && bolum && !f.querySelector('.yine')) not.after(yap('button', {type: 'button', className: 'dugme ikinci yine', onclick: () => { kokEl.classList.remove('uyesiz'); document.dispatchEvent(new Event('umay-uye')); }}, s('Dersi şimdilik üyeliksiz izle', 'Dersi şimdilik üyeliksiz izleyin')));
      }
      dugme.disabled = false;
    };
    kutu.replaceChildren(f);

    if (kip !== 'yeni') {
      sonKip = kip;
      const sekme = (k, ad) => yap('button', {type: 'button', 'aria-pressed': String(k === kip), onclick: () => { if (k === kip) return; girisNotu = ''; form(kutu, k); kutu.querySelector('.sekmeler [aria-pressed=true]').focus(); }}, ad);
      f.append(yap('div', {className: 'sekmeler', role: 'group', 'aria-label': 'Üyelik'}, sekme('gir', 'Giriş yap'), sekme('uye', 'Üye ol')));
      if (kip === 'uye') f.append(yasSatir);
      if (!GOOGLE_ACIK) { /* yalnız e-posta */ }
      else if (icTarayici) {
        f.append(yap('p', {className: 'kucuk'}, s("Google girişi bu uygulamanın içinde çalışmaz. E-postanla devam et ya da sayfayı Chrome veya Safari'de aç.", "Google girişi bu uygulamanın içinde çalışmaz. E-postanızla devam edin ya da sayfayı Chrome veya Safari'de açın.")),
          ...(android ? [yap('a', {className: 'dugme ikinci', href: `intent://${location.href.split('#')[0].replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`}, "Chrome'da aç")] : []));
      } else {
        const g = yap('button', {className: 'dugme google', type: 'button'}, yap('img', {src: KOK + 'varlik/google.svg', alt: '', width: 22, height: 22}), kip === 'uye' ? 'Google ile üye ol' : 'Google ile giriş yap');
        g.onclick = () => calistir(g, () => kip === 'gir' || yasTamam(), async () => {
          if (!(await iste('durum')).google) throw new Error(s('Google girişi şu an çalışmıyor. E-postanla devam et.', 'Google girişi şu an çalışmıyor. E-postanızla devam edin.'));
          const anahtar = onalti(crypto.getRandomValues(new Uint8Array(32))); sessionStorage.setItem(ANAHTAR, anahtar);
          const o = onalti(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(anahtar)));
          git(`${SUNUCU}/google/basla?yas=${kip === 'uye' ? 1 : 0}&o=${o}&d=${encodeURIComponent(location.pathname)}`);
        });
        f.append(not, g, yap('p', {className: 'yada'}, 'ya da e-posta ile'));
      }
    }

    const yeniSifre = kip !== 'gir';
    const [ad, adSatir] = alan('uyeAd', s('Adın', 'Adınız'), {autocomplete: 'given-name', maxLength: 80});
    const [ep, epSatir] = alan('uyeEposta', 'E-posta', {type: 'email', autocomplete: 'username', maxLength: 200, ...(veri ? {value: veri.eposta, readOnly: true} : {})});
    const [si, siSatir] = alan('uyeSifre', yeniSifre ? s('Şifre belirle (en az 8 karakter)', 'Şifre belirleyin (en az 8 karakter)') : 'Şifre', {type: 'password', autocomplete: yeniSifre ? 'new-password' : 'current-password', maxLength: 200});
    const goster = metinDugme('Şifreyi göster', () => { const ac = si.type === 'password'; si.type = ac ? 'text' : 'password'; goster.textContent = ac ? 'Şifreyi gizle' : 'Şifreyi göster'; }); siSatir.append(goster);
    const dugme = yap('button', {className: 'dugme ana', type: 'submit'}, kip === 'uye' ? 'Üye ol' : kip === 'gir' ? 'Giriş yap' : 'Şifreyi değiştir');
    f.append(...(kip === 'uye' ? [adSatir] : []), epSatir, siSatir, dugme); if (!not.isConnected) dugme.before(not);
    if (kip === 'gir') f.append(yap('p', {className: 'kucuk'}, s('Şifreni unuttuysan üye olduğun e-postadan ', 'Şifrenizi unuttuysanız üye olduğunuz e-postadan '), yap('a', {href: 'mailto:bilgi@kozaajans.com?subject=' + encodeURIComponent('Umay Akademi şifre yenileme')}, 'bilgi@kozaajans.com'), s(' adresine yaz, yenileme bağlantısı yollayalım.', ' adresine yazın, yenileme bağlantısı yollayalım.')));
    if (kip === 'uye') f.append(alt);
    f.onsubmit = e => { e.preventDefault(); calistir(dugme, () => {
      if (kip === 'uye' && !ad.value.trim()) return yanlis(ad, s('Adını yaz.', 'Adınızı yazın.'));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ep.value.trim())) return yanlis(ep, s('E-posta adresini kontrol et.', 'E-posta adresinizi kontrol edin.'));
      if (!si.value) return yanlis(si, s('Şifreni yaz.', 'Şifrenizi yazın.'));
      if (yeniSifre && si.value.length < 8) return yanlis(si, 'Şifre en az 8 karakter olmalı.');
      return kip !== 'uye' || yasTamam();
    }, async () => {
      const eposta = duzelt(ep.value), sifre = await sifreIsle(eposta, si.value);
      const y = await (kip === 'uye' ? iste('uye', {ad: ad.value, eposta, sifre, yas: true}) : kip === 'gir' ? iste('gir', {eposta, sifre}) : iste('yenile', {kod: veri.kod, sifre}));
      girisNotu = ''; ayarla({jeton: y.jeton, ad: y.ad, eposta: y.eposta});
      if ($('uyeKart')) form($('uyeKart'));                  // çıkış yapılırsa şifre alanda kalmasın
    }); };
  }
  async function donus() {
    const m = /^#(giris|sifre)=(\w+)$/.exec(location.hash); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    if (m[1] === 'sifre') {
      const k = $('uyelikKutu'); if (!k) return;
      try { form(k, 'yeni', {kod: m[2], eposta: (await iste('yenile', {kod: m[2]})).eposta}); } catch (x) { girisNotu = x.message; if (!uye) form(k); }
      $('uyelik').scrollIntoView(); return;
    }
    try {
      if (m[2] === 'iptal') throw new Error('Google girişi yarıda kaldı.');
      if (m[2] === 'yok') { sonKip = 'uye'; throw new Error('Bu Google hesabıyla üyelik yok. ' + s('Yaş kutusunu işaretleyip üye ol.', 'Yaş kutusunu işaretleyip üye olun.')); }
      if (m[2] === 'hata') throw new Error('Google girişi tamamlanamadı. Yeniden ' + s('dene.', 'deneyin.'));
      const anahtar = sessionStorage.getItem(ANAHTAR); sessionStorage.removeItem(ANAHTAR);
      const y = await iste('giris', {kod: m[2], anahtar});
      girisNotu = ''; ayarla({jeton: y.jeton, ad: y.ad, eposta: y.eposta});
    } catch (x) { girisNotu = x.message; if (!uye) ['uyeKart', 'uyelikKutu'].forEach(i => $(i) && form($(i))); }
    if (!bolum && $('uyelik')) $('uyelik').scrollIntoView();
  }
  // ---- Üye paneli
  const DIZI = {'gorev-cuzdan': 'Görev: Cüzdan', 'kayip-para-dosyasi': 'Kayıp Para Dosyası', 'gorev-cuzdan-2': 'Görev: Cüzdan 2', 'kayip-para-dosyasi-2': 'Kayıp Para Dosyası 2', 'yapay-zeka-temel': 'Yapay Zeka Temel Eğitimi'};
  const DURUM = {bekliyor: 'Onay bekliyor', onayli: 'Yayında', red: 'Yayınlanmadı'};
  const yuz = (ad, veri) => veri ? yap('img', {className: 'yuz', src: 'data:image/jpeg;base64,' + veri, alt: ''}) : yap('span', {className: 'yuz', 'aria-hidden': 'true'}, [...ad][0].toLocaleUpperCase('tr'));
  // Resim cihazda ortadan kare kırpılır ve küçültülür. Yeniden çizildiği için konum gibi gizli bilgiler de gitmez.
  const resimHazirla = async dosya => {
    let r; try { r = await createImageBitmap(dosya, {imageOrientation: 'from-image'}); } catch { throw new Error('Bu resim açılamadı. JPG ya da PNG bir resim seçin.'); }
    const k = Math.min(r.width, r.height), t = yap('canvas', {width: 176, height: 176}), c = t.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, 176, 176); c.imageSmoothingQuality = 'high'; c.drawImage(r, (r.width - k) / 2, (r.height - k) / 2, k, k, 0, 0, 176, 176); r.close();
    return t.toDataURL('image/jpeg', .82).split(',')[1];
  };
  let acikBolum = 'sertifika';
  async function ciz(kutu, haber = '') {
    const b = $('uyelik') && $('uyelik').querySelector('h2'); if (b) { b.dataset.ilk ??= b.textContent; b.textContent = uye ? 'Üyeliğim' : b.dataset.ilk; b.nextElementSibling.hidden = !!uye; }
    if (!uye) return form(kutu);
    const not = yap('p', {className: 'bildirim', role: 'status'}, haber), cikis = yap('button', {type: 'button', className: 'metin-dugme', onclick: async () => { try { await iste('cikis', {}); } catch { /* cihazdaki kayıt yine de silinir */ } ayarla(null); }}, 'Çıkış yap');
    const kim = uye.jeton;
    if (!kutu.querySelector('.panel')) kutu.replaceChildren(yap('p', {id: 'uyeHos'}, yap('b', {}, `Hoş geldiniz ${uye.ad}. `), 'Bütün dersler açık.'), cikis);
    let ben; try { ben = await iste('ben'); } catch (x) { if (x.kod === 401) return ayarla(null); not.textContent = 'Üyelik bilgileriniz şu an yüklenemedi. Biraz sonra sayfayı yenileyin.'; if (uye) kutu.replaceChildren(yap('p', {id: 'uyeHos'}, yap('b', {}, `Hoş geldiniz ${uye.ad}. `), 'Bütün dersler açık.'), cikis, not); return; }
    const belge = window.UmayBelge; let sertifikalar = ben.sertifikalar || [];
    if (belge && belge.bitenler().some(d => !sertifikalar.some(x => x.dizi === d))) try { sertifikalar = await sertifikaAl(); } catch { /* bir sonraki açılışta işlenir */ }
    if (!uye || uye.jeton !== kim) return;                   // beklerken çıkış yapılmış
    const is = (dugme, f) => async e => {
      if (e) e.preventDefault(); if (dugme) dugme.disabled = true; not.textContent = '';
      try { const m = await f(); if (m) await ciz(kutu, m); } catch (x) { if (x.kod === 401) ayarla(null); else { not.textContent = x.message; not.scrollIntoView({block: 'nearest'}); } }
      if (dugme) dugme.disabled = false;
    };
    const dugme = (yazi, f, sinif = 'dugme ikinci') => { const d = yap('button', {type: 'button', className: sinif}, yazi); d.onclick = is(d, f); return d; };
    const bolme = (ad, baslik, ...ic) => { const d = yap('details', {open: acikBolum === ad}, yap('summary', {}, baslik), yap('div', {className: 'panel-ic'}, ...ic)); d.addEventListener('toggle', () => { if (d.open) acikBolum = ad; else if (acikBolum === ad) acikBolum = ''; }); return d; };
    const alan = (id, ad, oz) => { const g = yap('input', {id, ...oz}); return [g, yap('div', {className: 'alan'}, yap('label', {className: 'alan-ad', htmlFor: id}, ad), g)]; };
    const kaydet = (yazi, f, ...ic) => { const d = yap('button', {className: 'dugme ana', type: 'submit'}, yazi), fo = yap('form', {className: 'uye-form', noValidate: true}, ...ic, d); fo.onsubmit = is(d, f); return fo; };

    const r = ben.resim, dosya = yap('input', {type: 'file', accept: 'image/*', id: 'uyeResim', className: 'gizli-dosya'});
    dosya.onchange = is(null, async () => { const d = dosya.files[0]; dosya.value = ''; if (!d) return ''; await iste('resim', {veri: await resimHazirla(d)}); return 'Resminiz kaydedildi. Onaylanınca yorumlarınızın yanında görünecek.'; });
    const resimYazi = !r ? 'İsteğe bağlı. Onaylanınca yorumlarınızın yanında görünür. Çocuk fotoğrafı koymayın.' : {bekliyor: 'Resminiz onay bekliyor. Şimdilik yalnız siz görüyorsunuz.', onayli: 'Resminiz yorumlarınızın yanında görünüyor.', red: 'Son resminiz uygun bulunmadı. Başka bir resim seçebilirsiniz.'}[r.durum];
    const belgeForm = yap('form', {className: 'panel-belge', noValidate: true, hidden: true});
    const sertifikaSatir = d => {
      const x = sertifikalar.find(y => y.dizi === d.kimlik), n = belge.ozet(d.kimlik);
      const ac = x && yap('button', {type: 'button', className: 'dugme ikinci', onclick: () => { satir.after(belgeForm); belge.ac(belgeForm, d.kimlik, x.tarih); const p = ben.ad.trim().split(/\s+/), [a, b] = belgeForm.querySelectorAll('#ad,#soyad'); if (!a.value && !b.value) { b.value = p.length > 1 ? p.pop() : ''; a.value = p.join(' '); } belgeForm.scrollIntoView({block: 'start'}); a.focus({preventScroll: true}); }}, 'Sertifikayı indir');
      const satir = yap('div', {className: 'sertifika-satir'}, yap('div', {}, yap('p', {}, yap('b', {}, d.ad)), yap('p', {className: 'kucuk'}, x ? `Kazandınız. Tarih: ${gun(x.tarih + 'T12:00')}` : `${belge.toplam(d.kimlik)} ${belge.parca(d.kimlik) === 'ders' ? 'dersten' : 'bölümden'} ${n} tamam. Hepsi bitince sertifikanız burada açılır.`)), x ? ac : yap('a', {className: 'metin-bag', href: d.adres}, n ? 'Devam edin' : 'Başlayın'));
      return satir;
    };
    const [ad, adSatir] = alan('panelAd', 'Adınız', {autocomplete: 'name', maxLength: 80, value: ben.ad});
    const adForm = kaydet('Adı kaydet', async () => { if (!ad.value.trim()) { ad.focus(); throw new Error('Adınızı yazın.'); } const y = await iste('ad', {ad: ad.value}); uye = {...uye, ad: y.ad}; try { localStorage.setItem(KAYIT, JSON.stringify(uye)); } catch { /* depolama kapalı */ } return 'Adınız değişti.'; }, adSatir, yap('p', {className: 'kucuk'}, 'Yorumlarda yalnız ilk adınız görünür. Eski yorumlarınız eski adınızla kalır.'));
    const [eski, eskiSatir] = alan('panelEski', 'Şu anki şifreniz', {type: 'password', autocomplete: 'current-password', maxLength: 200}), [yeni, yeniSatir] = alan('panelYeni', 'Yeni şifre (en az 8 karakter)', {type: 'password', autocomplete: 'new-password', maxLength: 200});
    const sifreForm = () => kaydet('Şifreyi değiştir', async () => {
      if (!eski.value) { eski.focus(); throw new Error('Şu anki şifrenizi yazın.'); } if (yeni.value.length < 8) { yeni.focus(); throw new Error('Yeni şifre en az 8 karakter olmalı.'); }
      const e = duzelt(ben.eposta), [a, b] = await Promise.all([sifreIsle(e, eski.value), sifreIsle(e, yeni.value)]); await iste('sifre', {eski: a, yeni: b}); return 'Şifreniz değişti. Öbür cihazlardaki girişler kapandı.';
    }, yap('input', {type: 'email', autocomplete: 'username', value: ben.eposta, readOnly: true, hidden: true}), eskiSatir, yeniSatir);
    const yorumSatir = y => { let an = 0; const d = yap('button', {type: 'button', className: 'metin-dugme'}, 'Yorumu sil');
      d.onclick = () => { if (Date.now() - an > 6000) { an = Date.now(); d.textContent = 'Silmek için bir kez daha basın'; setTimeout(() => { d.textContent = 'Yorumu sil'; }, 6000); return; } is(d, async () => { await iste('yorum-sil', {id: y.id}); return 'Yorumunuz silindi.'; })(); };
      const [dizi, no] = y.ders.split('/'); return yap('li', {}, yap('p', {className: 'kucuk'}, yap('b', {}, `${DIZI[dizi] || dizi}, ${no === '0' ? 'tanışma' : no + (dizi === 'yapay-zeka-temel' ? '. ders' : '. bölüm')}`), ` · ${gun(y.zaman)} · ${DURUM[y.durum]}`), yap('p', {className: 'yorum-metin'}, y.metin), d); };
    const son = yap('div', {className: 'iptal', hidden: true}, yap('p', {}, yap('b', {}, 'Emin misiniz? Bu işlem geri alınamaz.')),
      yap('div', {className: 'dugmeler'}, dugme('Evet, üyeliğimi iptal et', async () => { await iste('sil', {}); acikBolum = ''; girisNotu = ''; ayarla(null); kutu.prepend(yap('p', {className: 'bildirim', role: 'status'}, 'Üyeliğiniz iptal edildi, bilgileriniz silindi.')); }, 'dugme tehlike'), yap('button', {type: 'button', className: 'dugme ikinci', onclick: () => { son.hidden = true; iptal.hidden = false; iptal.focus(); }}, 'Vazgeç')));
    const iptal = yap('button', {type: 'button', className: 'dugme ikinci', onclick: () => { son.hidden = false; iptal.hidden = true; son.querySelector('.ikinci').focus(); }}, 'Üyeliğimi iptal et');

    kutu.replaceChildren(yap('div', {className: 'panel'},
      yap('div', {className: 'panel-bas'}, yuz(ben.ad, r && r.veri), yap('div', {}, yap('p', {className: 'panel-ad'}, ben.ad), yap('p', {className: 'kucuk'}, ben.eposta), yap('p', {className: 'kucuk'}, `${ben.sifreli ? 'E-posta ve şifreyle' : 'Google ile'} giriyorsunuz. Üyelik tarihi: ${gun(ben.zaman)}`))),
      yap('div', {className: 'panel-resim'}, dosya, yap('label', {className: 'dugme ikinci', htmlFor: 'uyeResim'}, r && r.veri ? 'Resmi değiştir' : 'Profil resmi ekle'), ...(r && r.veri ? [dugme('Resmi kaldır', async () => { await iste('resim-sil', {}); return 'Resminiz kaldırıldı.'; }, 'metin-dugme')] : []), yap('p', {className: 'kucuk'}, resimYazi)),
      not,
      ...(belge ? [bolme('sertifika', `Sertifikalarım (${sertifikalar.length})`, yap('p', {}, 'Fotoğraflı ya da fotoğrafsız hazırlayıp PDF veya resim olarak indirebilirsiniz.'), ...belge.diziler.map(sertifikaSatir))] : []),
      bolme('yorum', `Yorumlarım (${ben.yorumlar.length})`, ben.yorumlar.length ? yap('ul', {className: 'yorum-liste'}, ...ben.yorumlar.map(yorumSatir)) : yap('p', {}, 'Henüz yorum yazmadınız. Derslerin altından yazabilirsiniz.')),
      bolme('ad', 'Adımı değiştir', adForm),
      ...(ben.sifreli ? [bolme('sifre', 'Şifremi değiştir', sifreForm())] : []),
      bolme('iptal', 'Üyeliğimi iptal et', yap('p', {}, 'Adınız, e-postanız, profil resminiz, bütün yorumlarınız ve sertifika kayıtlarınız silinir. İndirdiğiniz sertifikalar sizde kalır. İsterseniz sonra yeniden ücretsiz üye olabilirsiniz.'), iptal, son),
      cikis));
    if (haber) not.scrollIntoView({block: 'nearest'});
  }

  // ---- yorumlar
  const gun = z => new Date(z).toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'});
  async function yorumlar() {
    const l = $('yorumListe'); if (!l) return;
    try {
      const {yorumlar: y, resimler = []} = await iste('yorum?ders=' + ders);
      l.replaceChildren(...(y.length ? y.map(x => yap('li', {className: 'yuzlu'}, yuz(x.ad, resimler[x.resim]), yap('div', {}, yap('p', {className: 'kucuk'}, yap('b', {}, x.ad), ' · ' + gun(x.zaman) + (x.bekliyor ? ' · Onay bekliyor' : '')), yap('p', {className: 'yorum-metin'}, x.metin)))) : [yap('li', {className: 'kucuk'}, 'Henüz yorum yok.')]));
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
