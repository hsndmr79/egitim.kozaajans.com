// Umay Akademi: ilerleme, mini test, ilerleme kodu ve katılım sertifikası.
// Buradaki her şey ziyaretçinin cihazında (localStorage) kalır, hiçbir yere gönderilmez. Üyelik ve yorumlar: uyelik.js
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const oku = id => { const el = $(id); return el ? JSON.parse(el.textContent) : null; };
  const ANAHTAR = 'umayAkademi', NOTLAR = 'umayAkademiNot', YT_IZIN = 'umayAkademiYoutube', SON = 'umayAkademiSon', ESIK = [0, 300, 600, 900];
  const KOK = new URL('..', document.currentScript.src).href;   // sitenin kökü: alt alan adında /, bilgisayarda /akademi/
  const SERTIFIKA = KOK + 'finansal-okuryazarlik/sertifika/';
  const KODDAKI_DIZILER = ['gorev-cuzdan', 'kayip-para-dosyasi', 'gorev-cuzdan-2', 'kayip-para-dosyasi-2'];   // sıra değişirse eski kodlar bozulur
  const DERS = {'yapay-zeka-temel': 28};              // 10 bölümden uzun eğitimler: ders sayısı, test 3 soru, geçme 2. 0 numaralı ders tanışmadır, sayılmaz.
  const DIZILER = [...KODDAKI_DIZILER, ...Object.keys(DERS)];   // yeni eğitim sona eklenir
  const toplam = d => DERS[d] || 10, gecme = d => DERS[d] ? 2 : 3, parca = d => DERS[d] ? 'ders' : 'bölüm';
  const diziler = oku('akademiVeri') || [];

  const yil = new Date().getFullYear();
  if ($('telifYil') && yil > +$('telifYil').textContent) $('telifYil').textContent = yil;

  // ---- kayıt: {dizi: {bolumNo: {v: izlendi ya da okundu, t: en iyi test sonucu, g: görev, o: okunarak işaretlendi}}}
  let bellek = {};
  const temizle = ham => {
    const c = {};
    for (const d of DIZILER) for (let n = DERS[d] ? 0 : 1; n <= toplam(d); n++) {
      const b = ham && ham[d] && ham[d][n];
      if (!b) continue;
      const t = Number.isInteger(b.t) && b.t >= 0 && b.t <= 5 ? b.t : 0;
      (c[d] = c[d] || {})[n] = {v: !!b.v, t, g: !!b.g, o: !!b.o};
    }
    return c;
  };
  const yukle = () => { try { bellek = temizle(JSON.parse(localStorage.getItem(ANAHTAR))); } catch { /* depolama kapalı ya da bozuk: bellekle sürer */ } return bellek; };
  const kaydet = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(bellek)); return true; } catch { return false; } };
  const bolumDurumu = (dizi, n) => (bellek[dizi] && bellek[dizi][n]) || {v: false, t: 0, g: false};
  const isle = (dizi, n, yeni) => {
    yukle();                                         // başka sekmedeki ilerlemeyi ezme
    const e = bolumDurumu(dizi, n);
    (bellek[dizi] = bellek[dizi] || {})[n] = {v: e.v || !!yeni.v, t: Math.max(e.t, yeni.t || 0), g: 'g' in yeni ? yeni.g : e.g, o: e.v ? !!e.o : !!yeni.o};
    kaydet(); ciz();
  };
  const tamamMi = (d, n) => { const b = bolumDurumu(d, n); return b.v && (n === 0 || b.t >= gecme(d)); };
  const ozet = dizi => {
    let puan = 0, tamam = 0;
    for (let n = 1; n <= toplam(dizi); n++) { const b = bolumDurumu(dizi, n); puan += b.v * 40 + b.t * 10 + b.g * 10; tamam += tamamMi(dizi, n); }
    return {puan, tamam, seviye: ESIK.filter(x => puan >= x).length - 1};
  };

  // ---- ilerleme kodu: bölüm başına bir harf + denetim harfi
  const HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ';           // 24 harf; I ve O yok
  const denetim = s => HARF[[...s].reduce((t, h, i) => (t + (i + 1) * HARF.indexOf(h)) % 24, 7)];
  const KODSIRA = DIZILER.flatMap(d => Array.from({length: toplam(d)}, (_, i) => [d, i + 1])), ESKI_KOD = 40;   // ilk dört dizilik eski kodlar da okunur
  const kodYaz = () => {
    let s = '';
    for (const [d, n] of KODSIRA) { const b = bolumDurumu(d, n); s += HARF[b.t * 4 + b.g * 2 + b.v * 1]; }
    return (s + denetim(s)).match(/.{1,6}/g).join('-');
  };
  const kodOku = ham => {
    const s = ham.toLocaleUpperCase('en').replace(/[^A-Z]/g, ''), govde = s.slice(0, -1);
    if ((s.length !== KODSIRA.length + 1 && s.length !== ESKI_KOD + 1) || [...s].some(h => !HARF.includes(h)) || denetim(govde) !== s.slice(-1)) return false;
    yukle();
    [...govde].forEach((h, i) => {
      const x = HARF.indexOf(h), [d, n] = KODSIRA[i], e = bolumDurumu(d, n);
      if (x) (bellek[d] = bellek[d] || {})[n] = {v: e.v || !!(x & 1), g: e.g || !!(x & 2), t: Math.max(e.t, x >> 2), o: !!e.o};
    });
    kaydet(); ciz(); return true;
  };

  // ---- ekrana yazma
  const ek = n => "'" + (n === 0 ? 'ı' : n === 10 ? 'u' : n === 20 ? 'si' : ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][n % 10]);
  const acikMi = x => x.acilis === undefined || (x.acilis && Date.now() >= Date.parse(x.acilis));   // acilis: videonun yayın anı, boşsa henüz belli değil
  const sonlar = () => { try { const s = JSON.parse(localStorage.getItem(SON)); return s && typeof s === 'object' ? s : {}; } catch { return {}; } };   // {dizi: son açılan ders, '': son dizi}
  const kalinan = d => {                               // en son açılan ders bitmediyse o, yoksa bitmemiş ilk açık ders
    const acik = Object.keys(d.bolumler).map(Number).sort((x, y) => x - y).filter(n => acikMi(d.bolumler[n])), s = sonlar()[d.kimlik];
    return acik.includes(s) && !tamamMi(d.kimlik, s) ? s : acik.find(n => !tamamMi(d.kimlik, n));
  };
  const basladi = d => d.kimlik in sonlar() || ozet(d.kimlik).puan > 0;
  function ciz() {
    for (const d of diziler) {
      const o = ozet(d.kimlik);
      document.querySelectorAll(`[data-devam="${d.kimlik}"]`).forEach(a => {
        if (!basladi(d)) return;
        const sira = kalinan(d), sen = d.hitap === 'sen', bitti = o.tamam >= toplam(d.kimlik);
        a.href = bitti ? SERTIFIKA + '?dizi=' + d.kimlik : sira === undefined ? d.adres : d.bolumler[sira].adres;
        a.textContent = bitti ? (sen ? 'Sertifikanı al' : 'Sertifikanızı alın') : sira === undefined ? 'Yeni dersler yakında' : sen ? 'Kaldığın yerden devam et' : 'Kaldığınız yerden devam edin';
      });
      document.querySelectorAll(`[data-bastan="${d.kimlik}"]`).forEach(a => { a.hidden = !basladi(d); });
      document.querySelectorAll(`[data-kaldigin="${d.kimlik}"]`).forEach(p => {
        const sira = kalinan(d); p.hidden = !basladi(d) || sira === undefined; if (p.hidden) return;
        p.textContent = `${d.hitap === 'sen' ? 'Kaldığın' : 'Kaldığınız'} ${parca(d.kimlik)}: ${sira ? sira + '. ' : ''}“${d.bolumler[sira].baslik}”. Baştan başlamak tamamlananları silmez.`;
      });
    }
    document.querySelectorAll('[data-konu-devam]').forEach(a => {            // eğitim kartı: o eğitimde en son açılan dizi
      const l = diziler.filter(d => a.dataset.konuDevam.split(' ').includes(d.kimlik) && basladi(d) && kalinan(d) !== undefined), d = l.find(x => x.kimlik === sonlar()['']) || l[0];
      a.hidden = !d; if (d) a.href = d.bolumler[kalinan(d)].adres;
    });
    document.querySelectorAll('[data-acilis]').forEach(x => { if (acikMi({acilis: x.dataset.acilis})) { x.textContent = x.dataset.sure; x.closest('li').classList.remove('bekler'); } });
    if ($('cubuk') && diziler.length === 1) {
      const d = diziler[0], o = ozet(d.kimlik);
      if ($('puan')) { $('puan').textContent = `${o.puan} puan`; $('seviye').textContent = d.seviyeler[o.seviye]; }
      const hepsi = toplam(d.kimlik);
      $('tamam').textContent = `${hepsi} ${parca(d.kimlik)}${DERS[d.kimlik] ? 'in' : 'ün'} ${o.tamam}${ek(o.tamam)} tamam`;
      $('cubuk').setAttribute('aria-valuenow', o.tamam);
      $('cubuk').firstElementChild.style.width = o.tamam / hepsi * 100 + '%';
      $('belgeBag').hidden = o.tamam < hepsi;
      $('belgeBag').href = $('belgeBag').href.split('?')[0] + '?dizi=' + d.kimlik;
      document.querySelectorAll('[data-bolum]').forEach(li => {
        const t = tamamMi(d.kimlik, +li.dataset.bolum), i = li.querySelector('i');
        li.classList.toggle('tamam', t); i.textContent = t ? '✓' : +li.dataset.bolum || '▸';
        if (t) { i.setAttribute('role', 'img'); i.setAttribute('aria-label', (+li.dataset.bolum ? `${li.dataset.bolum}. ${parca(d.kimlik)}` : 'Tanışma') + ' tamamlandı'); } else { i.removeAttribute('role'); i.removeAttribute('aria-label'); }
      });
    }
    if ($('kod')) $('kod').textContent = kodYaz();
    if (bolum) {
      const b = bolumDurumu(bolum.dizi, bolum.bolum);
      $('gorev').setAttribute('aria-pressed', b.g); $('gorev').textContent = b.g ? 'Görev tamam' : 'Görevi yaptım';
      $('okudum').setAttribute('aria-pressed', b.v); $('okudum').textContent = b.v ? (b.o ? 'Metin okundu' : 'İzlendi') : 'Metni okudum';
    }
  }

  // ---- bilgisayardaki denemede ana site bağlantıları internete değil yerel siteye gider
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname) && KOK.endsWith('/akademi/'))
    document.querySelectorAll('.ust a, footer nav a').forEach(a => { a.href = a.getAttribute('href').replace(/^https:\/\/kozaajans\.com\/(?=#|$)/, '/giris.html').replace('https://kozaajans.com', ''); });

  // ---- menü
  const menu = $('anaMenu'), menuDugme = $('menuDugme');
  const menuAyarla = a => { menu.classList.toggle('acik', a); menuDugme.setAttribute('aria-expanded', a); menuDugme.setAttribute('aria-label', a ? 'Menüyü kapat' : 'Menü'); };
  menuDugme.onclick = () => menuAyarla(!menu.classList.contains('acik'));
  document.addEventListener('click', e => { if (!$('ust').contains(e.target)) menuAyarla(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('acik')) { menuAyarla(false); menuDugme.focus(); } });

  // ---- bölüm sayfası
  const bolum = oku('bolumVeri');
  if (bolum) {
    const sen = diziler[0].hitap === 'sen';
    if (!document.documentElement.classList.contains('kapali')) try { localStorage.setItem(SON, JSON.stringify({...sonlar(), [bolum.dizi]: bolum.bolum, '': bolum.dizi})); } catch { /* depolama kapalı */ }
    const izlendi = () => { if (!bolumDurumu(bolum.dizi, bolum.bolum).v) isle(bolum.dizi, bolum.bolum, {v: true}); };
    $('okudum').onclick = () => { if (!bolumDurumu(bolum.dizi, bolum.bolum).v) isle(bolum.dizi, bolum.bolum, {v: true, o: true}); };
    $('gorev').onclick = () => isle(bolum.dizi, bolum.bolum, {g: !bolumDurumu(bolum.dizi, bolum.bolum).g});

    const yerel = $('yerelVideo');
    if (yerel) { yerel.ontimeupdate = () => { if (yerel.duration && yerel.currentTime / yerel.duration >= .9) izlendi(); }; yerel.onended = izlendi;
      // Bilgisayardaki sunucu ileri sarmayı desteklemez: video belleğe alınır. Yayındaki sunucularda buraya girilmez.
      const sar = () => {
        if (yerel.src.startsWith('blob:') || (yerel.seekable.length && yerel.seekable.end(0) > 0)) return;
        fetch(yerel.currentSrc, {cache: 'no-store'}).then(y => y.ok ? y.blob() : Promise.reject()).then(b => {
          const an = yerel.currentTime, calsin = !yerel.paused;
          yerel.addEventListener('loadedmetadata', () => { if (an > 0) yerel.currentTime = an; if (calsin) yerel.play().catch(() => {}); }, {once: true});
          yerel.src = URL.createObjectURL(b);
        }).catch(() => {});
      };
      if (yerel.readyState) sar(); else yerel.addEventListener('loadedmetadata', sar, {once: true}); }

    const notum = $('notum'), notKimlik = bolum.dizi + '/' + bolum.bolum;
    const notlar = () => { try { const n = JSON.parse(localStorage.getItem(NOTLAR)); return n && typeof n === 'object' ? n : {}; } catch { return {}; } };
    if (notum) {
      const eski = notlar()[notKimlik];
      if (typeof eski === 'string') notum.value = eski;
      notum.oninput = () => { try { localStorage.setItem(NOTLAR, JSON.stringify({...notlar(), [notKimlik]: notum.value})); } catch { /* depolama kapalı */ } };
    }

    // YouTube: ziyaretçi bir kez izin verince oynatıcı gelir, izin bu cihazda hatırlanır. Videoyu ziyaretçi
    // YouTube'un kendi düğmesiyle başlatır; bizim başlattığımız (autoplay) izlenme kanala sayılmaz.
    const kutu = $('video'), yt = kutu.dataset.yt;
    if (yt) {
      const kapak = [...kutu.childNodes], not = $('ytNot'), kapat = $('ytKapat');
      const izin = v => { try { if (v === undefined) return localStorage.getItem(YT_IZIN) === '1'; if (v) localStorage.setItem(YT_IZIN, '1'); else localStorage.removeItem(YT_IZIN); } catch { /* depolama kapalı: her bölümde yeniden sorulur */ } };
      let oynatici, sayac, bekle;
      const temizle = () => { clearInterval(sayac); clearTimeout(bekle); try { oynatici && oynatici.destroy(); } catch { /* zaten kapanmış */ } oynatici = null; };
      const acilamadi = () => {
        temizle();
        const u = document.createElement('div'), p = document.createElement('p'), sira = document.createElement('div');
        u.className = 'video-yok'; u.setAttribute('role', 'status');
        p.textContent = sen ? 'Video açılamadı. İnternetini kontrol et ya da bölümü yazılı metinden oku. Metni okumak da sayılır.' : 'Video açılamadı. İnternetinizi kontrol edin ya da bölümü yazılı metinden okuyun. Metni okumak da sayılır.';
        const dugme = (ad, is) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dugme ana'; b.textContent = ad; b.onclick = is; return b; };
        const a = document.createElement('a'); a.href = 'https://www.youtube.com/watch?v=' + yt; a.target = '_blank'; a.rel = 'noopener'; a.textContent = "YouTube'da aç";
        sira.append(dugme(sen ? 'Metni oku' : 'Metni okuyun', () => { const m = $('okudum').closest('details'); m.open = true; m.querySelector('summary').focus(); m.scrollIntoView(); }),
          dugme('Yeniden dene', yukle), a);
        u.append(p, sira); kutu.replaceChildren(u);
      };
      const kur = () => {
        clearTimeout(bekle);
        const hedef = document.createElement('div'); kutu.replaceChildren(hedef);
        bekle = setTimeout(acilamadi, 12000);           // YouTube engelliyse hata olayı gelmez
        let altyaziKapandi = false;
        const bak = () => { const sure = oynatici && oynatici.getDuration && oynatici.getDuration(); if (sure && oynatici.getCurrentTime() / sure >= .9) { izlendi(); clearInterval(sayac); } };
        oynatici = new YT.Player(hedef, {
          host: 'https://www.youtube-nocookie.com', videoId: yt, width: '100%', height: '100%',
          playerVars: {rel: 0, playsinline: 1, hl: 'tr', cc_lang_pref: 'tr', origin: location.origin},
          events: {
            onReady: () => { clearTimeout(bekle); },
            onError: acilamadi,
            // YouTube altyazıyı kendiliğinden açıyor, videodaki gömülü yazının üstüne biniyor. Bir kez kapatılır, CC düğmesiyle açılır.
            onApiChange: () => { if (altyaziKapandi) return; try { const t = oynatici.getOption('captions', 'track'); if (t && t.languageCode) { altyaziKapandi = true; oynatici.setOption('captions', 'track', {}); } } catch { /* altyazı bölümü yok */ } },
            onStateChange: o => { clearInterval(sayac); if (o.data === 0) izlendi(); else if (o.data === 1) sayac = setInterval(bak, 1000); else if (o.data === 2) bak(); }
          }
        });
        const c = oynatici.getIframe && oynatici.getIframe(); if (c) c.title = document.querySelector('h1').textContent + ' videosu';
      };
      function yukle() {
        temizle(); not.textContent = "Video YouTube'dan gelir."; kapat.hidden = false;
        const p = document.createElement('p'); p.setAttribute('role', 'status'); p.textContent = 'Video yükleniyor.'; kutu.replaceChildren(p);
        if (window.YT && YT.Player) return kur();
        window.onYouTubeIframeAPIReady = kur;
        bekle = setTimeout(acilamadi, 12000);
        const k = document.createElement('script'); k.src = 'https://www.youtube.com/iframe_api'; k.onerror = () => { k.remove(); acilamadi(); };
        document.head.append(k);
      }
      const sor = not.textContent;
      $('ytGoster').onclick = () => { izin(true); yukle(); };
      kapat.onclick = () => { izin(false); temizle(); window.onYouTubeIframeAPIReady = () => {}; kutu.replaceChildren(...kapak); not.textContent = sor; kapat.hidden = true; $('ytGoster').focus(); };
      // üyelik kapısı kapalıyken YouTube'a bağlanılmaz (varlik/uyelik.js)
      const baslat = () => { if (izin() && !oynatici && !/uyesiz|kapali/.test(document.documentElement.className)) yukle(); };
      baslat(); document.addEventListener('umay-uye', baslat, {once: true});
    }

    const sorular = [...document.querySelectorAll('.soru')], sonuc = $('testSonuc');
    let cevap = 0, dogru = 0;
    const sifirla = () => {
      cevap = dogru = 0; sonuc.hidden = true;
      sorular.forEach(s => { delete s.dataset.cevaplandi; s.querySelector('.aciklama').textContent = ''; s.querySelectorAll('.secenek').forEach(b => { b.classList.remove('dogru', 'yanlis'); b.removeAttribute('aria-disabled'); }); });
    };
    sorular.forEach(s => s.addEventListener('click', e => {
      const b = e.target.closest('.secenek');
      if (!b || s.dataset.cevaplandi) return;
      s.dataset.cevaplandi = '1';
      const tamam = b.dataset.sira === s.dataset.dogru, a = s.querySelector('.aciklama');
      s.querySelectorAll('.secenek').forEach(x => { x.setAttribute('aria-disabled', 'true'); if (x.dataset.sira === s.dataset.dogru) x.classList.add('dogru'); });
      if (!tamam) b.classList.add('yanlis');
      a.textContent = (tamam ? 'Doğru. ' : 'Yanlış, doğru cevap yeşil çerçeveli olan. ') + a.dataset.metin;
      cevap++; dogru += tamam;
      if (cevap === sorular.length) {
        isle(bolum.dizi, bolum.bolum, {t: dogru});
        sonuc.querySelector('p').textContent = `${sorular.length} sorudan ${dogru} doğru. ` + (dogru >= gecme(bolum.dizi) ? (sen ? 'Testi geçtin.' : 'Testi geçtiniz.') : `Sertifika için en az ${gecme(bolum.dizi)} doğru gerekiyor, tekrar ${sen ? 'deneyebilirsin' : 'deneyebilirsiniz'}.`);
        sonuc.hidden = false; sonuc.focus({preventScroll: true});
      }
    }));
    if (sonuc) $('tekrar').onclick = () => { sifirla(); sorular[0].querySelector('.secenek').focus(); };
  }

  // ---- ilerleme kodu ve silme (akademi girişi)
  if ($('kodForm')) {
    const bildir = m => { $('kodBildirim').textContent = m; };
    $('kodKopyala').onclick = async () => {
      try { await navigator.clipboard.writeText($('kod').textContent); bildir('Kod kopyalandı.'); }
      catch { getSelection().selectAllChildren($('kod')); bildir('Kod seçildi, kopyalayabilirsiniz.'); }
    };
    $('kodForm').onsubmit = e => { e.preventDefault(); bildir(kodOku($('kodGir').value) ? 'İlerlemeniz bu cihaza yüklendi.' : 'Bu kod geçerli değil. Harfleri kontrol edip yeniden yazın.'); };
    let onay = 0;
    $('sil').onclick = () => {
      if (Date.now() - onay > 6000) { onay = Date.now(); $('sil').textContent = 'Silmek için bir kez daha basın'; setTimeout(() => { $('sil').textContent = 'Bu cihazdaki ilerlemeyi sil'; }, 6000); return; }
      try { localStorage.removeItem(ANAHTAR); localStorage.removeItem(NOTLAR); localStorage.removeItem(YT_IZIN); localStorage.removeItem(SON); } catch { /* depolama kapalı */ }
      location.reload();
    };
  }

  // ---- katılım sertifikası (çizim: sertifika.js). Hem sertifika sayfasında hem üye panelinde aynı form kullanılır.
  const BELGE = `<h2 id="belgeDizi"></h2><div class="ad-izgara"><div><label class="alan-ad" for="ad">Ad</label><input id="ad" maxlength="40" autocomplete="off" required></div>
    <div><label class="alan-ad" for="soyad">Soyad</label><input id="soyad" maxlength="40" autocomplete="off" required></div></div>
    <p class="kucuk">Ad ve soyad yalnızca bu cihazda sertifikaya yazılır. Kaydedilmez, bize gönderilmez.</p>
    <div class="foto-alan"><label class="alan-ad" for="foto">Vesikalık fotoğraf (isteğe bağlı)</label><input id="foto" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="fotoNot">
      <p class="uyari" id="fotoUyari" role="alert"></p>
      <div class="foto-kirp" id="fotoKirp" hidden><canvas id="fotoKadraj" role="img" aria-label="Fotoğrafın kadrajı. Ok tuşlarıyla kaydırılır."></canvas>
        <div><p class="kucuk">Fotoğrafı sürükleyerek ortalayın.</p><label class="alan-ad" for="fotoYakin">Yakınlaştır</label><input id="fotoYakin" type="range" min="1" max="4" step="0.01" value="1"><button class="metin-dugme" type="button" id="fotoKaldir">Fotoğrafı kaldır</button></div></div>
      <p class="kucuk" id="fotoNot">Fotoğraf yalnızca bu cihazda kalır. Hiçbir yere gönderilmez ve saklanmaz, sayfayı yenileyince silinir.</p></div>
    <div class="kaydir" id="kaydir" tabindex="0" role="region" aria-label="Sertifika"><canvas id="belgeTuval" width="3508" height="2480" role="img" aria-label="Katılım sertifikası önizlemesi"></canvas></div>
    <button class="dugme ikinci" type="button" id="yakin">Yakından bak</button>
    <div class="dugmeler"><button class="dugme ana" type="submit">PDF indir</button><button class="dugme ikinci" type="button" id="pngIndir">Resim indir</button></div>
    <p class="bildirim" id="belgeBildirim" role="status"></p>`;
  const bitenler = () => { yukle(); return diziler.filter(d => ozet(d.kimlik).tamam >= toplam(d.kimlik)).map(d => d.kimlik); };
  const bugun = () => { const g = new Date(); return [g.getFullYear(), g.getMonth() + 1, g.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
  const cizici = () => window.UmaySertifika ? Promise.resolve() : new Promise((ok, ko) => { const k = document.createElement('script'); k.src = KOK + 'varlik/sertifika.js'; k.onload = ok; k.onerror = () => { k.remove(); ko(new Error('sertifika.js')); }; document.head.append(k); });
  async function belgeFormu(form, secili, tarih) {
    const yazili = ['ad', 'soyad'].map(k => $(k) ? $(k).value : '');
    form.innerHTML = BELGE; form.hidden = false; [$('ad').value, $('soyad').value] = yazili;
    const V = KOK + 'varlik/', tuval = $('belgeTuval'), bildir = m => { $('belgeBildirim').textContent = m; };
    $('belgeDizi').textContent = secili.ad + ' sertifikası';
    let gorsel;
    try { await cizici(); gorsel = await window.UmaySertifika.yukle({gencler: V + 'umay-gencler.webp', yetiskinler: V + 'umay-yetiskinler.webp'}); }
    catch { return bildir('Sertifikanın görselleri açılamadı. Sayfayı yenileyin.'); }
    if (!tuval.isConnected) return;                          // beklerken başka sertifika açılmış
    const U = window.UmaySertifika;
    const isim = () => (U.adDuzelt($('ad').value) + ' ' + U.adDuzelt($('soyad').value)).trim();
    let bekle;
    // Fotoğraf yalnız bellekte durur: gönderilmez, localStorage'a yazılmaz
    const kutu = U.fotoKutusu($('fotoKadraj'), f => {
      $('fotoKirp').hidden = !f; $('fotoYakin').value = f ? f.yakin : 1;
      clearTimeout(bekle); bekle = setTimeout(cizBelge, 90);
    });
    $('foto').onchange = async e => {
      const d = e.target.files[0]; if (!d) return;
      $('fotoUyari').textContent = '';
      try { await kutu.yukle(d); } catch { e.target.value = ''; $('fotoUyari').textContent = 'Bu fotoğraf açılamadı. JPG veya PNG dosyası seçin.'; }
    };
    $('fotoYakin').oninput = e => { e.stopPropagation(); kutu.yakin = e.target.value; };
    $('fotoKaldir').onclick = () => { kutu.kaldir(); $('foto').value = ''; $('fotoUyari').textContent = ''; $('foto').focus(); };
    const cizBelge = () => {
      const no = U.ciz(tuval, {ad: $('ad').value, soyad: $('soyad').value, dizi: secili.kimlik, tarih, sirket: 'Koza Ajans', foto: kutu.foto}, gorsel);
      tuval.setAttribute('aria-label', `${isim() || 'Ad Soyad'} için katılım sertifikası, belge no ${no}`);
      return no;
    };
    cizBelge();
    form.oninput = e => { if (e.target.type === 'file') return; if (e.target.value.trim()) uyar(e.target.id, ''); clearTimeout(bekle); bekle = setTimeout(cizBelge, 120); };
    const uyar = (k, yazi) => {
      $(k + 'Uyari')?.remove(); $(k).removeAttribute('aria-invalid'); $(k).removeAttribute('aria-describedby');
      if (!yazi) return;
      const p = document.createElement('p'); p.id = k + 'Uyari'; p.className = 'uyari'; p.setAttribute('role', 'alert'); p.textContent = yazi;
      $(k).after(p); $(k).setAttribute('aria-invalid', 'true'); $(k).setAttribute('aria-describedby', p.id);
    };
    const indir = async tur => {
      const eksik = ['ad', 'soyad'].filter(k => !$(k).value.trim());
      ['ad', 'soyad'].forEach(k => uyar(k, eksik.includes(k) ? (k === 'ad' ? 'Adı yazın.' : 'Soyadı yazın.') : ''));
      if (eksik.length) { $(eksik[0]).focus(); return; }
      clearTimeout(bekle); const no = cizBelge(); bildir('Dosya hazırlanıyor.');
      try {
        const dosya = tur === 'pdf' ? await U.pdf(tuval, 'Katılım Sertifikası, ' + isim()) : await new Promise(r => tuval.toBlob(r, 'image/png'));
        const a = document.createElement('a'); a.href = URL.createObjectURL(dosya); a.download = `umay-akademi-sertifika-${no.toLowerCase()}.${tur}`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 20000); bildir('Sertifika indirildi.');
      } catch { bildir('Dosya hazırlanamadı. Yeniden deneyin.'); }
    };
    form.onsubmit = e => { e.preventDefault(); indir('pdf'); };
    $('yakin').onclick = () => {
      const k = $('kaydir'), a = k.classList.toggle('buyuk');
      $('yakin').textContent = a ? 'Ekrana sığdır' : 'Yakından bak';
      if (a) k.scrollLeft = (k.scrollWidth - k.clientWidth) / 2;
    };
    $('pngIndir').onclick = () => indir('png');
  }
  const form = $('belgeForm');
  let hak = {}, acikBelge = '';                              // hak: {dizi: tarih}, üyelik kaydından gelir (uyelik.js)
  function belgeKur() {
    const ist = new URLSearchParams(location.search).get('dizi'), var_ = d => ozet(d.kimlik).tamam >= toplam(d.kimlik) || !!hak[d.kimlik];
    const biten = diziler.filter(var_), secili = biten.find(d => d.kimlik === ist) || biten[0] || null;
    $('belgeSecim').replaceChildren(...diziler.map(d => {
      const satir = document.createElement('div'), p = document.createElement('p'), b = document.createElement('b'), o = ozet(d.kimlik), bitti = var_(d);
      satir.className = 'belge-satir'; b.textContent = d.ad; p.append(b, bitti ? ', sertifika hazır' : `, ${toplam(d.kimlik)} ${parca(d.kimlik)}${DERS[d.kimlik] ? 'in' : 'ün'} ${o.tamam}${ek(o.tamam)} tamam`); satir.append(p);
      if (!bitti || d !== secili) { const a = document.createElement('a'); a.className = 'dugme ikinci'; a.href = bitti ? '?dizi=' + d.kimlik : d.adres; a.textContent = bitti ? 'Bu sertifikayı hazırla' : DERS[d.kimlik] ? 'Derslere git' : 'Bölümlere git'; satir.append(a); }
      return satir;
    }));
    form.hidden = !secili; $('belgeKosul').hidden = !!secili;
    if (!secili) return;
    const tarih = hak[secili.kimlik] || bugun(), yeni = secili.kimlik + tarih;
    if (yeni !== acikBelge) { acikBelge = yeni; belgeFormu(form, secili, tarih); }
  }
  window.UmayBelge = {diziler, bitenler, ozet: d => ozet(d).tamam, toplam, parca, ac: (f, dizi, tarih) => belgeFormu(f, diziler.find(d => d.kimlik === dizi), tarih),
    haklar: l => { hak = Object.fromEntries(l.map(x => [x.dizi, x.tarih])); if (form) belgeKur(); }};

  // üst şeritte açık olan eğitim görünür kalsın
  const secili = document.querySelector('.konu-serit [aria-current]');
  if (secili) secili.parentElement.scrollLeft = Math.max(0, secili.offsetLeft - 20);

  yukle(); ciz();
  if (form) belgeKur();
  addEventListener('storage', e => { if (e.key === ANAHTAR || e.key === null) { bellek = {}; yukle(); ciz(); } });
})();
