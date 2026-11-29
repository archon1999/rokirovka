# Rokirovka serveri

Ilova serverda alohida Compose loyihasida ishlaydi. Domen Ahost’dan Cloudflare’ga ulangan. Joriy release `/opt/rokirovka/current/release.json`, tekshiruv natijalari `/opt/rokirovka/shared/deployment-status.json`, domen faollashtirish holati `/opt/rokirovka/shared/domain-activation.json` ichida saqlanadi.

## Ishlayotgan nusxa

| Qism | Qiymat |
| --- | --- |
| Server | `root@193.164.17.34`, Ubuntu 24.04 |
| Manzil | `https://rokirovka.uz` |
| Release va revision | `/opt/rokirovka/current/release.json` |
| Faol symlink | `/opt/rokirovka/current` |
| Compose project | `rokirovka` |
| API | `127.0.0.1:18326`, tashqi interfeysga ochilmagan |
| PostgreSQL | `postgres:17-alpine`, `rokirovka_postgres-data` volume |
| Frontend | `current/frontend/dist`, mahalliy production build |
| Nginx | `/etc/nginx/conf.d/rokirovka.conf` |
| Maxfiy qiymatlar | `/opt/rokirovka/shared/runtime.env`, root, `0600` |
| Tekshiruv xulosasi | `/opt/rokirovka/shared/deployment-status.json` |

Runtime env faqat serverda yaratilgan. Uni Git’ga qo‘shmang va `docker compose config` chiqishini saqlamang; tekshirish uchun `config --quiet` ishlating. Standart admin akkaunti yaratilmagan.

Jonli partiyalardagi tanlangan yurishlarni `fair-play` xizmati Stockfish bilan tekshiradi. U backend bilan bir xil image’dan ishga tushadi. `play.0004` migratsiyasidan keyin backend va turnir xizmati bilan birga yangilanadi. Lokal tekshiruv uchun `python manage.py run_fair_play --once` navbatdagi 12 tagacha vaziyatni qayta ishlaydi. Superuser `/admin` sahifasida tekshiruvga ajratilgan partiyalarni ko‘radi. Namunalar 30 kun saqlanadi.

Do‘stona turnirlar uchun `tournaments` worker xizmati backend bilan bir xil image’da ishlaydi. Uni migrate’dan keyin backend bilan birga yangilang. Heartbeat healthcheck va rollback tartibi: [do‘stona turnirlar tekshiruvi](friendly-tournaments-review.md).

2026-11-01 02:46 Toshkent vaqtidagi faol release: `20261031T214413Z-30d40ac9` (`30d40ac93b16e140a1691104855355e907ccacb7`). Lokal tahlilni bloklagan takroriy COOP sarlavhasi tuzatildi; GET va HEAD’da aynan bitta COOP/COEP tekshiriladi. Tahlil oynasiga izoh/NAG, variantni ko‘tarish/o‘chirish, Undo/Redo, brauzerda autosave, bosiladigan PV yurishlari va diqqat rejimi qo‘shildi. MultiPV qatorlari bir xil tugallangan chuqurlikdan olinadi. 115 frontend testi, TypeScript/production build, yangi image’da 132 PostgreSQL testi va production checks o‘tdi. Backend va frontend birga yangilandi; kontent va baza sxemasi o‘zgartirilmadi. Boshqa 67 konteyner ID’si saqlandi. Backup: `/opt/rokirovka/backups/daily-20261031T214532Z.dump`. 143 sitemap URL, SEO metadata, haqiqiy 404, noindex, eski hashli assetlar va API health tekshirildi. Jonli Chrome’da Opera pozitsiyasi chuqurlik 19’da uchta alohida davom qaytardi, sahifa 1440×765 viewportga scrollsiz sig‘di, header/content x=100 va kengligi 1240 px. Tafsilotlar: [analysis workspace](analysis-workspace-review.md).

