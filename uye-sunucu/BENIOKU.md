# Umay Akademi üyelik sunucusu

Üyelik ve ders yorumları. Cloudflare Workers Free üzerinde çalışır; kayıtlar AB içindeki tek bir SQLite nesnesinde durur. Site GitHub Pages'te kalır, `varlik/uyelik.js` bu sunucuyla konuşur.

- Kurulum: Cloudflare > Workers > Import a repository. Depo `egitim.kozaajans.com`, kök klasör `uye-sunucu`, yayın komutu `npx wrangler deploy`.
- Gizli ayar (Settings > Variables and Secrets, türü Secret): `YONETIM_SIFRE`, en az 12 karakter. Boşsa yönetim sayfası kapalıdır.
- Çıkan adres `varlik/uyelik.js` içindeki `SUNUCU` satırına yazılır.
- Yönetim sayfası: sunucu adresi + `/yonetim`. Bekleyen yorumlar, yazanın adı ve e-postasıyla görünür; onaylanmayan yorum sitede çıkmaz.
- Deneme: `.dev.vars` içine `YONETIM_SIFRE=...` ve `IZINLI=http://localhost:8160`, sonra `npx wrangler dev`. Sınama: `npm test`.

Kurallar: e-posta doğrulanmaz, bu yüzden aynı e-postayla yapılan her üyelik ayrı kayıttır ve eski kaydın bilgisini göstermez. Bir yıl kullanılmayan üyelik kendiliğinden silinir. IP yalnız bellekte, en çok bir saat tutulur.
Sınır: günde 100.000 istek; bir ders açılışı bir istektir.
