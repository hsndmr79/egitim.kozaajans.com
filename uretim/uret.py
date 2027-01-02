#!/usr/bin/env python3
"""Umay Akademi: üst menü, ana sayfa, eğitim sayfaları ve yapay zeka dersleri. Ayrıntı: BENIOKU.md"""
import json, re
from html import escape as e
from pathlib import Path
from urllib.parse import quote

KOK = Path(__file__).resolve().parent.parent
SITE, KOZA = 'https://egitim.kozaajans.com/', 'https://kozaajans.com/'
KONULAR = json.loads((KOK / 'uretim/konular.json').read_text('utf8'))
DERSLER = json.loads((KOK / 'uretim/yapay-zeka.json').read_text('utf8'))
BASAMAK = [('Tanı', 'Yapay zeka nedir, nasıl açılır, nerede yanılır?', 1, 3), ('Doğru ve güvenli kullan', 'Nasıl sorulur, nasıl düzelttirilir, nasıl korunulur?', 4, 8),
           ('Kendi asistanını kur', 'Bir işi yapan yardımcı adım adım nasıl kurulur?', 9, 13), ('Daha iyi iste, işine uydur', 'Yapay zeka senin işini nasıl kolaylaştırır?', 14, 20),
           ('Nişini bul, işini kur', 'Niş nedir, nasıl araştırılır, iş nasıl başlatılır?', 21, 24), ('Kendi ajanını kur', 'Basit bir ajan nasıl kurulur ve durdurulur?', 25, 28)]
DIZI, YZ = 'yapay-zeka-temel', 'yapay-zeka/'
MENU = [('Ana Sayfa', ''), ('Hizmetler', '#hizmetler'), ('Markalarımız', '#markalar'), ('Projelerimiz', '#projeler'), ('Sosyal Sorumluluk', 'sosyal-sorumluluk/')]
UYESIZ = "<script>try{if(!localStorage.getItem('umayAkademiUye'))document.documentElement.classList.add('uyesiz')}catch(e){document.documentElement.classList.add('uyesiz')}</script>"
KISAYOL = '<section class="kap kisayol" data-kisayol hidden><div class="kutu"></div></section>'


def ust(r, konu):
    """r: sitenin köküne giden göreli yol, konu: açık olan eğitimin adresi, '' ana sayfa, None hiçbiri"""
    nav = ''.join(f'<a href="{KOZA}{u}">{a}</a>' for a, u in MENU)
    nav += f'<a class="secili" href="{r}">Umay Akademi</a><a href="{KOZA}blog/">Blog</a><a href="{r}#uyelik" id="uyeBag">Giriş yap / Üye ol</a>'
    sec = lambda a: ' aria-current="page"' if a == konu else ''
    serit = f'<a href="{r}"{sec("")}>Tümü</a>' + ''.join(f'<a href="{r}{k["adres"]}/"{sec(k["adres"])}>{k["kisa"]}</a>' for k in KONULAR)
    return f'''<header class="ust" id="ust"><div class="kap">
  <a class="marka" href="{KOZA}" aria-label="Koza Ajans ana sayfa"><img src="{r}varlik/koza-logo.svg" alt="Koza Ajans" width="143" height="34"></a>
  <nav id="anaMenu" aria-label="Ana menü">{nav}</nav>
  <a class="ev" href="{KOZA}">Ana Sayfa</a>
  <button class="menu-dugme" id="menuDugme" type="button" aria-label="Menü" aria-expanded="false" aria-controls="anaMenu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path class="cizgi" d="M4 7h16M4 12h16M4 17h16"/><path class="carpi" d="M6 6l12 12M18 6 6 18"/></svg></button>
</div><nav class="konu-serit" aria-label="Eğitimler"><div class="kap">{serit}</div></nav></header>'''


def bas_ek(r):
    return f'<link rel="manifest" href="{r}site.webmanifest"><link rel="apple-touch-icon" href="{r}varlik/simge-180.png"><meta name="apple-mobile-web-app-title" content="Umay Akademi">'


