# Interaktiv ko‘rik — 2026-11-09

Ko‘rik sahifaning ko‘rinishi bilan birga haqiqiy amallarni ham qamradi. Sinovlar `5186` frontend, `8026` API va alohida lokal bazada bajarildi. Test akkauntlari va o‘yinlar production bazaga ko‘chirilmadi.

## Tuzatilgan holatlar

- Kutubxona, qo‘llanmalar, darslar, atamalar, mashhur partiyalar, reytinglar va O‘zbekiston katalogida qidiruvni tozalab darhol filtr almashtirilsa, eski matn qaytib qolardi. Yetti sahifa mavjud navbatli URL-parametr hook’iga o‘tkazildi; bir amaldagi o‘zgarish keyingisiga saqlanadi.
- Umumiy qidiruvda matn maydonidagi Enter ishlamasdi. Endi birinchi natijani ochadi; yozish davom etayotganida va IME tasdiqlashida eski natijaga o‘tmaydi. Strelkalar, havoladagi Enter va Esc ishlashi saqlangan.
- Kirish so‘rovi ketayotganda ro‘yxatdan o‘tishga o‘tilsa, kechikkan xato boshqa formaga chiqardi. So‘rov davomida maydonlar va rejim almashtirish bloklanadi; takroriy yuborishdan himoya qo‘shildi. O‘tish amali MUI tugmasi va 44 px bosish maydoniga ega.
- Saqlangan o‘quv o‘yinini yuklashda tarmoq uzilsa, uning o‘rniga katalog chiqardi. Endi urinish konteksti saqlanadi va qayta urinish aynan shu o‘yinni ochadi.
- Turnirning o‘tgan boshlanish sanasi avval faqat serverda rad etilardi. Endi sana maydonida tekshiriladi. Ikkinchi qatnashchini kutayotgan eski reja o‘zgarmagan bo‘lsa, oddiy nom/tavsif tahririni buzmaydi.
- Turnir taklif maydoni fokusda URL’ni tanlaydi; jadvaldagi o‘rnim tugmasi haqiqiy qatorga fokus va belgi beradi. 320 px formadagi uzun variantlar sig‘adi.
- Darsni takrorlash vaqti hali kelmaganda server rad etadigan saqlash tugmasi chiqardi. Erta qaytish erkin mashq sifatida tugaydi; navbatdagi rejalashtirilgan takrorlash tartibi saqlangan.
- Poyga jadvalini yig‘ish tugmasining accessible nomi holatga moslandi. Turnir ma’lumot ikonasi umumiy registrga qo‘shildi.

## Bajarilgan amallar

| Bo‘lim | Tekshirilgan jarayonlar |
| --- | --- |
| Navigatsiya va qidiruv | Desktop menyu, mobil drawer, marshrutdan keyin yopilish, qidiruv strelkalari/Enter/Esc, tozalash, bo‘sh natija |
| Profil | Xato kirish, kutilayotgan so‘rov, forma almashtirish, muvaffaqiyatli kirish va qaytish manzili; mobil superuser statistikasi, 90 kun, jadvallarning ichki scroll’i, dark mode |
| Tahlil | Ikki ochilish varianti, qaytib tanlash, izoh va belgi, undo/redo, reload tiklash; lokal Stockfish uch davom va uch strelka; noto‘g‘ri FEN, mobil piyodani otga aylantirish |
| Kompyuter partiyasi | e4 va haqiqiy engine javobi, tarixga o‘tishda doskaning bloklanishi, jonli vaziyatga qaytish, taslim bo‘lish, yakuniy tahlil havolasi |
| Masala va poyga | Oddiy mashqda qo‘lda keyingi masala; Storm/poygada avtomatik keyingi; xato, yechim, natija, tarix filtri, reload; ikkita alohida poyga ishtirokchisi |
| O‘quv o‘yinlari | Koordinata 10/10, ot 6 yurish, xotira 5/5, himoyasiz dona 6/6, yurishni topish 5 javob; rux endshpilida qonuniy yurish va engine javobi; tarmoqdan keyingi tiklash |
| Dars va kutubxona | Saqlash/olib tashlash/reload, filtr va browser tarixi, noto‘g‘ri/to‘g‘ri javob, hint, qo‘lda keyingi, uch topshiriqli dars va interaktiv dars yakuni, mobil mundarija; vaqti kelgan takrorlashni saqlash va keyingi sananing uch kunga surilishi |
| Shaxmat olami | Reyting grafikida klaviatura va touch tooltip, vaqt oralig‘i, manba va to‘liq jadval disclosure’lari, kalendar filtr/qidiruv/history/pagination |
| Do‘stona turnir | To‘rt ishtirokchi, ikki avtomatik tur, haqiqiy yurish/taslim bo‘lish, natija va PGN; rejalashtirish, kam qatnashchi, tahrir, boshlanish, bekor qilish; tomoshabin tashkilotchi, chiqish/qaytish va faol turnirdan chiqish |

1440, 768, 390 va 320 px ko‘rinishlar tegishli bo‘limlarda yorug‘/qorong‘i rejimda ko‘rildi. Mobil touch Chromium emulyatsiyasida tekshirildi. Kuzatilgan sahifalarda gorizontal sahifa chiqishi va JavaScript xatosi aniqlanmadi; keng jadvallar o‘z konteynerida aylantiriladi.

115 frontend testi, TypeScript va production build o‘tdi. Browser dalillari `output/playwright/element-*`, umumlashtirilgan hisobotlar `element-content-review.json` va `element-gameplay-review.md` ichida. Har bir kontent elementi, barcha mumkin bo‘lgan kombinatsiya yoki fizik iOS/Android qurilmasi tekshirildi degan da’vo qilinmaydi. Rux endshpili to‘liq matgacha o‘ynalmadi.
