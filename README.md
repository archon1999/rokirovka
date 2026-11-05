# Rokirovka

O‘zbekcha shaxmat ta’limi, mashqlar, o‘yinlar va O‘zbekiston shaxmati arxivi. Django REST API, React/TypeScript, MUI va Stockfish.

Loyiha logosi, SVG/PNG variantlari va qo‘llash izohlari: [Rokirovka brendi](design/brand/README.md).

## Mahalliy ishga tushirish

Python 3.12+, Node.js 22 LTS (22.12+) yoki 24 LTS va npm kerak. Windows PowerShell:

Tayyor muhitda `./scripts/start.ps1`, birinchi o‘rnatishda `./scripts/start.ps1 -Setup` ishlaydi. `./scripts/verify.ps1` mahalliy tekshiruvlarni birgalikda bajaradi. Jarayonlarni to‘xtatish: `./scripts/start.ps1 -Stop`.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements-dev.txt
cd frontend
npm ci
cd ../backend
.venv/Scripts/python.exe manage.py migrate
.venv/Scripts/python.exe manage.py seed_academy
.venv/Scripts/python.exe manage.py seed_archive
.venv/Scripts/python.exe manage.py seed_studies
.venv/Scripts/python.exe manage.py install_engine
.venv/Scripts/python.exe manage.py runserver 127.0.0.1:8026
```

Ikkinchi terminal:

```powershell
cd frontend
npm run dev
```

Sayt: http://127.0.0.1:5186. API: http://127.0.0.1:8026/api/health/. Django sessiya va CSRF cookie nomlari boshqa mahalliy loyihalardan ajratilgan. Boshlash uchun mehmon profili yetarli; akkauntga aylantirish mavjud progressni saqlaydi. Ommaviy reytingli navbat uchun ro‘yxatdan o‘tgan akkaunt kerak.

Stockfish o‘rnatish buyrug‘i rasmiy GitHub relizini yuklaydi va e’lon qilingan SHA-256 bilan tekshiradi. Boshqa CPU/OS yoki tayyor server uchun `STOCKFISH_PATH` ni aniq binary manziliga o‘rnating. Native engine lokal o‘yinda va tahlilda ishlatiladi.

## Imkoniyatlar

- 6 bosqichli yo‘l xaritasi, dars va mavzu bo‘yicha qidiruv, amaliy mashg‘ulot rejalari; 30 o‘zbekcha dars, keng tarqalgan xatolar izohi va serverda tekshiriladigan doska mashqlari; rejalashtirilgan takrorlash va 72 ta atama.
- Saralangan Lichess CC0 puzzlelari; reytingli, mavzuli, kunlik, xatolarni takrorlash, Storm, Streak va 2–8 kishilik puzzle poygasi.
- Storm va poygada avtomatik keyingi puzzle; oddiy mashqda avtomatik yoki qo‘lda davom etish, yechimni ko‘rishda to‘xtash. O‘yin paytida ixcham doska, taymer va zarur boshqaruvlar; bir bosishda qayta boshlash.
- O‘yin va mashq boshlash uchun umumiy rejim tanlovi; olti tayyor vaqt nazorati, maxsus vaqt, kirishdan keyin tanlangan vaqtni saqlash va xatolar bo‘lmaganda oddiy mashqqa o‘tish.
- Stockfish bilan 6 darajada o‘yin, bitta qurilmada o‘yin, do‘stga taklif, reytingli matchmaking; server soatlari, rokirovka, en passant, aylanish, mot va durang.
- PGN matni yoki faylini ochish va yuklab olish, yurishlarni klaviaturada qayta ko‘rish, joriy FEN’ni nusxalash va pozitsiya havolasini ulashish. Stockfish’ning uch variantini doskada sinash va asl partiya davomiga qaytish.
- 1–5 turli turnirlar, juftlash, bye, natijalar, Buchholz va g‘alaba bo‘yicha saralash. Turlarni tashkilotchi boshqaradi.
- Koordinatalar, ot safari, doska xotirasi, himoyasiz dona, haqiqiy grossmeyster yurishi va endshpil missiyasi.
- 15 o‘zbekcha qo‘llanma: qoidalar, notatsiya, taktika, piyoda tuzilmalari, endshpil va amaliy mashg‘ulot. 18 doskali misol — 16 yurishma-yurish davom va 2 diagramma; 15 tekshiruv savoli, mundarija va shaxsiy saqlash. Maxsus yurishlar qo‘llanmasida rokirovka, yo‘lakay olish va patdan saqlaydigan aylanish solishtiriladi.
- 7 kitob, 2 video va 3 bepul interaktiv manba; har bir kitob uchun ko‘rinib turadigan o‘qish topshirig‘i va mos o‘zbekcha qo‘llanma. Kutubxonada kitoblar, interaktiv mashqlar va videolar alohida ro‘yxatlarda; muallif, til, daraja va rasmiy manba ko‘rsatilgan.
- Tugallanmagan shaxsiy mashqni profildan davom ettirish, mashq tarixidan haqiqiy natijani ochish va puzzle yechimini tahlil doskasida sinash. Storm taymeri davom etadi; muddati tugagan mashqlar davom ettirishga taklif qilinmaydi.
- Yakunlangan mashqdagi barcha bajarilgan masalalarni qayta ko‘rish, xatolarni filtrlash va yechimni shu doskada yurishma-yurish ochish. Tanlangan masala havolada saqlanadi; tahlil doskasidan aynan shu masalaga qaytish mumkin. Mobil qurilmada masala tanlanganda doska ko‘rinadigan joyga o‘tadi.
- To‘qqiz O‘zbekiston shaxmatchisining manbali profili, portreti va oylik reyting tarixi. Dastlabki olti profilda tasdiqlangan Chess.com va shaxsiy Lichess akkauntlari bor. Madaminov, Omonova va Toxirjonova suratlari Wikimedia Commons’dan; muallif va litsenziya havolalari ikonka va tooltiplarda berilgan. Nodira Nodirjonovaning avvalgi natijalari alohida arxiv profilida saqlanadi. Klassik/rapid/blits saralovi, davr tanlovi, grafik nuqtalarida oylik reyting va oldingi oyga farqni ko‘rish mavjud.
- `/master-games` — 1851–2026-yillardan 35 ta mashhur partiya: 22 ta jahon shaxmati namunasi va O‘zbekiston vakillari qatnashgan 13 ta o‘yin. To‘rtta mavzuli to‘plam, zamonaviy mediabop o‘yinlar, klassik/rapid/blits filtrlari, asl PGN, o‘zbekcha izoh va muhim vaziyatdan to‘liq partiyani ochish. Dastlabki olti shaxmatchi profilida kamida ikki partiya bor.
- `/studies` — 14 ta interaktiv dars, 39 ta serverda tekshiriladigan vaziyat: mashhur partiyalardan sakkizta dars va oltita endshpil darsi. Ishora, muqobil kuchli yurishlar, izoh, davom ettirish va takrorlash; yakunlangan endshpil vaziyatidan kompyuter bilan o‘ynash.
- Yakunlangan o‘z partiyangizdan Stockfish tanlagan uchtagacha vaziyatni shaxsiy mashqqa aylantirish. Har bir ishtirokchining tahlili va mashqi o‘ziga tegishli; uzun partiyalarda tekshirilgan qarorlar soni ko‘rsatiladi.
- Bosh sahifa va profilda uch qadamli kunlik reja: dars, beshta puzzle va ustaning qarorini topish. Mavzu tavsiyasi so‘nggi 30 kundagi vaqtsiz urinishlar ulushiga asoslanadi; beshtadan kam turli vaziyat kuchsiz mavzu deb belgilanmaydi.
- `/ratings` — ochiq va ayollar FIDE Top 100 ro‘yxatlari; klassik, rapid va blits, ism/FIDE ID/federatsiya qidiruvi va sahifalash. Rasmiy oylik reyting hamda FIDE’ning kutilayotgan qiymatlari alohida ko‘rsatiladi; manba 15 daqiqada qayta tekshiriladi.
- Alohida `/login` va `/register`, mehmon progressini akkauntga ko‘chirish, xavfsiz qaytish manzili; mobil/desktop, yorug‘/qorong‘i ko‘rinish, klaviatura boshqaruvi va Ctrl K qidiruvi. Source Serif 4 sarlavhalar va Inter matnlar uchun mahalliy yuklanadi; asosiy boshqaruvlar, kartalar va jadvallar MUI komponentlarida.

## Kontentni yangilash

```powershell
cd backend
.venv/Scripts/python.exe manage.py import_lichess --limit 1800
.venv/Scripts/python.exe manage.py sync_fide --export
.venv/Scripts/python.exe manage.py sync_world_ratings --export
.venv/Scripts/python.exe manage.py export_content
.venv/Scripts/python.exe manage.py seed_academy
.venv/Scripts/python.exe manage.py seed_archive
.venv/Scripts/python.exe manage.py seed_studies
.venv/Scripts/python.exe manage.py createsuperuser
```

Import va seed idempotent; foydalanuvchi urinishlari o‘chirilmaydi. Yangi checkout `content/puzzles.json` va `content/fide-ratings.json` orqali tayyor saralovni internet so‘rovisiz seed qiladi. Lichess importer butun arxivni yuklamaydi: zstd oqimidan cheklangan saralov olinadi. FIDE importer faqat rasmiy oylik qiymatlarni o‘qiydi. Yangilangandan keyin `export_content` faqat ommaviy kontentni snapshotga yozadi. [Manba va aniqlik izohlari](content/README.md), [uchinchi tomon komponentlari](docs/third-party.md), [profil, reyting va dizayn tekshiruvi](docs/archive-ratings-design-review.md).

Admin: `/admin/`. Standart administrator yoki parol yuborilmaydi. Tahririyat foydalanuvchisini `createsuperuser` bilan yarating.

Atamalar, FIDE unvonlari va interfeys tili: [terminologiya ko‘rigi](docs/terminology-review.md).

## Harakat va illustratsiyalar

CSS va MUI transitionlari `frontend/src/app/theme/motion.ts` ichidagi bitta 300 ms vaqt va easing’dan foydalanadi. Light/dark almashuvi tugma markazidan aylana bo‘lib ochiladi; View Transition API bo‘lmagan brauzerda ranglar shu vaqtda almashadi. `prefers-reduced-motion` holatida effektlar o‘chadi. Sahifa bloklari ko‘ringanda ochiladi, kartalar va ulardagi shaxmat donalari hover’da yengil harakatlanadi. Fon naqshlari va besh xil SVG sahna rang sxemasiga moslashadi; faol doska ekranida fon naqshlari va sahifa effektlari qo‘llanmaydi.

## Tekshiruvlar

```powershell
cd backend
.venv/Scripts/python.exe manage.py test --noinput
.venv/Scripts/python.exe -m ruff check .
.venv/Scripts/python.exe -m ruff format --check .
```

```powershell
cd frontend
npm test
npm run build
```

Testlar akkaunt/progress ajratilishi, CSRF, puzzle reytingi va server vaqti, haqiqiy o‘yin qoidalari, taklif/navbat, turnir turlari, mini-o‘yinlar va manbali kontentni tekshiradi. Dastlabki yetkazib berish [implementation log](docs/implementation.md) da, yangi dizayn [design refresh](docs/design-refresh.md) da, to‘liq ko‘rik [usability review](docs/usability-review.md) da, mashq va tahlil [training workflow review](docs/training-workflows.md) da, kontent va tahririy soddalashtirish [content review](docs/content-review.md) da, variantlarni doskada sinash [analysis review](docs/analysis-variations.md) da qayd etilgan.

Shriftlar, footer va MUI komponentlari bo‘yicha so‘nggi ko‘rik: [typography and Material review](docs/typography-material-review.md).

Puzzle oqimi va o‘yin ekranlari bo‘yicha ko‘rik: [focused gameplay review](docs/focused-gameplay-review.md).

O‘yin va mashq sozlamalari: [setup screens review](docs/setup-screens-review.md).

Interaktiv darslar, shaxsiy partiya mashqlari, kunlik reja, bir xil kontent kengligi va toastlar: [guided studies review](docs/guided-studies-review.md).

Sahifalarni interaktiv kezish, Back/Forward, saqlash, mobil menyu va jadvallar, poyga/turnir hamda akkaunt oqimi: [navigation and responsive review](docs/navigation-design-review.md).

Sahifa tuzilishiga mos skeletonlar, lazy loading va desktop/mobil o‘lchovlar: [skeleton layout review](docs/skeleton-layout-review.md).

## Docker va server

`.env.example` dan `.env` yarating va yangi maxfiy qiymatlarni tanlang:

```powershell
Push-Location frontend
npm ci
npm run build
Pop-Location
docker compose build
docker compose run --rm backend python manage.py migrate
docker compose run --rm backend python manage.py seed_academy
docker compose run --rm backend python manage.py seed_archive
docker compose run --rm backend python manage.py seed_studies
docker compose up -d
```

Mahalliy Docker manzili: http://localhost:8086. PostgreSQL doimiy volume’da saqlanadi. Haqiqiy domen uchun tashqi HTTPS reverse proxy, to‘g‘ri `DJANGO_ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `DJANGO_COOKIE_SECURE=1` va `DJANGO_SECURE_SSL_REDIRECT=1` ni sozlang. Tashqi proxy `X-Forwarded-Proto` ni ishonchli belgilashi, backend esa to‘g‘ridan-to‘g‘ri internetga ochilmasligi kerak.