def sayfa(yol, baslik, aciklama, icerik, konu, govde='yz', resim='varlik/umay-paylasim.jpg', ek='', veri='', alt='', dosya='index.html'):
    r = '../' * yol.count('/')
    (KOK / yol).mkdir(parents=True, exist_ok=True)
    (KOK / yol / dosya).write_text(f'''<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(baslik)}</title>
<meta name="description" content="{e(aciklama)}">
<link rel="canonical" href="{SITE}{yol}">
<meta name="theme-color" content="#1E2A44">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(baslik)}">
<meta property="og:description" content="{e(aciklama)}">
<meta property="og:url" content="{SITE}{yol}">
<meta property="og:image" content="{SITE}{resim}">
<link rel="icon" href="{r}varlik/koza-simge.svg" type="image/svg+xml">
<link rel="stylesheet" href="{r}varlik/akademi.css">
{bas_ek(r)}
{UYESIZ}{ek}
</head>
<body class="{govde}">
<a class="atla" href="#icerik">İçeriğe geç</a>
{ust(r, konu)}
<main id="icerik">
{icerik}
{veri}
</main>
<footer><div class="kap">
  <p>{alt}</p>
  <p>Üyelik, bütün dersler ve sertifikalar ücretsizdir. Videolardaki sesler ve çizimler yapay zekâ ile üretilmiştir.</p>
  <nav aria-label="Yasal"><a href="{r}uyelik-aydinlatma/">Üyelik Aydınlatma Metni</a><a href="{KOZA}yasal/kvkk.html">KVKK Aydınlatma Metni</a><a href="{KOZA}yasal/gizlilik.html">Gizlilik Politikası</a><a href="{KOZA}yasal/kullanim-sartlari.html">Kullanım Şartları</a></nav>
  <p class="telif"><a href="{KOZA}" aria-label="Koza Ajans, kozaajans.com"><img src="{r}varlik/koza-simge.svg" alt="" width="24" height="24"></a><span>© Copyright <span id="telifYil">2026</span> <a href="{KOZA}">Koza Ajans</a> Tüm Hakları Saklıdır.</span></p>
</div></footer>
<script src="{r}varlik/akademi.js" defer></script>
<script src="{r}varlik/uyelik.js" defer></script>
<script src="{r}varlik/kisayol.js" defer></script>
</body>
</html>
''', 'utf8')


js = lambda v: json.dumps(v, ensure_ascii=False).replace('</', '<\\/')
ders_yol = lambda d: YZ + d['adres'] + '/'


def yz_veri(r):
    """akademi.js'in okuduğu kayıt. acilis boşsa ders kapalıdır."""
    return {'kimlik': DIZI, 'ad': 'Yapay Zeka Temel Eğitimi', 'hitap': 'sen', 'toplam': 28, 'adres': r + YZ,
            'bolumler': {d['no']: {'baslik': d['ad'], 'adres': r + ders_yol(d), **({} if d['youtube'] else {'acilis': ''})} for d in DERSLER}}


def satir(d, r, su=None, fayda=True):
    sure = ('2 dk' if d['no'] else '1,5 dk') if d['youtube'] else d['yayin'] or 'Yakında'
    return (f'<li data-bolum="{d["no"]}"{"" if d["youtube"] else " class=bekler"}><a href="{r}{ders_yol(d)}"{" aria-current=page" if su == d["no"] else ""}><i>{d["no"] or "▸"}</i>'
            f'<span>{e(d["ad"])}{f"<small>{e(d["fayda"])}</small>" if fayda else ""}</span><em>{sure}</em></a></li>')


def ilerleme(r):
    return (f'<div class="ilerleme"><h2 id="tamam">28 dersin 0\'ı tamam</h2><div class="cubuk" role="progressbar" aria-label="Tamamlanan ders" aria-valuemin="0" aria-valuemax="28" aria-valuenow="0" id="cubuk"><i></i></div>'
            f'<a class="dugme ana" id="belgeBag" href="{r}finansal-okuryazarlik/sertifika/" hidden>Sertifikanı al</a>'
            '<p class="kucuk">Her derste video, 3 soruluk oyun ve küçük bir görev var. 28 dersi izleyip her oyunda en az 2 doğru yapınca ücretsiz katılım sertifikanı alırsın. Fotoğraflı ya da fotoğrafsız, PDF ya da resim olarak indirirsin.</p></div>')


