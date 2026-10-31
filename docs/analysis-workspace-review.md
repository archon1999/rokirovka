# Tahlil doskasi — 2026-11-01

## Stockfish ishga tushmaganining sababi

SEO document route’lari Django orqali berila boshlagach, COOP `same-origin` sarlavhasi Django va Nginx’dan ikki marta kelgan. Brauzer buni haqiqiy cross-origin isolation deb qabul qilmagan; SharedArrayBuffer kerak bo‘lgan lokal Stockfish shu sabab bloklangan. Bu brauzerda WebAssembly yo‘qligi degani emas edi.

Nginx upstream’dan kelgan COOP/COEP’ni yashiradi, so‘ng o‘zining yagona qiymatini beradi. Himoya olib tashlanmadi: COOP `same-origin`, COEP `require-corp`. Mahalliy Docker konfiguratsiyasi ham moslashtirildi. Django document, robots va sitemap route’lari GET bilan birga HEAD’ni qo‘llaydi. Deploy tekshiruvi endi qiymat matnini topish bilan cheklanmaydi: har bir sarlavha aynan bir marta kelishini tekshiradi.

Production hotfix: 2026-11-01 02:08 Toshkent. Backup `/opt/rokirovka/shared/nginx-before-analysis-isolation-20261031T210822Z.conf`; dalil `/opt/rokirovka/shared/analysis-isolation-fix.json`. Shu hotfix’dan keyin jonli Chrome Opera partiyasining boshlang‘ich pozitsiyasida haqiqiy 3 davom, chuqurlik 18 va musbat baholar qaytardi. Barcha konteynerlar ishlashda davom etdi.

## Oynadagi o‘zgarishlar

- Asosiy davom oq/qora juft ustunlarda; yon variantlar daraxt sifatida yig‘iladi va ochiladi.
- Har bir engine SAN yurishi bosiladi: butun davom daraxtga qo‘shiladi, tanlangan pozitsiya ochiladi; oldingi partiya saqlanadi.
- Yurish menyusi sichqonchaning o‘ng tugmasi yoki mobil paneldagi uch nuqta orqali ochiladi. Izoh va `! ? !! ?? !? ?!`, variantni asosiy davomga ko‘tarish va davomni o‘chirish bor.
- Undo/Redo oxirgi 20 tahrirni qaytaradi. Import va yangi doska ham qaytariladi; oldingi asosiy davom alternativ sifatida qoladi.
- PGN eksport barcha variant va izohlarni saqlaydi. Asosiy davom o‘zgarsa eski natija unga noto‘g‘ri biriktirilmaydi.
- Mahalliy autosave PGN, variantlar, izohlar va tanlangan pozitsiyani tiklaydi. API ruxsati tekshirilganidan keyingina tegishli partiya draft’i ochiladi.
- Lokal engine xatosi panelda qoladi; qayta urinish yoki avval saqlab, keyin sahifani ochish mumkin. Saqlash ishlamasa reload bajarilmaydi, PGN eksport tavsiya qilinadi.
- Diqqat rejimi (`Z`), eng kuchli yurish (`Space`), import (`I`), engine (`L`), doskani aylantirish (`F`) va Undo/Redo tugmalari. Dialog, matn maydoni va odatiy tugmalarning klaviatura ishlashi saqlangan.
- Desktopda header va sahifa bir xil 1240 px chegarada, navigatsiya o‘ngda. Mobil ekranda doska o‘qiladigan kattalikda qoladi, qo‘shimcha asboblar uchun tabiiy vertikal scroll ruxsat etiladi; notation kesilmaydi. Diqqat rejimi mobil ekranda standart.

Autosave shu brauzer va origin’da qoladi; boshqa qurilma bilan sinxronlash emas. Brauzer ma’lumoti o‘chirilsa draft yo‘qoladi; tashqarida saqlash uchun PGN eksport bor. Hajm, qonuniy PGN va ichma-ich variant chegaralari buzilgan draft tiklanmaydi. Ochiq eski tablar yangi xavfsizlik sarlavhasini document qayta yuklanganda oladi.

## Tekshiruv

Engine MultiPV qatorlari bir tugallangan chuqurlikdan olinadi. Yangi bosqichning faqat birinchi qatori kelganda u oldingi bosqichning boshqa reytinglari bilan aralashtirilmaydi; bir xil davom va strelkalarni takrorlash bartaraf qilindi.

115 frontend testi, TypeScript/production build va mahalliy 132 backend testi o‘tdi. Yangi regressiyalar engine imkoniyatlari, MultiPV chuqurliklari, variantni ko‘tarish/o‘chirish, izoh/NAG saqlanishi, qonuniy draft tiklash va HEAD metadata javoblarini qamraydi.

Chrome’da haqiqiy Stockfish, 1–5 davom/strelka sozlamalari, PV o‘rtasiga o‘tish, izoh qo‘shish, variantni asosiy qilish, Undo/Redo, o‘chirishni qaytarish va reload’dan tiklash tekshirildi. Eksport qilingan 538 bayt PGN python-chess bilan qayta ochildi: izoh, yangi asosiy davom va original Opera partiyasining `17. Rd8#` yakuni saqlangan. PGN matnidan RAV va izohli partiyani ochish, figurani tanlaganda qonuniy f3/h3 kataklari, Space yurishi va Z rejimi tekshirildi. Boshqa sahifaga chiqqanda sayt header’i qaytadi.

375×667 mobil va 1440×709 desktop ko‘rinishlari interaktiv tekshirildi. Mobil notation uchun kamida 84 px ajratiladi; engine variantlarini kengaytirish sahifani tabiiy uzaytirishi mumkin. Desktopda sahifa balandligi viewport’ga teng, konsolda xato yo‘q.

## Production tekshiruvi

Release `20261031T214413Z-30d40ac9`, revision `30d40ac93b16e140a1691104855355e907ccacb7`, 2026-11-01 02:46 Toshkent. Yangi backend image’da 132 PostgreSQL testi va `check --deploy` o‘tdi. Ommaviy GET/HEAD javoblarida aynan bitta COOP va COEP, robots/sitemap, 143 URL, metadata, 404/noindex, engine/CSS/JS assetlar va API health tekshirildi. Faqat backend konteyneri yangilandi; qolgan 67 ishlayotgan konteyner ID’si saqlandi. Kontent importi va migratsiya bajarilmadi. Backup `/opt/rokirovka/backups/daily-20261031T214532Z.dump`.

Jonli Chrome’da Opera partiyasining 13...Rxd7 pozitsiyasida Stockfish chuqurlik 19’da uchta alohida davom berdi: Rd1 (+7.76), Bxf6 (+2.32), Qc4 (+2.10). Brauzer konsolida xato yo‘q. Header va kontent x=100, kenglik 1240 px; sahifa 1440×765 viewportga teng. Yorug‘ va qorong‘i ko‘rinish tekshirildi.

## Mahsulot namunalari

[Chess.com game analysis](https://support.chess.com/en/articles/8583757-how-do-i-use-game-analysis) va [comments and variations](https://support.chess.com/en/articles/8648793-how-can-i-add-comments-and-variations-to-games) dagi izoh, variant va asosiy davom boshqaruvlari hamda [Lichess analysis](https://lichess.org/analysis) oynasining doska/engine/notation tuzilishi ko‘rib chiqildi. Hisoblash mavjud lokal Stockfish 19 1MB NNUE’da qoladi.