Production nusxasi `193.164.17.34` serverida `/opt/rokirovka` ichida ishga tushirildi. Alohida `deploy/compose.production.yaml` PostgreSQL va Gunicorn’ni, host Nginx esa frontend va HTTPS’ni boshqaradi. Stockfish 17 distributiv paketi oddiy foydalanuvchi ostida ishlaydi. Kundalik backup va alohida bazaga tiklash tekshirildi. Mahalliy foydalanuvchi bazasi serverga ko‘chirilmadi. FIDE profil tarixi va jahon ro‘yxatlari har dushanba Toshkent vaqti bilan 05:00 dan keyingi o‘n daqiqada server timeri orqali yangilanadi.

Backend image server SEO metama’lumotlari uchun tayyor `frontend/dist/index.html` ni oladi. Frontend entry hash’lari o‘zgarganda backend image’ni ham shu build bilan yangilang. Google Search Console, sitemap va PageSpeed natijalari [SEO review](docs/seo-review.md) ichida.

Ahost’da Cloudflare nameserverlari saqlandi; Cloudflare’da apex A va www CNAME proxied, TLS rejimi Full (Strict). HTTPS faol; HTTP/www yo‘naltirishlari va sertifikatni avtomatik yangilash sinovi o‘tdi. Domen faollashishini kutgan vaqtinchalik timer o‘chirilgan. Joriy holat, DNS sozlamalari va server boshqaruvi: [production runbook](docs/production-deployment.md). GitHub Actions’dagi masofaviy CI bu deploy davomida bajarilmadi.

## Tuzilma

`frontend/src/app` ichida router/session, `layouts` (header va qidiruv), `providers`, `theme` va modullarga ajratilgan `styles` bor. `modules` — auth, ta’lim, qo‘llanmalar, training, o‘yin, arxiv va dashboard; `shared` — typed API, UI va qayta ishlatiladigan doska. `backend/apps` — accounts, academy, training, play, archive. `content` — manba manifestlari va canonical ma’lumot. `deploy` — hosting konfiguratsiyasi. Runtime bazalar, tokenlar, engine binary va brauzer artefaktlari Git’ga kiritilmaydi.
