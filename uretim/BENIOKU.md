# Sayfa üretimi

`python3 uretim/uret.py` sayfaları yeniden yazar; iki kez çalıştırmak bir şey bozmaz.

- **Ders videosu yayınlanınca:** `yapay-zeka.json` içinde o dersin `youtube` alanına video kimliğini yaz, betiği çalıştır. `youtube` boşsa ders kapalı görünür, `yayin` o sırada görünen gündür.
- **Yeni eğitim:** `konular.json` dosyasına bir satır ekle (ana sayfa kartı ve bütün sayfalardaki üst şerit buradan gelir). Ders sayısı 10 değilse `varlik/akademi.js` içindeki `DERS` listesine, sertifikası için `varlik/sertifika.js` içindeki `DIZILER` listesine, yorumları için `uye-sunucu/isci.mjs` ve `yonetim.html` ile `varlik/uyelik.js` listelerine de ekle.
- Ders adresleri (`adres`) yayından sonra değişmez; ilerleme `numara` ile tutulur.
