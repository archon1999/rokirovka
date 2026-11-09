# Interfeysni ixchamlashtirish — 2026-11-09

Header, asosiy kontent va footer 1240 px maksimal kenglikni saqlaydi. Header tepasidagi va kontent boshlanishidagi masofa bitta `--header-gap` qiymatidan olinadi: desktopda 24 px, 700 px gacha ekranlarda 16 px. Akkauntga kirilgan bosh sahifadagi yopishib qolgan sarlavha tuzatildi. Header oddiy sahifa oqimida qoladi. Asosiy kontentning pastki paddingi desktopda 32 px, mobilda 24 px bo‘ldi.

Mashq va o‘yin tanlashda chap tomonda faqat ikona, nom va tanlov holati qoldi. Ko‘rinadigan bo‘lim yorlig‘i va takroriy izohlar olib tashlandi; guruhlarning accessible nomlari va klaviatura boshqaruvi saqlandi. Mavzu kartalari sarlavhadan ajratildi, bir qatordagi masalalar soni bir tekis joylashadi.

Reyting sahifasidan qo‘shimcha FIDE izohlari, sana/tekshirish/refresh qatori va natijalar soni olib tashlandi. FIDE manbasi, filtrlar, sahifalash va avtomatik tekshirish ishlaydi. Turnirlarning uch bo‘limi sarlavhalaridagi sonlar olib tashlandi. Atamalar kirish izohi o‘chirildi; kutubxonadagi EN/RU/UZ qiymatlari to‘liq til nomi bilan chiqadi.

Profil formasining boshlang‘ich qiymati hozirgi ism-familiyadan olinadi. Saqlash paytida takroriy yuborish bloklanadi, muvaffaqiyatli saqlangan nom inputda qoladi. Kunlik maqsad yangilanganda tahrir qilinayotgan ism yo‘qolmaydi. MUI selectlarning standart ko‘rinishi profil tanloviga tenglashtirildi: fon, soya, radius, balandlik va padding umumiy theme orqali boshqariladi; mobil matn 16 px.

Qo‘llanma saqlash/nusxalash amallari yuqoridagi qaytish havolasi bilan bir qatorga ko‘chirildi. Alohida “Rokirovka” qatori olib tashlandi. Katta rangli kategoriya belgisi o‘rniga 18 px konturli belgi ishlatiladi; taktika uchun nishon belgisi tanlandi. Sarlavha va matn oldidagi yig‘ilib qolgan marginlar qisqartirildi.

Inter va Source Serif 4 saqlandi. Asosiy matn, UI, metadata va karta nomi uchun 16/14/13/18 px umumiy tokenlar qo‘shildi; sahifa va bo‘lim sarlavhalari umumiy responsiv shkalaga o‘tkazildi. Qo‘llanma sarlavhasi boshqa sahifalar bilan bir xil shkaladan foydalanadi. Bosh sahifa kartalaridagi `Reytingli`, `3 daqiqa`, `Bir imkoniyat` oddiy registrda va ortiqcha harf oralig‘isiz chiqadi. Bosh sahifa, kutubxona va qo‘llanma kartalarining turlicha nom o‘lchamlari birlashtirildi.

## Tekshiruv

- Alohida `spacing-review-20261109.sqlite3` bazasida 13 sahifa × 1440/390/320 px × yorug‘/qorong‘i rejim: 78 holat. Headerning tepa/past oralig‘i, kontent kengligi, gorizontal chiqish, topic count joylashuvi va selectlarning profil bilan tengligi tekshirildi.
- Profil nomi dastlabki qiymati, tahrir/maqsadni yangilash/saqlash/qayta yuklash; mashq tanlovlarida Space; o‘yin tanlovlari; selectda klaviatura va Escape; yuqoriga ko‘chirilgan saqlash/nusxalash amallari sinandi. Mahalliy akkauntning nomi, maqsadi va bookmarki tiklandi.
- Puzzles, Play, qo‘llanma va reyting modulini ataylab kechiktirib, uch kenglikda 12 loading holati tekshirildi. Mode qatorlari, yuqori asboblar qatori va jadval sarlavhasining tayyor UI bilan farqi 2 px dan kichik. Mobil skeletonning uchinchi katagi ortiqcha qator yaratishi va puzzle hisoblagichi uchun joy yetishmasligi tuzatildi.
- Dalillar `output/playwright/spacing-*` ichida. Mobil tekshiruvlar Chromium touch emulyatsiyasida bajarildi.
- 115 frontend testi va TypeScript bilan production build o‘tdi. Backend, ma’lumotlar modeli va kontent fayllari o‘zgartirilmagan.