2026-11-01 01:33 Toshkent vaqtidagi faol release: `20261031T203042Z-c170722e` (`c170722ededad0b8ba3d1f6ec63bd6ce687959d4`). Partiya doskasi teng yon ustunlar orasiga markazlashtirildi; chapda boshqaruvlar, o‘ngda tarix va replay bor. Mobil va yotiq ekranlar hamda mos skeleton tekshirildi. 101 frontend testi, TypeScript, production build va yangi image’da 131 PostgreSQL testi o‘tdi. Backend kodi, kontent va deploy konfiguratsiyasi bir xil; yangi HTML index uchun image qayta qurildi. Import va migratsiya bajarilmadi. Nginx o‘zgarmadi va reload qilinmadi; qolgan 66 konteyner ID’si saqlandi. Backup: `/opt/rokirovka/backups/daily-20261031T203305Z.dump`. Jonli Chrome’da doska markazidagi farq 0 px, sahifada scroll va konsol xatosi yo‘q. Tafsilotlar: [centered game workspace](centered-game-workspace.md).

2026-10-31 17:05 Toshkent vaqtidagi faol SEO release’i: `20261031T120346Z-7862799f` (`7862799f1f293ed4ee8847748ab0740303b62e12`). Backend va frontend birga yangilandi: serverdan title/description/canonical, Open Graph va JSON-LD, haqiqiy 404/noindex, robots va 143 URL’li sitemap beriladi. Sahifa tanasi hali React orqali render bo‘ladi. Portretlar uchun 40 ta hashli WebP variant qo‘shildi. 131 PostgreSQL testi, 101 frontend testi, production build va Django production tekshiruvi o‘tdi. Kontent fayllari avvalgi release bilan bir xil; import va migratsiya bajarilmadi. Faqat backend konteyneri yangilandi, qolgan 66 konteyner ID’si saqlandi. Backup: `/opt/rokirovka/backups/daily-20261031T120517Z.dump`; Nginx nusxasi: `/opt/rokirovka/shared/nginx-before-20261031T120346Z-7862799f.conf`.

**Yangi build tartibi:** backend image ichiga `frontend/dist/index.html` ham kiradi. Avval frontend’ni build qiling, keyin shu build bilan backend image’ni quring. Entry asset hash’lari o‘zgarganda backend ham yangilanishi kerak; avvalgi frontend-only symlink yordamchilari yetarli emas. Eski ochiq tablar uchun avvalgi hashli assetlarni saqlang. Nginx document so‘rovlarini Django’ga, statik fayllarni esa bevosita `dist` papkasiga yuboradi.

Cloudflare’da Google Search Console tasdiqlash TXT yozuvi qo‘shildi; uni saqlang. Search Console sitemap detail oynasida muvaffaqiyat va 143 aniqlangan sahifa ko‘rinadi; bosh sahifa Google indeksida. Qo‘lda qayta indekslash so‘rovi Google reCAPTCHA aloqa xatosi tufayli tasdiqlanmadi. Yakuniy PageSpeed: mobil 94, desktop 95, accessibility/best practices/SEO har ikkala rejimda 100. O‘lchovlar va cheklovlar: [SEO review](seo-review.md).

2026-10-31 16:37 Toshkent vaqtidagi joriy kontent release’i: `20261031T113440Z-f6670c9f` (`f6670c9ff0a70558ec7becfbb72ab3f1a8a46c59`). Nakamura–Sindarovning 29-oktabrdagi Clutch Chess rapid partiyasi, o‘zbekcha savol va manba izohi qo‘shildi. 2026 Olimpiadasi jamoaviy oltini besh o‘yinchi profiliga ulandi; Abdusattorovning 1-doska oltini va Qosimjonovning sardorlik roli alohida saqlandi. Arxivda 36 partiya va 54 natija bor. Yangi kontent va testlar haqiqiy PostgreSQL’da **126 test**, brauzer qoidalari bilan **101 frontend testi** orqali tekshirildi. API’da partiya, har besh profil va yangilangan to‘plamlar tekshirildi.