def devam(kimlik, href, yazi, ilk):
    return (f'<div class="dugmeler"><a class="dugme ana" href="{href}" data-devam="{kimlik}">{yazi}</a><a class="dugme ikinci" href="{ilk}" data-bastan="{kimlik}" hidden>Baştan başla</a></div>'
            f'<p class="kucuk kaldigin" data-kaldigin="{kimlik}" hidden></p>')


YZ_ALT = 'Hazırlayan: Koza Ajans. Bu eğitim genel bilgi verir. Hiçbir iş, ürün ya da kazanç önerilmez.'


def yapay_zeka():
    r, ilk = '../', '../' + ders_yol(DERSLER[0])
    basamaklar = ''.join(f'<section class="basamak"><h2>{i}. basamak: {a}</h2><p>{s}</p><ol class="bolumler">{"".join(satir(d, r) for d in DERSLER[x:y + 1])}</ol></section>' for i, (a, s, x, y) in enumerate(BASAMAK, 1))
    sayfa(YZ, 'Yapay Zeka Temel Eğitimi · Ücretsiz · Umay Akademi', 'Sıfırdan başla, kendi yardımcını kur. 28 kısa ders, oyunlar, görevler ve katılım sertifikası. Üyelik ve eğitim tamamen ücretsiz.', f'''<section class="dizi-bas"><div class="kap"><div><a class="geri" href="{r}">Umay Akademi</a><h1>Yapay Zeka Temel Eğitimi</h1>
  <p class="alt"><b>Sıfırdan başla, kendi yardımcını kur.</b> Önce tanırsın, sonra doğru kullanırsın, en sonunda kendi yardımcını kendin kurarsın. Hiçbir şey bilmediğini kabul ederek başlıyoruz.</p>
  {devam(DIZI, ilk, 'Derse başla', ilk)}</div><img class="sahne" src="{r}varlik/yz/uclu.jpg" alt="Ayşe Teyze, Umay ve Kemal Usta salonda" width="1280" height="720"></div></section>
<section class="bedava"><div class="kap"><strong>0 lira</strong><p>28 dersin tamamı ücretsiz. Üyelik ücretsiz, sertifika ücretsiz. Dersleri ücretsiz yapay zeka hesabıyla uygularsın.</p></div></section>
<div class="kap iki-sutun"><div><section class="basamak"><h2>Başlangıç</h2><ol class="bolumler">{satir(DERSLER[0], r)}</ol></section>{basamaklar}</div>
<aside>{ilerleme(r)}<h2 class="yan-baslik">Bu eğitim sana göre mi?</h2><p>Yapay zekayı hiç bilmiyorsan evet. Esnaf, ev hanımı, emekli, çalışan ya da iş arayan herkes aynı yolu izler. Kendine nasıl uyarlayacağını da öğrenirsin.</p>
<h2 class="yan-baslik">Finans eğitiminden farkı</h2><p>Bu ayrı bir eğitimdir. Para yönetimi için <a href="{r}finansal-okuryazarlik/">finansal okuryazarlık</a> eğitimine bak, o da ücretsiz.</p></aside></div>
{KISAYOL}''', 'yapay-zeka', resim='varlik/yz/uclu.jpg', veri=f'<script type="application/json" id="akademiVeri">{js([yz_veri(r)])}</script>', alt=YZ_ALT)


def oyun(o):
    if not o: return ''
    soru = ''.join(f'<fieldset class="soru" data-dogru="{q["d"] + 1}"><legend><span>{i}. soru</span> {e(q["s"])}</legend>' + ''.join(f'<button type="button" class="secenek" data-sira="{j}">{e(x)}</button>' for j, x in enumerate(q['o'], 1))
                   + f'\n  <p class="aciklama" role="status" data-metin="{e(q["a"])}"></p></fieldset>' for i, q in enumerate(o['sorular'], 1))
    return f'''<section class="kutu" id="test" data-uye><h2>Oyun: {e(o["ad"])}</h2><p class="kucuk">3 soru. En az 2 doğruyla ders tamamlanır, istediğin kadar tekrar oynarsın.</p>{soru}
    <div id="testSonuc" class="sonuc" tabindex="-1" hidden><p></p><button class="dugme ikinci" type="button" id="tekrar">Tekrar oyna</button></div></section>'''


