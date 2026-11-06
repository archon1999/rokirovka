# Do‘stona Swiss turnirlari

2026-11-07 kuni turnir yaratish, qatnashish, juftlash, partiya o‘ynash va yakunlash oqimi qayta ko‘rib chiqildi.

## O‘yinchi uchun

- 1–11 tur, 2–128 kishilik limit; interfeysda 8/16/32/64/128 presetlari. Tashkilotchi o‘yinchi bo‘lmasdan ham turnir ochadi.
- Vaqt nazorati, tavsif, rejalangan start va avtomatik yoki qo‘lda boshlanadigan turlar. Boshlanishidan oldin sozlamalar tahrirlanadi.
- Havola bilan qo‘shilish, ro‘yxatdan chiqish, faol turnirdan chiqish va keyingi turga qaytish. Yangi ishtirokchi turlarning yarmigacha 0 ochko bilan kiradi; o‘tkazilgan turlar uchun ochko berilmaydi.
- Har bir tur natijasi, dona rangi, raqib, raqibsiz tur, Buxgolts, bo‘lishilgan o‘rin, jonli mini-doskalar va umumiy PGN eksporti.
- Partiya oynasida turnir nomi, tur, 5 soniyalik tayyorlanish, birinchi yurishga 60 soniya va keyingi partiyaga havola. Kuzatuvchi partiyaga aralasha olmaydi.
- Mobil ekranda shaxsiy holat jadvaldan oldin chiqadi; keng jadval sahifani kengaytirmay, o‘z ichida suriladi. Yuklanish ko‘rinishlari haqiqiy joylashuv bilan bir xil komponent sinflaridan foydalanadi. Mini-doskalarda interaktiv doskadagi SVG figuralar ishlatiladi.

## Juftlash va hisoblash

NetworkX minimum-weight matching butun maydon uchun takrorlanmaydigan juftliklar sonini maksimal qiladi. So‘ng yaqin ochko, dona rangi muvozanati va jadvaldagi yaqinlik hisobga olinadi. Birinchi tur yuqori va pastki yarmni juftlaydi. Toq maydonda eng kam raqibsiz tur olganlar orasidan pastroq ochko egasiga ustuvorlik beriladi. To‘liq juftlash imkonsiz bo‘lsa, mavjud yangi juftliklar o‘ynaydi, qolganlar raqibsiz tur oladi; umuman yangi juftlik qolmasa, turnir tugaydi.

G‘alaba 1, durang ½, mag‘lubiyat 0, raqibsiz tur 1 ochko. Saralash: ochko → raqiblarning jami ochkosi (Buxgolts) → haqiqiy g‘alabalar soni. Bular teng bo‘lsa, o‘rin bo‘lishiladi. Reyting faqat barqaror ko‘rsatish tartibi va boshlang‘ich joylashtirishda ishlatiladi. Bu do‘stona Swiss; FIDE Dutch sertifikatlangan juftlash yoki reytingli turnir sifatida taqdim etilmaydi.

Ilhom va xulq-atvor tekshiruvi: [Lichess Swiss](https://lichess.org/swiss), [Chess.com Swiss](https://support.chess.com/en/articles/8558054-what-is-a-swiss-tournament). Tayyor juftlash kodi ushbu saytlardan ko‘chirilmagan.

## Tekshiruv dalillari

Mahalliy alohida QA bazasida 175 backend testi o‘tdi; SQLite’da PostgreSQL uchun yozilgan beshta parallel test ataylab o‘tkazib yuboriladi. Release chiqarish sharti — serverdagi PostgreSQL’da shu 175 testning barchasi, jumladan parallel kirish, limit, start, worker va takroriy yurish testlari o‘tishi. Frontendda 115 test, TypeScript va production build tekshiriladi.

Haqiqiy brauzerda olti alohida sessiya bilan:

- 5 o‘yinchi + alohida tashkilotchi: uch avtomatik tur; 2 mot, 2 taslim bo‘lish, 2 kelishilgan durang, 3 turli raqibsiz ishtirokchi. 6 yangi juftlik, jami 9 ochko; birinchi va uchinchi o‘rinlar to‘g‘ri bo‘lishildi. PGN ichida 6 partiya.
- 4 o‘yinchi, tashkilotchi ham qatnashadi: uch qo‘lda boshlanadigan tur, 6 yangi juftlik, raqibsiz tur yo‘q. Kutish vaqtida avtomatik start bo‘lmadi; keyingi partiya tugmasi ikkinchi va uchinchi turlarda ochildi.
- Ro‘yxatdan chiqish, faol partiyani turnirdan chiqib yakunlash, qaytish, kech kirishdagi 0 ochko, kirish oynasining yopilishi va avvalgi natijalarni o‘zgartirmaydigan bekor qilish.
- Barcha test sahifalari turnirdan chiqib ketganda haqiqiy fon jarayoni rejalangan start, keyingi tur, no-show va yakunlashni bajardi. Uzun kutishlar faqat QA bazasidagi soat fixture’larini oldinga surish bilan tezlashtirildi; production bazaga test o‘yinchilari kiritilmaydi.
- 375×812 partiya oynasida sahifa scrolli yo‘q, turnir jadvali mobil sahifa kengligini oshirmaydi. Desktop va qorong‘i ko‘rinish tekshirildi; brauzer sinovida JavaScript xatolari qayd etilmadi.
- Yaratish oynasi 320×568, 375×812, 667×375 va 1440×1000 da tekshirildi: vaqt presetlari bir qatorda, sarlavha va pastki tugmalar doim ko‘rinadi; uzun sozlamalar faqat oyna ichida suriladi.

Mahalliy dalillar `output/tournament-*-result.*`, loglar va `output/playwright/tournament-*.png` fayllarida. Ular Git’dan chiqarilgan.

## Ishlatish va deployment

`python manage.py run_tournaments` — uzoq ishlaydigan worker; `--once` bir martalik tekshiruv. Har 2 soniyada rejalangan startlar, soatlar va avtomatik keyingi turlar tekshiriladi. Har muvaffaqiyatli aylanish `/tmp/rokirovka-tournaments.heartbeat` ni yangilaydi. Compose’dagi `tournaments` xizmati backend bilan bir xil image’dan ishlaydi, port ochmaydi; stale heartbeat konteynerni unhealthy qiladi.

Migration’lar `play.0002_tournament_lifecycle` va `play.0003_tournament_worker_index` faqat maydon/index qo‘shadi, avvalgi ochko va raqibsiz tur hisobini saqlaydi. Eski turnirlar qo‘lda boshqariladigan holatda qoladi. Avval yangi image’da PostgreSQL testlarini o‘tkazing, backup oling, migrate bajaring, so‘ng backend va worker’ni birga yangilang. Kontent importi kerak emas. Xatoda yangi worker’ni to‘xtatib eski backend/release’ga qaytish mumkin; qo‘shilgan ustunlar eski kodga xalaqit bermaydi va bazani to‘liq restore qilish shart emas.

Production natijalari va aniq release `/opt/rokirovka/shared/deployment-status.json`, `/opt/rokirovka/shared/postgres-test-result.json` va `/opt/rokirovka/current/release.json` da saqlanadi.