Frontend assetlari `5ff06be9` release’idan saqlandi. To‘plamlar `/content/` faylidan o‘qilgani uchun backend image yangi kontent bilan qayta qurildi; ilova runtime manbalari o‘zgarmagan. Faqat `rokirovka-backend-1` yangilandi, qolgan 66 konteyner ID’si saqlandi; PostgreSQL va Nginx qayta ishga tushirilmadi. Importdan oldingi backup: `/opt/rokirovka/backups/daily-20261031T113628Z.dump`. Tor doiradagi atomik import 20 aloqasiz model jadvali, foydalanuvchilar, progress va avvalgi partiya yozuvlarini o‘zgartirmadi; import qayta bajarilganda dublikat yo‘q. Reyting snapshotlari qayta import qilinmadi. Oldingi symlink ma’lumotlari release ichidagi `previous-release.txt` da; kontentni qaytarish kerak bo‘lsa butun bazani tiklash o‘rniga faqat tegishli arxiv yozuvlarini backup bilan solishtirib qaytaring.

2026-10-31 02:37 Toshkent vaqtida frontend `20261030T213531Z-5ff06be9` release’iga yangilandi (`5ff06be97a8b7eb1ca92372cc20d174590aab080`). Mobil doska boshqaruvi, ixcham masala/poyga va kompyuter partiyasi oynalari, header kengligi hamda sozlanadigan lokal Stockfish 19 smallnet chiqarildi. 101 frontend testi, production build va npm audit (0 muammo) o‘tdi. Mahalliy touch tap/drag, qonuniy kataklar, olish halqasi, otga aylanish, oddiy masalada qo‘lda davom etish va sakkiz kishilik poyga tekshirildi. Poyga va kompyuter partiyasi 375×667, yotiq partiya 667×375 viewportga scrollsiz sig‘di. Izolyatsiya qilingan QA akkauntlari tozalandi, avvalgi akkauntlar fingerprintlari o‘zgarmadi. Foydalanuvchi test davomida ishlata boshlagan mahalliy mehmon va uning yangi partiyasi saqlandi.

Backend `20261030T131258Z-d3d2b1d1` release’ida qoldi; uning PostgreSQL’da o‘tgan 124 testi haqidagi dalil saqlandi. Backend, kontent va Nginx’dan boshqa deploy fayllari oldingi release bilan bir xil ekanligi tekshirildi. Nginx’da faqat lokal WASM uchun COOP `same-origin` va COEP `require-corp` sarlavhalari qo‘shildi; avvalgi konfiguratsiya `/opt/rokirovka/shared/nginx-before-20261030T213531Z-5ff06be9.conf` ga saqlandi. `nginx -t` va reload o‘tdi. Deployment xatosida symlink va eski virtual host avtomatik tiklanadi. Barcha 67 ishlayotgan konteynerning ID’si saqlandi; migratsiya bajarilmadi. Ommaviy HTML, HTTPS, `/api/health/`, engine fayllari, WASM MIME turi va izolyatsiya sarlavhalari tekshirildi. Jonli brauzerda Stockfish 19 haqiqiy beshta davom va beshta strelka chiqardi, konsol xatosi yo‘q. 1280×720 ekranda header va kontent x=40, kengligi 1200; sahifa viewportga teng. Ochiq eski tablar uchun oldingi hashli assetlar saqlangan.

Tahlildagi engine qurilmada, alohida worker ichida ishlaydi. Rasmiy Lichess `stockfish-web` 0.5.0 paketi, NNUE, GPL litsenziyasi, manba arxivlari va checksumlar `/engine/stockfish19-v0.5.0/` dan beriladi. Kompyuter partiyalari va server sharhi avvalgi backend Stockfish’dan foydalanadi. Brauzer sozlamalari: 0.5–8 soniya, 1–5 davom, 0–5 strelka, qurilmaga mos 1–8 oqim, 16–128 MB hash. Engine birinchi yoqilganda yuklanadi.