def ders(d):
    n, r, yol = d['no'], '../../', ders_yol(d)
    b = next((i for i, x in enumerate(BASAMAK) if x[2] <= n <= x[3]), None)
    yan = DERSLER[BASAMAK[b][2]:BASAMAK[b][3] + 1] if b is not None else DERSLER[:4]
    ad = (f'Ders {n}: ' if n else '') + d['ad']
    gecis = (f'<a class="dugme ikinci" href="{r}{ders_yol(DERSLER[n - 1])}">Önceki ders</a>' if n else '') + (f'<a class="dugme ana" href="{r}{ders_yol(DERSLER[n + 1])}">Sonraki ders</a>' if n < 28 else f'<a class="dugme ana" href="{r}{YZ}">Bütün dersler</a>')
    bas = f'<a class="geri" href="{r}{YZ}">Yapay Zeka Temel Eğitimi{f" · {b + 1}. basamak" if b is not None else ""}</a>\n  <h1>{e(ad)}</h1><p class="alt"><b>Bu dersin sonunda:</b> {e(d["fayda"])}</p>'
    ek = ''
    if not d['youtube']:
        ek = '<script>document.documentElement.classList.add("kapali")</script><meta name="robots" content="noindex">'
        gun = d['yayin'] + "'ta açılıyor" if d['yayin'] else 'yakında açılıyor'
        govde = f'<div class="kutu"><h2>Bu ders {gun}</h2><p>{"Videosu o gün burada yayınlanacak." if d["yayin"] else "Son düzeltmeleri yapılıyor."} O zamana kadar açık derslerle devam edebilirsin.</p><div class="dugmeler"><a class="dugme ana" href="{r}{YZ}">Açık dersleri gör</a></div></div>'
    else:
        kay = ''.join(f'<li>{e(x["b"])}: ' + ', '.join(f'<a href="{e(u)}" rel="noopener" target="_blank">{e(a)}</a>' for a, u in x['l']) + '</li>' for x in d['kaynak'])
        metin = ''.join(f'<h3>{e(a)}</h3>\n' + ''.join(f'<p><strong>{e(x)}:</strong> {e(y)}</p>\n' for x, y in s) for a, s in d['metin'])
        oner = quote(f'Umay Akademi: ücretsiz yapay zeka dersi. {d["ad"]} {SITE}{yol}', safe='/')
        govde = f'''<div class="uye-kart"><h2>Ücretsiz üye ol, dersi izle</h2><p>Üyelik de eğitimin tamamı da ücretsiz. Google hesabınla ya da e-postanla girersin. Kart ya da ödeme istemeyiz.</p><div id="uyeKart"></div></div>
  <div class="video" data-uye id="video" data-yt="{d['youtube']}"><img src="{r}varlik/yz/{d['kapak']}.jpg" alt="" width="1280" height="720">
  <button type="button" class="yt-goster" id="ytGoster"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg> Videoyu göster</button></div>
  <p class="kucuk" data-uye><span id="ytNot">Video YouTube'dan gelir. Göstermeyi seçersen YouTube'a bağlanılır, seçim bu cihazda hatırlanır.</span> <a href="{KOZA}yasal/gizlilik.html#youtube">Gizlilik</a> <button class="metin-dugme" type="button" id="ytKapat" hidden>YouTube bağlantısını kapat</button></p>
  {oyun(d['oyun'])}
  <section class="kutu" data-uye><h2>Bugünkü görevin</h2><p>{e(d['gorev'])}</p>
    <button class="dugme ikinci" type="button" id="gorev" aria-pressed="false">Görevi yaptım</button></section>
  <section class="kutu yorum" id="yorumlar" data-uye><h2>Sen ne dersin?</h2><form id="yorumForm"><label class="alan-ad" for="notum">Yorumun ya da sorun</label><textarea id="notum" rows="3" maxlength="600"></textarea><p class="kucuk">Yorumun onaylanınca ilk adınla burada görünür. Telefon, adres gibi bilgiler yazma.</p><button class="dugme ikinci" type="submit">Yorumu gönder</button><p class="bildirim" id="yorumNot" role="status"></p></form><ul class="yorum-liste" id="yorumListe" aria-label="Yorumlar"></ul></section>
  <details class="kutu" data-uye><summary>Dersin yazılı metni</summary><div class="metin">{metin}</div><button class="dugme ikinci" type="button" id="okudum">Metni okudum</button><p class="kucuk">Metni okumak, videoyu izlemek yerine geçer.</p></details>
  {f'<section><h2>Kaynaklar</h2><ul class="kaynak">{kay}</ul></section>' if kay else ''}
  <div class="destek"><a href="https://www.youtube.com/@umaykonusuyor?sub_confirmation=1" target="_blank" rel="noopener">Kanala abone ol</a><a href="https://wa.me/?text={oner}" target="_blank" rel="noopener">Arkadaşına öner</a></div>'''
    bolum = f'<script type="application/json" id="bolumVeri">{js({"dizi": DIZI, "bolum": n})}</script>' if d['youtube'] else ''
    sayfa(yol, f'{d["ad"]} · Yapay Zeka Temel Eğitimi · Umay Akademi', d['fayda'], f'''<div class="kap iki-sutun ders"><article>
  {bas}
  {govde}
  <nav class="gecis" aria-label="Dersler arası">{gecis}</nav>
</article><aside>{ilerleme(r)}<h2 class="yan-baslik">{f"{b + 1}. basamaktaki dersler" if b is not None else "Sıradaki dersler"}</h2><ol class="bolumler">{"".join(satir(x, r, n, False) for x in yan)}</ol></aside></div>''',
          'yapay-zeka', resim=f'varlik/yz/{d["kapak"]}.jpg', ek=ek, veri=f'<script type="application/json" id="akademiVeri">{js([yz_veri(r)])}</script>\n{bolum}', alt=YZ_ALT)


