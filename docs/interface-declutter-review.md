# Interfeys va matnlar ko‘rigi — 2026-11-09

Ko‘rik foydalanuvchilarning ortiqcha matnlar, harfli avatarlar va o‘qilishi qiyin tipografika haqidagi fikrlari asosida qilindi. [Lichess Swiss](https://lichess.org/swiss) va [musobaqa translyatsiyalari](https://lichess.org/broadcast) ko‘rib chiqildi: ro‘yxatda turnir faktlari, ichkarida jadval va ishtirokchining amali ustuvor. Rokirovka’ning juftlash va ochko qoidalari o‘zgartirilmadi.

## O‘zgarishlar

- Do‘stona turnirlar: alohida kartalar o‘rniga qatorlar, bitta yaratish tugmasi, qisqa bo‘sh holat. Yakunlangan turnirda taklif maydoni va tomoshabinning takroriy holat kartasi yo‘q. PGN bir joyda; shaxsiy natija va ochiladigan qoidalar saqlangan.
- Jahon turnirlari: uch bo‘lim saqlangan, takroriy sarlavha va havolalar qisqartirilgan, tafsilotlardagi ichki kartalar tekislangan. Qidiruvni tozalab tez filtr almashtirganda eski so‘rov qaytishi tuzatildi; shu holat do‘stona turnirlarda ham tuzatildi.
- Bosh sahifa, o‘yin va masala tanlash: shiorlar, takroriy tavsiflar, bezak illustratsiyalari va bir ma’lumotni takrorlaydigan bloklar olib tashlandi. Rejimning haqiqiy vaqt, xato va reyting qoidalari saqlangan.
- Poyga va o‘quv o‘yinlari: bitta qoidalar satri va asosiy amal, ixcham kutish xonasi; ishlayotgan poyga yo‘lagi va doska saqlangan.
- Darslar, kutubxona, profillar, qo‘llanmalar va mashg‘ulotlar: umumiy chaqiriqlar qisqartirildi. Dars matni, amaliy topshiriqlar, kitob tavsiyalari, natijalar va manbalar saqlangan. Kirish va ro‘yxatdan o‘tish formasi reklama ustunisiz markazlashtirildi.
- Harfli avatarlar header va partiya oynasidan olib tashlandi. Profil tugmasi mobil ekranda 44×44 px; doskada dona rangi, ism, reyting va soat ajratilgan. Asosiy sarlavha 28–40 px, turnir jadvali 14 px; uzun ta’limiy matnlarning satr oralig‘i saqlangan. Tegishli skeletonlar moslandi.

## Tekshiruv

115 frontend testi, TypeScript va production build o‘tdi. Chrome’da 1440/390/320 px, yorug‘ va qorong‘i ko‘rinishlar ko‘rildi. Qidiruv/filtr, jadvalni ochish, mobil mundarija, forma validatsiyasi, mehmon progressi va profil menyusi sinandi.

Alohida lokal bazada ikki ishtirokchi bilan turnir yaratish, qo‘shilish, boshlash, haqiqiy yurishlar, taslim bo‘lish va yakuniy jadval tekshirildi. Poygada ikki ishtirokchi qo‘shildi va taymer/doska ishlashi ko‘rildi; koordinata mashqida javob hisoblandi. Brauzer xatosi yoki sahifaning gorizontal chiqishi kuzatilmadi. Dalillar `output/playwright/*declutter*`, `learning-copy-qa.log`, `core-copy-review-result.log`, `auth-declutter-qa.log` ichida. Sinov akkauntlari production bazaga yozilmadi.