## Domenni ulash

2026-10-30 Ahost panelida `alina.ns.cloudflare.com` va `boyd.ns.cloudflare.com` nameserverlari saqlandi. Cloudflare Free zonasida quyidagi yozuvlar proxied holatda, TLS rejimi Full (Strict). DNSSEC uchun DS yozuvi topilmadi. Eski Ahost nameserverlari olib tashlandi.

2026-10-30 17:21 Toshkent vaqtida domen faollashtirish avtomatik tugadi. Avvalgi DNS `SERVFAIL` holati bartaraf bo‘ldi; Let's Encrypt origin sertifikati olindi va HTTPS konfiguratsiyasi o‘rnatildi. Ommaviy HTTPS brauzerda tekshirildi: profil, atamalar qidiruvi va mashqlar yangi kontentni ko‘rsatmoqda. HTTP hamda www manzillari `308` bilan `https://rokirovka.uz/` ga yo‘naltiriladi. Domenni kutgan vaqtinchalik timer o‘chirilgan.

| Yozuv | Turi | Qiymat |
| --- | --- | --- |
| `@` | A | `193.164.17.34` |
| `www` | CNAME | `rokirovka.uz` |

Serverning o‘z IPv6 manzili qo‘shilmadi; proxied yozuv uchun Cloudflare qaytaradigan IPv6 edge manzilidir. Faollashtirishni tiklash kerak bo‘lsa:

```bash
bash /opt/rokirovka/shared/enable-domain.sh
```

Skriptning manbasi `deploy/enable-domain.sh`. U ikkita public resolverda asosiy domen va www’ni tekshiradi; DNS tayyor bo‘lmaganda sertifikat so‘ramaydi. So‘ng webroot orqali Let's Encrypt sertifikatini oladi, joriy HTTP konfiguratsiyasini root’ning shared papkasiga saqlaydi va `deploy/nginx.production.conf` ni o‘rnatadi. Nginx tekshiruvi xato bersa avvalgi konfiguratsiyani tiklaydi. Certbot timer va faqat shu sertifikat yangilanganda Nginx’ni qayta yuklaydigan hook qo‘shiladi.

`rokirovka-domain-activation.timer` har besh daqiqada shu preflight’ni bajaradi. DNS hali tayyor bo‘lmasa sertifikat so‘ralmaydi. Domen HTTPS orqali sog‘lom javob berganda timer o‘zini o‘chiradi; 48 soatdan keyin yoki sertifikat/Nginx xatosida ham to‘xtaydi. `journalctl -u rokirovka-domain-activation.service -n 40` bilan sababini ko‘ring. Xato tuzatilgach `systemctl enable --now rokirovka-domain-activation.timer` va `systemctl start rokirovka-domain-activation.service` bilan davom ettirish mumkin.

HTTPS tekshiruv natijalari `/opt/rokirovka/shared/public-https-check.json` ichida saqlanadi. 2026-10-30 18:26 Toshkent vaqtida sertifikatni yangilash sinovi ham o‘tdi. Qo‘lda yangilanish sinovi: `certbot renew --cert-name rokirovka.uz --dry-run --no-random-sleep-on-renew`. Nginx haqiqiy mijoz IP’sini faqat Cloudflare’ning rasmiy tarmoqlaridan kelgan `CF-Connecting-IP` orqali qabul qiladi.

## Boshqarish

Serverdagi Bash sessiyasida:

```bash
release=$(readlink -f /opt/rokirovka/current)
compose=(docker compose --env-file /opt/rokirovka/shared/runtime.env \
  --env-file "$release/deploy.env" -f "$release/deploy/compose.production.yaml")
"${compose[@]}" ps
"${compose[@]}" logs --tail 80 backend
curl --fail -H 'X-Forwarded-Proto: https' http://127.0.0.1:18326/api/health/
"${compose[@]}" exec backend python manage.py createsuperuser
```