def yaz(yol, t):
    (KOK / yol).write_text(t, 'utf8')


def veri_ekle(yol, r):
    """Ana sayfa ve sertifika sayfasının eğitim listesine yapay zeka eğitimini ekler, sayfadaki finans kayıtlarını döndürür"""
    t = (KOK / yol).read_text('utf8')
    m = re.search(r'(<script type="application/json" id="akademiVeri">)(.*?)(</script>)', t, re.S)
    eski = [d for d in json.loads(m[2]) if d['kimlik'] != DIZI]
    yaz(yol, t[:m.start(2)] + js(eski + [yz_veri(r)]) + t[m.end(2):])
    return eski


def ana_sayfa():
    finans = veri_ekle('index.html', './')
    veri_ekle('finansal-okuryazarlik/sertifika/index.html', '../../')
    t = (KOK / 'index.html').read_text('utf8')
    kart = ''.join(f'''<article class="egitim {k['sinif']}"><img src="./{k['resim']}" alt="{k['alt']}" style="object-position:{k['odak']}"><div><span class="etiket">{k['etiket']}</span><h2>{k['ad']}</h2><p>{k['soz']}</p><p class="durum">{k['durum']}</p>
      <a class="dugme ana" href="./{k['adres']}/">{k['dugme']}</a><a class="geri" data-konu-devam="{' '.join(k['diziler'])}" href="./{k['adres']}/" hidden>Kaldığınız yerden devam edin</a></div></article>''' for k in KONULAR)
    yeni = f'''<!-- egitimler --><section class="kap giris-bas"><img class="akademi-logo" src="./varlik/umay-akademi-logo-sade.svg" alt="Umay Akademi" width="356" height="196"><div><h1>Hangi eğitimi istersiniz?</h1><p class="alt">Her eğitim ayrı bir konu. Hepsi tamamen ücretsiz.</p></div></section>
<section class="kap egitimler" id="diziler" aria-label="Eğitimler">{kart}</section>
<section class="bedava"><div class="kap"><strong>0 lira</strong><p>Üyelik ücretsiz. Derslerin tamamı ücretsiz. Sertifika ücretsiz. Kart bilgisi istemiyoruz.</p></div></section>
<section class="kap nasil"><h2>Her eğitim aynı şekilde ilerler</h2>
  <ol><li><b>Üye olun.</b> Bir kez, ücretsiz. Aynı üyelikle bütün eğitimlere girersiniz.</li>
  <li><b>İzleyin.</b> Kısa videoyu izleyin, dilerseniz yazılı metnini okuyun.</li>
  <li><b>Deneyin.</b> Soruları çözün, küçük görevi yapın. Derslerin altına yorum yazın.</li>
  <li><b>Sertifikanızı alın.</b> Bitirince ücretsiz katılım sertifikanızı indirin.</li></ol></section>
{KISAYOL}<!-- /egitimler -->'''
    bas = re.search(r'<!-- egitimler -->.*?<!-- /egitimler -->|<section class="kahraman">.*?(?=\n<section class="kap tasima" id="uyelik">)', t, re.S)
    t = t[:bas.start()] + yeni + t[bas.end():]
    t = re.sub(r'(<title>|og:title" content=")[^<"]*', r'\1Umay Akademi · Ücretsiz Finans ve Yapay Zeka Eğitimleri · Koza Ajans', t)
    t = re.sub(r'(name="description" content="|og:description" content=")[^"]*', r'\1Finansal okuryazarlık ve yapay zeka eğitimleri. Kısa dersler, mini testler, görevler ve katılım sertifikası. Üyelik ve eğitim tamamen ücretsiz.', t)
    t = t.replace('%C3%BCcretsiz%20finansal%20okuryazarl%C4%B1k%20e%C4%9Fitimi.', quote('ücretsiz finans ve yapay zeka eğitimleri.')).replace('Bu eğitim genel bilgi verir, yatırım tavsiyesi değildir. Hiçbir ürün, yatırım ya da coin önerilmez.', 'Eğitimler genel bilgi verir, yatırım tavsiyesi değildir. Hiçbir ürün, yatırım, iş ya da coin önerilmez.')
    yaz('index.html', t)
    return finans


