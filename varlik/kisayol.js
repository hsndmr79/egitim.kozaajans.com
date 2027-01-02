// Umay Akademi'yi telefonun, tabletin ya da bilgisayarın ekranına koyma. Cihazı tanır, eklenene kadar her girişte hatırlatır.
// Kapatınca o girişte yerine küçük "Ekrana koy" düğmesi kalır. Eklenince ya da "Ekledim" denince hatırlatma durur. Ders sayfasında pencere kendiliğinden açılmaz.
// Tarayıcılar, kullanıcı dokunmadan eklemeye izin vermez: destekleyende tek düğme, öbürlerinde resimli adımlar çıkar.
(() => {
  'use strict';
  const KOK = new URL('..', document.currentScript.src).href, EKLENDI = 'umayAkademiEkranda', KAPANDI = 'umayAkademiEkranKapali';
  const ua = navigator.userAgent, mac = /Macintosh/.test(ua), ios = /iPhone|iPad|iPod/.test(ua) || (mac && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
  const icinde = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|Bytedance|TikTok|Snapchat|Line\/|; wv\)/i.test(ua);
  const tablet = (ios && !/iPhone|iPod/.test(ua)) || (android && !/Mobile/.test(ua));
  const cihaz = tablet ? 'tabletinizin' : ios || android ? 'telefonunuzun' : 'bilgisayarınızın';
  const ekli = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const oku = (d, k) => { try { return !!window[d].getItem(k); } catch { return false; } }, yaz = (d, k) => { try { window[d].setItem(k, '1'); } catch { /* depolama kapalı */ } };
  const eklendiMi = () => ekli() || oku('localStorage', EKLENDI);

  const cizim = ic => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg>`;
  const R = {
    paylas: cizim('<path d="M12 15V3M8 6.5 12 3l4 3.5M7 10H5v11h14V10h-2"/>'),
    arti: cizim('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>'),
    nokta: cizim('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="4"/>'),
    yukle: cizim('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6M9.5 10.8 12 13.3l2.5-2.5M8 21h8"/>'),
    tamam: cizim('<path d="M5 12.5 10 17.5 19.5 7"/>'),
    ac: cizim('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>')
  };
  const bitis = [R.tamam, `<b>Ekle</b>'ye dokunun. Umay'ın simgesi ekranınıza gelir.`];
  const adimlar = () => icinde ? [[R.nokta, 'Köşedeki <b>üç noktaya</b> dokunun.'], [R.ac, `<b>Tarayıcıda aç</b>'ı seçin. Sayfa ${ios ? "Safari'de" : "Chrome'da"} açılır.`], [R.tamam, 'Orada bu düğmeye yeniden dokunun.']]
    : ios ? [[R.paylas, 'Bu işarete, yani <b>Paylaş</b> düğmesine dokunun. Göremezseniz önce üç noktaya dokunun.'], [R.arti, 'Açılan listeyi kaydırın, <b>Ana Ekrana Ekle</b>\'yi seçin.'], bitis]
    : android ? [[R.nokta, 'Tarayıcının köşesindeki <b>menüye</b> (üç nokta ya da üç çizgi) dokunun.'], [R.arti, '<b>Ana ekrana ekle</b>\'yi seçin.'], bitis]
    : mac && /Safari/.test(ua) && !/Chrome|Edg/.test(ua) ? [[R.nokta, "Ekranın en üstünde <b>Dosya</b>'ya tıklayın."], [R.arti, "<b>Dock'a Ekle</b>'yi seçin."], [R.tamam, "<b>Ekle</b>'ye tıklayın. Umay'ın simgesi altta durur."]]
    : /Firefox/.test(ua) ? [[R.ac, 'Bu sayfayı <b>Chrome</b> ya da <b>Edge</b> ile açın.'], [R.tamam, 'Orada bu düğmeye yeniden tıklayın.']]
    : [[R.yukle, 'Yukarıda, site adresinin yazdığı satırın sağındaki <b>bu işarete</b> tıklayın.'], [R.tamam, "<b>Yükle</b>'ye tıklayın. Umay'ın simgesi bilgisayarınıza gelir."]];

  let istem = null, pencere = null, hap = null;
  const bitir = () => { yaz('localStorage', EKLENDI); [pencere, hap].forEach(x => x && x.remove()); pencere = hap = null; };
  const kapat = odak => {
    if (!pencere) return;
    pencere.remove(); pencere = null; yaz('sessionStorage', KAPANDI); hapKoy(); if (odak) hap.focus();
  };
  const hapKoy = () => {
    if (hap || eklendiMi()) return;
    hap = document.createElement('button'); hap.type = 'button'; hap.className = 'kisa-hap'; hap.innerHTML = R.yukle + 'Ekrana koy';
    hap.onclick = () => ac(true); document.body.append(hap);
  };
  const ac = odak => {
    if (hap) { hap.remove(); hap = null; } if (pencere) return;
    pencere = document.createElement('section'); pencere.className = 'kisa-pencere'; pencere.tabIndex = -1; pencere.setAttribute('aria-label', "Umay Akademi'yi ekranınıza koyun");
    doldur(pencere, true); document.body.append(pencere); if (odak) pencere.focus();
  };
  const neIse = `<div class="kisa-ust"><div class="kisa-ekran" aria-hidden="true"><i></i><i></i><i></i><i></i><img src="${KOK}varlik/simge-192.png" alt=""><i></i></div>
    <div><h2>Umay Akademi ${cihaz} ekranında dursun</h2><p>Simgesine dokununca dersleriniz hemen açılır. Siteyi yeniden aramazsınız. Ücretsizdir.</p></div></div>`;
  const adimYaz = () => `<ol class="kisa-adim">${adimlar().map(([r, y]) => `<li>${r}<span>${y}</span></li>`).join('')}</ol>`;
  // kutu: sayfadaki sabit bölüm ya da bir kez çıkan pencere
  const doldur = (kutu, pencereMi) => {
    const tek = !!istem, kapatDugme = pencereMi ? '<button type="button" class="dugme ikinci" data-ekledim>Ekledim</button><button type="button" class="metin-dugme" data-kapat>Sonra hatırlat</button>' : '';
    kutu.innerHTML = neIse + (tek ? '' : pencereMi ? adimYaz() : '') + `<div class="dugmeler">${tek ? '<button type="button" class="dugme ana" data-ekle>Ekranıma koy</button>' : pencereMi ? '' : '<button type="button" class="dugme ana" data-goster>Nasıl yapılır, göster</button>'}${kapatDugme}</div><div role="status"></div>`;
    const durum = kutu.querySelector('[role=status]'), d = a => kutu.querySelector(`[data-${a}]`);
    if (d('kapat')) { d('kapat').onclick = () => kapat(true); d('ekledim').onclick = bitir; }
    if (d('goster')) d('goster').onclick = () => { d('goster').remove(); durum.innerHTML = adimYaz(); };
    if (d('ekle')) d('ekle').onclick = async () => {
      const i = istem; if (!i) { durum.innerHTML = adimYaz(); return; }
      istem = null; i.prompt();
      const {outcome} = await i.userChoice;
      if (outcome === 'accepted') bitir(); else if (pencereMi) kapat(true); else durum.innerHTML = adimYaz();
    };
  };
  const sabitler = [...document.querySelectorAll('[data-kisayol]')], ciz = () => sabitler.forEach(x => { x.hidden = ekli(); doldur(x.firstElementChild, false); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); istem = e; ciz(); if (pencere) doldur(pencere, true); });
  addEventListener('appinstalled', () => { bitir(); sabitler.forEach(x => { x.hidden = true; }); });
  ciz();
  if (ekli()) yaz('localStorage', EKLENDI);                  // simgeden açılmış: tarayıcıda da hatırlatma
  if (!eklendiMi()) {
    if (oku('sessionStorage', KAPANDI) || document.querySelector('.ders')) hapKoy();
    else setTimeout(() => { if (!eklendiMi()) ac(); }, 3000);
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') kapat(true); });
})();
