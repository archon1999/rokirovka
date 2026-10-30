# Atamalar va interfeys matnlari

2026-10-30 kuni profil, dars, qo‘llanma, lug‘at, masala, o‘yin, tahlil, turnir va shaxsiy natijalar matnlari ko‘rib chiqildi.

## Bir xil qo‘llanadigan nomlar

| Tushuncha | Saytdagi shakl |
| --- | --- |
| King / check | Shoh — dona; shax — shohga hujum |
| Double check | Qo‘sh shax |
| Queen | Farzin; lug‘atda «vazir» ham sinonim sifatida beriladi |
| Fork / double attack | Sanchqi — bitta donaning bir nechta nishonga hujumi; qo‘sh hujum — kengroq tushuncha |
| Skewer | Xalqaro nom va orqadagi donani olish usulining sodda izohi |
| Promotion / underpromotion | Piyodaning aylanishi / rux, fil yoki otga aylantirish |
| Forcing move | Majburlovchi yurish |
| Tactics patterns | Taktik usullar |
| Puzzle / training | Masala / mashq yoki mashg‘ulot |
| Engine | Dastur yoki aniq nomi — Stockfish |
| Combo / bye | Seriya / raqibsiz tur |
| Buchholz | Buxgolts |

Puzzle Storm va Puzzle Streak rejim nomlari saqlanadi. Rasmiy kitob nomlari, shaxmatchilar ismlari, manbalar, URL, slug, FIDE ID, PGN, SAN, FEN va API maydonlari tarjima qilinmaydi.

## FIDE unvonlari

IM uchun «xalqaro toifadagi sport ustasi», WIM uchun «ayollar o‘rtasida xalqaro toifadagi sport ustasi» ishlatiladi. Bu mahalliy shaxmat xabarlaridagi odatiy shakl: [O‘zA, Afruza Hamdamovaning IM normasi](https://uza.uz/oz/posts/afruza-samarqandning-faxri_736261), [O‘zA, xalqaro turnir natijalari](https://uza.uz/oz/posts/yosh-shaxmatchimiz-north-american-openda-galaba-qozondi_802919). Unvonlarning rasmiy inglizcha nomlari [FIDE unvonlar sahifasi](https://ratings.fide.com/titles_page.phtml) va [shaxmatchi profili](https://ratings.fide.com/profile/14203626) bilan solishtirildi.

GM, IM, FM, CM, WGM, WIM, WFM, WCM hamda shoh, piyoda, material va yarim yurish tushunchalari lug‘atga qo‘shildi: jami 72 atama. Profil va kartalardagi unvon qisqartmalarida MUI tooltip bor. To‘liq nomlar reyting qiymatiga aylantirilmaydi va joriy reytingdan unvon taxmin qilinmaydi.

## Import va tekshiruv

Eski 11 ta atama `TERM_RENAMES` orqali o‘z yozuvi ichida yangilanadi; qayta import dublikat yaratmaydi. Takroriy import va o‘quvchi progressini saqlash regressiya testi bilan tekshiriladi. Dars va mashqlarning ID’lari saqlanadi.

1800 ta import qilingan masalaning takroriy yechim izohi soddalashtirildi. Faqat matn o‘zgardi: pozitsiyalar, yurishlar, reytinglar va manbalar avvalgidek. 35 ta partiyaning PGN yozuvi va mashqlarning FEN/yurishlari tahrirdan oldingi qiymatlar bilan solishtiriladi.