DIZI_SOZ = {'gorev-cuzdan': 'İlk göreve başla', 'kayip-para-dosyasi': 'Dosyayı açın', 'gorev-cuzdan-2': 'Şehre gir', 'kayip-para-dosyasi-2': 'Dosyayı açın'}


def finans_sayfasi(finans):
    f = 'finansal-okuryazarlik/'
    kart = ''
    for d in finans:
        t = (KOK / f / d['kimlik'] / 'index.html').read_text('utf8')
        ozet, sure = re.search(r'<p class="alt">(.*?)</p>', t)[1], re.search(r'her biri yaklaşık \d dk', t)[0]
        ilk = '../' + d['bolumler']['1']['adres'].lstrip('./')
        kart += f'''<article class="dizi-kart {'dosya' if 'dosyasi' in d['kimlik'] else 'cuzdan'}"><p class="kim">Her yaş için</p><h2>{e(d['ad'])}</h2><p>{ozet}</p><p class="durum">10 bölüm · {sure} · ücretsiz</p>
      {devam(d['kimlik'], './' + d['kimlik'] + '/', DIZI_SOZ[d['kimlik']], ilk)}</article>'''
    veri = [{**d, 'adres': '../' + d['adres'].lstrip('./'), 'bolumler': {n: {**b, 'adres': '../' + b['adres'].lstrip('./')} for n, b in d['bolumler'].items()}} for d in finans]
    sayfa(f, 'Finansal Okuryazarlık Eğitimi · Ücretsiz · Umay Akademi', 'Paranızı yönetmeyi Umay\'la öğrenin. Dört dizi, 40 kısa bölüm, mini testler ve katılım sertifikası. Üyelik ve eğitim tamamen ücretsiz.', f'''<section class="dizi-bas finans-bas"><div class="kap"><a class="geri" href="../">Umay Akademi</a><h1>Finansal Okuryazarlık Eğitimi</h1><p class="alt">Paranızı yönetmeyi Umay'la öğrenin. Dört dizi, 40 kısa bölüm. İstediğiniz diziden başlayın.</p><span class="etiket">Tamamen ücretsiz</span></div></section>
<section class="kap diziler" aria-label="Diziler">{kart}</section>
{KISAYOL}''', 'finansal-okuryazarlik', govde='finans', veri=f'<script type="application/json" id="akademiVeri">{js(veri)}</script>', alt='Hazırlayan: Koza Ajans. Bu eğitim genel bilgi verir, yatırım tavsiyesi değildir. Hiçbir ürün, yatırım ya da coin önerilmez.')


