# Umay Akademi üyelik sunucusu

Üyelik ve ders yorumları. Cloudflare Workers Free üzerinde çalışır; kayıtlar AB içindeki tek bir SQLite nesnesinde durur. Site GitHub Pages'te kalır, `varlik/uyelik.js` bu sunucuyla konuşur.

- Kurulum: Cloudflare > Workers > Import a repository. Depo `egitim.kozaajans.com`, kök klasör `uye-sunucu`, yayın komutu `npx wrangler deploy`.
- Gizli ayar (Settings > Variables and Secrets, türü Secret): `YONETIM_SIFRE`, en az 12 karakter. Boşsa yönetim sayfası kapalıdır.
- Google girişi: Google Cloud'da "External" uygulama, "Web application" istemcisi. Yetkili dönüş adresi: sunucu adresi + `/google/don`. İzinler yalnız `openid`, `email`, `profile`. Uygulama "In production" olmalı. İstemci kimliği `wrangler.jsonc` içinde `GOOGLE_ID`, gizli anahtar Cloudflare'de Secret olarak `GOOGLE_GIZLI`. Google Cloud projesi: Umay Akademi.
- Çıkan adres `varlik/uyelik.js` içindeki `SUNUCU` satırına yazılır.
- Yönetim sayfası: sunucu adresi + `/yonetim`. Bekleyen yorumlar, yazanın adı ve e-postasıyla görünür; onaylanmayan yorum sitede çıkmaz.
- Deneme: `.dev.vars` içine `YONETIM_SIFRE=...` ve `IZINLI=http://localhost:8160`, sonra `npx wrangler dev`. Sınama: `npm test`.

Üye paneli (`varlik/uyelik.js`, ana sayfadaki Üyeliğim): profil resmi, ad, şifre, yorumlar, sertifikalar, üyelik iptali. Resim cihazda 176 piksele küçültülür, yönetim onaylayınca yorumların yanında görünür. Yorum, yazıldığı günkü adla kalır. Sertifika için sunucuya yalnız dizi ve gün yazılır; ad ve fotoğraf cihazda kalır, çünkü sertifikaya çocuğun adı yazılabilir. Sertifika formu `varlik/akademi.js` içindeki `BELGE`dir, hem panelde hem sertifika sayfasında kullanılır.
Yönetim: özet, yorumlar (toplu onay), resimler, üyeler (yorumu kapatma, şifre bağlantısı, silme).

Kurallar: üye Google ile ya da e-posta ve şifreyle girer. İki yol aynı e-postada bile ayrı üyeliktir, çünkü formdaki e-posta doğrulanmaz. Şifre tarayıcıda PBKDF2 ile işlenir (ücretsiz planda işlemci süresi az), sunucu sonucun tuzlu özetini saklar. Şifresini unutan üye e-posta yazar; yönetimde Üyeler, "Şifre bağlantısı" 24 saatlik bağlantı verir, yalnız kayıtlı adrese yollanır. Sitede yalnız ilk ad, yönetimde ad ve e-posta görünür. Bir yıl kullanılmayan üyelik kendiliğinden silinir. IP yalnız bellekte, en çok bir saat tutulur.
Sınır: günde 100.000 istek; bir ders açılışı bir istektir.