Backend UID 10001 bilan, read-only fayl tizimida ishlaydi. Limitlar: backend 1 GiB/2 CPU, baza 512 MiB/1 CPU. Loglar aylantiriladi. Stockfish `/usr/games/stockfish` orqali ishlaydi. Serverdagi boshqa loyihalar va ularning Nginx konfiguratsiyalari o‘zgartirilmadi.

## Backup va tiklash

`rokirovka-backup.timer` har kuni Toshkent vaqti bilan 04:15 dan keyingi besh daqiqa ichida ishga tushadi. `/opt/rokirovka/backups/daily-*.dump` ichida eng yangi 14 ta custom-format PostgreSQL nusxasi saqlanadi; fayllar `0600`. Timer va service `/etc/systemd/system/rokirovka-backup.*` ichida.

```bash
systemctl start rokirovka-backup.service
systemctl list-timers rokirovka-backup.timer
journalctl -u rokirovka-backup.service --no-pager -n 20
```

Yangi release nusxasi alohida `rokirovka_verify_d3d2b1d1` bazasiga to‘liq tiklandi: 30 dars, 72 atama, 1805 masala, 35 partiya, profil va natijalar soni hamda foydalanuvchilar soni jonli bazaga mos keldi. Sinov bazasi keyin o‘chirildi. Nusxalar hozir shu serverda saqlanadi; tashqi backup joyi ulanmagan.

Tiklashda avval yangi, alohida baza yarating va `pg_restore --exit-on-error` bilan tekshiring. Jonli bazaga yozishdan oldin yangi backup oling va xizmatni yozishlardan to‘xtating. Oddiy release almashtirish bazani orqaga qaytarmaydi.

## Haftalik FIDE yangilanishi

`rokirovka-fide-sync.timer` dushanba 05:00 Asia/Tashkent, o‘n daqiqagacha tasodifiy kechikish bilan ishlaydi. `Persistent=true` o‘tkazib yuborilgan ishga tushishni tiklaydi. Service uch martagacha 15 daqiqalik tanaffus bilan qayta urinadi. FIDE sahifasi olinmasa yoki parser formatni tanimasa avvalgi yaxshi reytinglar saqlanadi.

`deploy/sync-fide.sh` joriy release’dagi `sync_fide` va `sync_world_ratings` buyruqlarini DB’ga yozadi; read-only image ichidagi kontent fayllarini o‘zgartirmaydi. Birinchi qo‘lda tekshiruv 2026-10-30 bajarilgan. Oxirgi muvaffaqiyat `/opt/rokirovka/shared/fide-last-success.json` ichida.

```bash
systemctl start rokirovka-fide-sync.service
systemctl list-timers rokirovka-fide-sync.timer
journalctl -u rokirovka-fide-sync.service -n 30 --no-pager
```

## Keyingi release

`20261030T193748Z-8f44488d` frontend release’i 2026-10-31 00:39 Toshkent vaqtida chiqarildi. Tahlil oynasi header bilan bir xil kenglikda, doska va baho shkalasi chapda, navigatsiya va tahlil o‘ngda. Ommaviy HTTPS’da sahifa va viewport balandligi 709 px, kontent/header chap chegarasi x=100 ekanligi tekshirildi; Stockfish Opera partiyasida haqiqiy M2 davomni qaytardi. 72 frontend testi va production build o‘tdi. Backend, kontent va deploy manbalari o‘zgarmagan; mavjud backend image’i va barcha 67 konteyner ID’si saqlandi.