def eski_sayfalar():
    """Öbür sayfalarda yalnız üst menü, simge bağlantıları ve baştan başlama düğmesi yenilenir"""
    for p in [KOK / 'index.html', KOK / 'uyelik-aydinlatma/index.html', *sorted((KOK / 'finansal-okuryazarlik').glob('*/**/index.html'))]:
        t = p.read_text('utf8')
        if 'id="anaMenu"' not in t: continue
        y = p.relative_to(KOK).as_posix(); d = y.count('/'); r = '../' * d or './'
        konu = '' if d == 0 else 'finansal-okuryazarlik' if y.startswith('finansal') and '/sertifika/' not in y else None
        t = re.sub(r'<header class="ust".*?</header>', lambda m: ust(r, konu), t, flags=re.S)
        if 'rel="manifest"' not in t: t = t.replace('<script>try{', bas_ek(r) + '\n<script>try{', 1)
        if 'kisayol.js' not in t: t = t.replace('</body>', f'<script src="{r}varlik/kisayol.js" defer></script>\n</body>')
        if 'data-bastan' not in t and 'class="dizi-bas"' in t:
            k = y.split('/')[1]
            t = re.sub(rf'<a class="dugme ana" href="([^"]*)" data-devam="{k}">([^<]*)</a>', lambda m: devam(k, m[1], m[2], m[1]), t)
        if '/sertifika/' in y: t = t.replace('Bir dizinin 10 bölümünü izleyin, her testte en az 3 doğru yapın. Sertifikanız burada açılır.', 'Finans dizilerinde 10 bölümü izleyin, her testte en az 3 doğru yapın. Yapay zeka eğitiminde 28 dersi izleyin, her oyunda en az 2 doğru yapın. Sertifikanız burada açılır.')
        p.write_text(t, 'utf8')


def bulunamadi():
    """Yanlış adrese gelenler için 404 sayfası. Her derinlikte açıldığından bütün yollar kökten başlar"""
    sayfa('', 'Sayfa bulunamadı · Umay Akademi', 'Bu adreste sayfa yok. Umay Akademi eğitimlerine buradan dönebilirsiniz.', '''<section class="dizi-bas"><div class="kap"><div><h1>Bu sayfayı bulamadık</h1><p class="alt">Adres yanlış yazılmış ya da sayfa taşınmış olabilir.</p><p><a class="dugme ana" href="./">Eğitimlere dön</a></p></div></div></section>''', None, ek='<meta name="robots" content="noindex">', dosya='404.html')
    t = (KOK / '404.html').read_text('utf8').replace('href="#uyelik"', 'href="./#uyelik"')
    yaz('404.html', re.sub(r'\n<link rel="canonical"[^>]*>|\n<meta property="og:url"[^>]*>', '', re.sub(r'(href|src)="(?:\./)?(?!https?:|#|/|mailto:)([^"]*)"', r'\1="/\2"', t)))


def site_haritasi():
    """Arama motorları için açık sayfaların listesi"""
    yollar = sorted(p.parent.relative_to(KOK).as_posix() for p in KOK.glob('**/index.html') if not {'uye-sunucu', 'uretim'} & set(p.relative_to(KOK).parts) and 'noindex' not in p.read_text('utf8'))
    yaz('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f"<url><loc>{SITE}{'' if y == '.' else y + '/'}</loc></url>\n" for y in yollar) + '</urlset>\n')
    yaz('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n')


if __name__ == '__main__':
    assert [d['no'] for d in DERSLER] == list(range(29))
    for d in DERSLER:
        assert re.fullmatch(r'[\w-]{11}|', d['youtube']), d['no']
        assert not d['no'] or len(d['oyun']['sorular']) == 3 and all(0 <= q['d'] < len(q['o']) for q in d['oyun']['sorular']), d['no']
    finans = ana_sayfa()
    finans_sayfasi(finans); yapay_zeka()
    for d in DERSLER: ders(d)
    eski_sayfalar()
    bulunamadi(); site_haritasi()
    print('Tamam.', sum(bool(d['youtube']) for d in DERSLER), 'ders açık')
