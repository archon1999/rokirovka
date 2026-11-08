# Dizayn, tipografika va mobil ko‘rik — 2026-11-09

Inter va Source Serif 4 saqlandi. O‘zgarishlar matn iyerarxiyasi, tor ekranlardagi joylashuv va boshqaruvlarning bosish maydoniga qaratildi. Sinovlar alohida `typography-review-20261109.sqlite3` bazasida bajarildi.

## Umumiy interfeys

- Yorug‘ rejimdagi ikkilamchi matn qoraytirildi. Asosiy UI 14–16 px, odatiy qo‘shimcha ma’lumot 13 px; MUI kichik tugma, tooltip, alert va jadval sarlavhalari moslashtirildi. Input label 16 px bo‘lib, kichraygan holatda 12 px; mobil matn maydonlari 16 px.
- Header, asosiy kontent va footer bir xil 1240 px maksimal kenglikni saqlaydi. 320–390 px header boshqaruvlari 44×44 px; 320 px Kirish belgisi accessible nomini saqlaydi. Session yuklanishidagi profil skeleton’i ham 44×44 px: menyuni ekran tashqarisiga surmaydi.
- Bosh sahifadagi ortiqcha yuqori bo‘shliq qisqartirildi, mobil sarlavha muvozanatli joylashadi. Kartalarning izohlari, shaxmatchi nomlari va asosiy havolalar o‘qilishi yaxshilandi. Footer havolalari mobil ekranda kamida 44 px balandlikda; kontent bilan footer oralig‘i qisqartirildi.
- Profil kartalari va tarix matni kattalashtirildi. Faollik jadvali tor ekranda yetti ustunda chiqadi. Dashboard skeleton’ida maqsad doirasi va 28 kunlik jadval haqiqiy layout bilan bir xil klasslardan foydalanadi.
- Mobil dialoglar chetida 16 px bo‘shliq qoldiradi. Home skeleton’idagi poyga satri ham siqila oladi, 320 px da sahifani kengaytirmaydi.

## Ta’lim va shaxmat olami

- Qo‘llanma muallifi va saqlash/nusxalash tugmalari joylashuvi tuzatildi; tugmalar 44 px qator bo‘lib turadi. Tor qo‘llanma kartasida rasm matnni ingichka ustunga siqmaydi. Darslarning tavsifi kesilmaydi, mobil davom etish tugmasi to‘liq kenglikka chiqadi.
- Kutubxona, atamalar va interaktiv darslarda asosiy matn, filtr va tanlovlar kattalashtirildi; uzun nomlar kerakli joyda o‘raladi. Tegishli loading tugmalari ham yangi o‘lchamlarga moslandi.
- Shaxmatchi kartalari va profil reytinglari, grafik ma’lumoti, turnir taqvimi va tarixiy natijalarda 8–11 px yozuvlar o‘rniga o‘qiladigan 12–15 px matn ishlatiladi. Mobil reyting statistikasi ikki ustunda, natija va mukofotlar uzun ismlar ostida joylashadi.
- Mashhur partiyaning mobil asosiy kartasida ixcham doska/sarlavhadan so‘ng to‘liq kenglikdagi tavsif va amallar chiqadi. Passiv doska preview’i mavjud MiniBoard SVG bilan chiziladi. Do‘stona turnir metama’lumoti, turlar va forma variantlari kattalashtirildi.

## Doskali sahifalar

- Tahlil yurishlari 15 px, engine davomlari 14 px, baho/chuqurlik 12 px. Mobil boshqaruvlar 44 px balandlikda; 320 px da oltita navigatsiya tugmasi va hisoblagich sig‘ishi uchun ayrimlari 38 px kenglikda.
- Baho shkalasi uchun bir xil 24 px ustun va 10 px bo‘shliq ajratildi. O‘lchash hook’i va tahlil skeleton’i haqiqiy doska/navigatsiya/asboblar bilan moslashtirildi.
- Partiya nomlari, yurish navbati, masala natijalari, poyga o‘rni va o‘quv o‘yinlari tanlovlari kattalashtirildi. Uzun holat yozuvi kesilish o‘rniga o‘raladi.

## Tekshiruv va chegaralar

1440, 390 va 320 px da yorug‘/qorong‘i ko‘rinishlar tekshirildi. Mahalliy umumiy ko‘rik 17 ochiq sahifani uch viewport/theme holatida tekshiradi; qo‘shimcha ko‘riklar o‘quv kontenti, arxiv tafsilotlari, turnir formasi, profil/admin va faol o‘yinlarni qamraydi. Header, kontent va footer kengligi; mobil input o‘lchami; sahifa chiqishi; kechikkan loading holatlari ham tekshirildi.

Tahlil skeleton’ining doska, navigatsiya va asboblar geometriyasi oltita holatda haqiqiy UI bilan mos keldi. Engine sozlamalari va import dialoglari, mundarija, saqlash, quiz, masala natijalari va ikki kishilik poyga interaktiv sinandi. Dalillar `output/playwright/type-*` ichida, jumladan `type-gameplay-review.md` va bo‘limlar bo‘yicha screenshotlar.

115 frontend testi, TypeScript tekshiruvi va production build o‘tdi. Sinovda topilgan mobil loading chiqishi tuzatilgach, bloklangan session bilan 320 px header va bosh sahifa yana tekshirildi: sahifa kengligi 320 px, placeholder va menyu tugmasi 44×44 px.

320×700 tahlil sahifasi kattalashtirilgan boshqaruvlar sabab 746 px tabiiy balandlikka yetadi; doska va amallar kesilmaydi. Desktop va 390 px tahlil viewportga sig‘adi. Mobil tekshiruvlar Chromium touch emulyatsiyasida bajarilgan; barcha fizik qurilmalar yoki barcha kontent birikmalari tekshirilgani da’vo qilinmaydi.