`20261030T135058Z-f95294ca` — faqat frontend yangilanishi: umumiy 300 ms transitionlar, mavzu almashish effekti, shaxmat fonlari va SVG illustratsiyalar. `backend/`, `content/` va `deploy/` fayllari oldingi release bilan SHA-256 orqali solishtirildi va bir xil chiqdi. Shu sababli ishlayotgan `20261030T131258Z-d3d2b1d1` backend image’i saqlandi; migratsiya va kontent importi bajarilmadi. `release.json` ichidagi `backend` maydoni shu manbani ko‘rsatadi. PostgreSQL test dalili backend revision’iga tegishli, frontend esa 66 test va yangi production build bilan tekshirildi. Barcha 67 konteynerning ID’si saqlandi; yangi index va assetlar public HTTPS orqali tekshirildi. Eski ochiq tablar uchun avvalgi hashli assetlar ham yangi release’da bor.

Manba faqat Git archive’dan, frontend esa production build’dan yangi `releases/` papkasiga yuklanadi. SQLite, lokal akkauntlar, `.env`, server engine executable’i, `node_modules` va QA fayllari ko‘chirilmaydi. Brauzer WASM/NNUE fayllari tekshirilgan frontend assetlari sifatida litsenziya va manbalari bilan birga beriladi. Har bir release uchun alohida image tag va `deploy.env` saqlanadi.

Yangilashdan oldin backup oling; PostgreSQL testlari, migratsiyalar, kontent importi, production checks va container health’ni tekshiring. Frontend va backend bir xil release bo‘lishi uchun `/opt/rokirovka/current` ni atomik almashtiring. Qaytishda faqat oldin ishlagan, baza sxemasiga mos release’ni tanlang. Har release’dagi `previous-release.txt` avvalgi ishlagan nusxani ko‘rsatadi. `is_listed` ustuni katalog tanlovini o‘zgartiradi; eski shaxmatchining natijalari boshqa ismga ko‘chirilmaydi.

## Bajarilgan tekshiruvlar

- Mahalliy frontend: 66 test, production build va npm audit o‘tdi.
- Backend regressiyalari PostgreSQL 17, Linux va production image ichida tekshiriladi. Joriy test soni va natijasi `/opt/rokirovka/shared/postgres-test-result.json` ichida release revision bilan saqlanadi.
- `20261030T131258Z-d3d2b1d1` release’da 124 ta backend testi, 66 ta frontend testi, production build va 29 ta haqiqiy API tekshiruvi o‘tdi. Yangi backup alohida bazaga tiklandi: 10 ta arxiv profili (9 tasi katalogda), 49 natija, 30 dars, 72 atama, 1805 masala va 35 partiya jonli bazaga mos keldi. Mavjud foydalanuvchilar saqlandi.
- Haftalik FIDE service’i oldingi `20261030T114529Z-f69d7474` release’da 2026-10-30 16:55 Toshkent vaqtida muvaffaqiyatli bajarildi: Gulrukhbegim bilan barcha 10 profilning 24 oylik tarixi va oltita Top 100 ro‘yxati yangilandi. Yangi release shu timerdan foydalanadi.
- Nullable JOIN qatnashgan o‘yin va o‘quv sessiyasi lock’lari PostgreSQL uchun tuzatildi; yangi regressiya tekshiruvi qo‘shildi.
- `check --deploy --fail-level WARNING` va migratsiya drift tekshiruvi o‘tdi.
- Gunicorn orqali 29 API tekshiruvi: ochiq kontent, CSRF rad etilishi, Secure/HttpOnly cookie, mehmon, masalani davom ettirish, interaktiv dars, Stockfish javobi, PGN, tahlil, akkauntga aylantirish, dashboard va logout.
- Barcha QA akkauntlari faqat o‘z ID/email tekshiruvi bilan olib tashlandi. Mahalliy foydalanuvchilar ko‘chirilmadi.
- Nginx foydalanuvchisi index va barcha 55 frontend asset’ni o‘qiy oladi. ACME webroot tashqi IP orqali tekshirildi.
- Backup tiklashdan o‘tdi. Deploydan oldingi boshqa 65 konteyner ishlashda davom etyapti.
