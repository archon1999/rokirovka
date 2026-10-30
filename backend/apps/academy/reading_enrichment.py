"""Self checks, follow-up reading and multilingual vocabulary for original lessons."""

from copy import deepcopy

from .reading_data import GUIDES
from .special_moves import SPECIAL_MOVES_GUIDE
from .study_data import NEW_GUIDES, OPENING_EXAMPLE, example, question

GUIDE_RELATED = {
    "maxsus-yurishlar": ["mot-pat-durang", "notatsiya-va-yozuv", "debyutni-tushunish"],
    "birinchi-hafta": ["notatsiya-va-yozuv", "mot-pat-durang", "yurishdan-oldin"],
    "20-daqiqalik-mashgulot": ["taktik-naqshlar", "xatodan-rejaga", "vaqtni-boshqarish"],
    "yurishdan-oldin": ["taktik-naqshlar", "piyoda-tuzilmalari", "xatodan-rejaga"],
    "debyutni-tushunish": ["piyoda-tuzilmalari", "notatsiya-va-yozuv", "yurishdan-oldin"],
    "xatodan-rejaga": ["notatsiya-va-yozuv", "20-daqiqalik-mashgulot", "taktik-naqshlar"],
    "endshpil-hisoblash": ["shoh-va-piyoda", "ruxli-endshpil", "mot-pat-durang"],
    "vaqtni-boshqarish": ["20-daqiqalik-mashgulot", "xatodan-rejaga", "turnirga-tayyorgarlik"],
    "turnirga-tayyorgarlik": ["vaqtni-boshqarish", "mot-pat-durang", "xatodan-rejaga"],
    "notatsiya-va-yozuv": ["birinchi-hafta", "debyutni-tushunish", "xatodan-rejaga"],
    "taktik-naqshlar": ["yurishdan-oldin", "mot-pat-durang", "20-daqiqalik-mashgulot"],
    "piyoda-tuzilmalari": ["debyutni-tushunish", "ruxli-endshpil", "shoh-va-piyoda"],
    "shoh-va-piyoda": ["ruxli-endshpil", "mot-pat-durang", "endshpil-hisoblash"],
    "ruxli-endshpil": ["shoh-va-piyoda", "endshpil-hisoblash", "mot-pat-durang"],
    "mot-pat-durang": ["birinchi-hafta", "shoh-va-piyoda", "turnirga-tayyorgarlik"],
}

GUIDE_CHECKS = {
    "birinchi-hafta": question(
        "Birinchi haftada qaysi maqsadni tekshirish eng foydali?",
        [
            "Iloji boricha ko‘p debyut nomini yodlash",
            "Donalarni qonuniy yurgizib, raqib tahdidini ko‘rish",
            "Faqat bir daqiqalik partiyalar o‘ynash",
        ],
        1,
        "Poydevor — qonuniy yurish, shoh xavfsizligi va sodda tahdid. Tezlik bilan debyut nomlari keyingi tushunishni almashtirmaydi.",
    ),
    "20-daqiqalik-mashgulot": question(
        "Masala yechimini ochib ko‘rdingiz. Keyingi foydali qadam qaysi?",
        [
            "G‘oyani aytib, boshqa kuni mustaqil qayta yechish",
            "Uni mustaqil topilgan yechim deb hisoblash",
            "Faqat reytingni tekshirish",
        ],
        0,
        "Javobni ko‘rish tushunishga yordam beradi; mustaqil eslay olishni esa keyingi qaytishda tekshirasiz. Xato mavzusi yangi mashg‘ulot yo‘nalishini beradi.",
    ),
    "yurishdan-oldin": question(
        "Siz kuchli hujum topdingiz. Donani qo‘yib yuborishdan oldin nimani tekshirasiz?",
        [
            "Faqat rejangizga mos raqib javobini",
            "Faqat hujumchi donaning qiymatini",
            "Raqibning shaxlari, olishlari va eng kuchli himoyasini",
        ],
        2,
        "Hisob ikki tomon uchun bajariladi. Raqib rejangizga yordam beradigan yurishni tanlashga majbur emas.",
    ),
    "debyutni-tushunish": question(
        "Raqib yodlagan davomingizdan boshqa yurish qildi. Nima qilasiz?",
        [
            "Oldingi ketma-ketlikni o‘zgartirmay takrorlayman",
            "Yangi tahdid, markaz va rivojlanishga qaytaman",
            "Farzinni darhol hujumga olib chiqaman",
        ],
        1,
        "Pozitsiya yangilandi. Birinchi vazifa — nima o‘zgarganini ko‘rish, so‘ng maqsadga mos qonuniy yurishni tanlash.",
    ),
    "xatodan-rejaga": question(
        "Partiyadan keyin Stockfish’ni qachon ishlatish ko‘proq o‘rgatadi?",
        [
            "Avval o‘z taxminim va nomzodlarimni yozgach",
            "O‘zim o‘ylamasdan barcha yurishlarni ko‘chirayotganda",
            "Faqat reyting tushganda",
        ],
        0,
        "Avval o‘z sababingizni qayd etsangiz, Stockfish bilan aynan qaysi taxmin xato bo‘lganini solishtira olasiz.",
    ),
    "endshpil-hisoblash": question(
        "Ko‘p dona almashdi. Keyingi bahoda nimani albatta qo‘shasiz?",
        [
            "Faqat qolgan materialni",
            "Faqat dastlabki debyut nomini",
            "Shoh faolligi, piyoda poygasi va yurish navbatini",
        ],
        2,
        "Endshpilda faol shoh yoki bitta temp material sonidan tashqari muhim farq yaratishi mumkin. Aniq davom bilan tekshiring.",
    ),
    "vaqtni-boshqarish": question(
        "10 + 5 vaqt nazoratidagi 5 nimani anglatadi?",
        [
            "Partiya faqat besh yurish davom etadi",
            "Har bajarilgan yurishga besh soniya qo‘shiladi",
            "Har yurishda besh daqiqa beriladi",
        ],
        1,
        "10 — boshlang‘ich daqiqalar, +5 — har yurish uchun soniyalarda qo‘shimcha. Asosiy va qo‘shimcha vaqtni birga rejalang.",
    ),
    "turnirga-tayyorgarlik": question(
        "Ikki turnirda Buxgolts ko‘rsatkichi bor. Hisoblash tartibi albatta bir xilmi?",
        [
            "Yo‘q, aniq variantni turnir nizomidan tekshiraman",
            "Ha, barcha turnirlar uchun bitta o‘zgarmas variant bor",
            "Buxgolts faqat donalar qiymatiga teng",
        ],
        0,
        "Buxgoltsning variantlari mavjud. Bu platforma oddiy yig‘indidan foydalanadi; boshqa musobaqaning o‘z saralash tartibini o‘qing.",
    ),
}


def all_guides():
    guides = deepcopy([*GUIDES, *NEW_GUIDES, SPECIAL_MOVES_GUIDE])
    for guide in guides:
        if guide["slug"] in GUIDE_CHECKS:
            guide["sections"][-1]["check"] = deepcopy(GUIDE_CHECKS[guide["slug"]])
        if guide["slug"] == "birinchi-hafta":
            guide["sections"][0]["examples"] = [
                example(
                    "Ruxning ikki to‘g‘ri yo‘li",
                    "7k/8/8/8/8/8/4K3/R7 w - - 0 1",
                    "Ra4 Kg7 Rd4",
                    "Rux avval a ustuni bo‘ylab, keyin to‘rtinchi qator bo‘ylab yuradi. U diagonalga chiqmaydi va yo‘ldagi donadan sakramaydi.",
                )
            ]
        if guide["slug"] == "debyutni-tushunish":
            guide["sections"][0]["examples"] = [deepcopy(OPENING_EXAMPLE)]
    return guides


NEW_TERMS = [
    (
        "Shax",
        "Check",
        "Шах",
        "Shoh raqib donasi hujumida turibdi. Navbatdagi yurish shaxdan chiqarishi shart; bu shohni yurish, hujumchini olish yoki mumkin bo‘lsa yo‘lni to‘sish orqali bajariladi.",
    ),
    (
        "Mutlaq bog‘lash",
        "Absolute pin",
        "Абсолютная связка",
        "Dona orqasidagi shohni to‘sib turadi. Masalan, b5 fil, c6 ot va e8 shoh bir diagonalda bo‘lsa, ot chiziqni ochib yura olmaydi.",
    ),
    (
        "Nisbiy bog‘lash",
        "Relative pin",
        "Относительная связка",
        "Dona orqasidagi qimmatroq nishonni himoya qilib turadi. Shoh shaxda qolmasa uning yurishi qonuniy, lekin farzin yoki ruxni yo‘qotishi mumkin.",
    ),
    (
        "Majburlovchi yurish",
        "Forcing move",
        "Форсирующий ход",
        "Raqib javoblarini keskin cheklaydigan shax, olish yoki bevosita tahdid. Har shax yaxshi yurish bo‘lmaydi; raqibning eng kuchli javobini ham hisoblash kerak.",
    ),
    (
        "Himoyachini bartaraf etish",
        "Removal of the defender",
        "Уничтожение защитника",
        "Muhim nishonni himoya qilayotgan donani olish yoki boshqa yo‘l bilan vazifasidan chiqarish. Keyingi olishdan oldin raqibning qarshi tahdidini tekshiring.",
    ),
    (
        "Piyoda zarbasi",
        "Pawn break",
        "Пешечный подрыв",
        "Piyodani surib raqib tuzilmasiga tegish va chiziqlarni ochish. Masalan, c3–d4–e5 zanjiriga ...c5 bilan d4 nuqtasida bosim berish mumkin.",
    ),
    (
        "Osilgan piyodalar",
        "Hanging pawns",
        "Висячие пешки",
        "Odatda yonma-yon, bir qatordagi va qo‘shni tashqi ustunlarda o‘z piyodasi bo‘lmagan piyoda jufti. Ular maydon beradi, ammo oldinga yurishdan keyin zaif kataklar qoldirishi mumkin.",
    ),
    (
        "Orqada qolgan piyoda",
        "Backward pawn",
        "Отсталая пешка",
        "Yonidagi o‘z piyodalaridan orqada qolgan va xavfsiz oldinga yurishi qiyin piyoda. Ko‘pincha uning oldidagi katak raqib dona uchun qulay nishonga aylanadi.",
    ),
    (
        "Fianchetto",
        "Fianchetto",
        "Фианкетто",
        "Filni qanot piyodasi ortidan b2 yoki g2, qora uchun b7 yoki g7 ga rivojlantirish. Maqsad uzun diagonalga ta’sir qilish; diagonal o‘z piyodalari bilan yopilganini ham tekshiring.",
    ),
    (
        "Zugzwang",
        "Zugzwang",
        "Цугцванг",
        "Yurish navbati noqulay bo‘lgan vaziyat: mavjud yurishlar pozitsiyani yomonlashtiradi. Piyoda endshpilida navbatni o‘zgartirish uchun zaxira temp katta ahamiyatga ega bo‘lishi mumkin.",
    ),
    (
        "Kalit katak",
        "Key square",
        "Ключевое поле",
        "Muayyan piyoda endshpilida shoh egallasa piyodani oldinga o‘tkazish rejasini ta’minlaydigan muhim katak. Uning joyi piyoda qatori va aniq shohlarga bog‘liq; har qanday oldingi katak kalit bo‘lavermaydi.",
    ),
    (
        "Kvadrat qoidasi",
        "Rule of the square",
        "Правило квадрата",
        "Yo‘li ochiq piyodaga raqib shohi yetishini baholash uchun geometrik qoida. Hisobda kim yurishi, boshlang‘ich ikki katak yurish va to‘siqlar borligini ham tekshirish kerak.",
    ),
    (
        "Rux yettinchi qatorda",
        "Rook on the seventh",
        "Ладья на седьмой горизонтали",
        "Oq ruxning yettinchi, qora ruxning ikkinchi qatorda faollashishi. Piyodalarga yon tomondan bosim yoki shohni cheklash imkonini beradi; qatorga kirishning o‘zi avtomatik yutuq emas.",
    ),
    (
        "Sifat ustunligi",
        "The exchange",
        "Качество",
        "Rux bilan yengil dona — fil yoki ot — o‘rtasidagi material farqi. Ruxni yengil donaga berish sifat qurbonligi deyilishi mumkin; uning foydasi aniq pozitsiyada tekshiriladi.",
    ),
    (
        "Mustahkam qal’a",
        "Fortress",
        "Крепость",
        "Material kamligiga qaramay raqib kirish yo‘lini topa olmaydigan himoya tuzilmasi. Faqat shaklga o‘xshashlik yetmaydi: buzish yurishi, piyoda zarbasi yoki majburiy almashuv bor-yo‘qligini tekshiring.",
    ),
    (
        "Har yurishga qo‘shimcha vaqt",
        "Increment",
        "Добавление времени",
        "Har yurish uchun qo‘shiladigan soniyalar. 10 + 5 formatida har tomon 10 daqiqadan boshlaydi va har bajarilgan yurishga 5 soniya oladi.",
    ),
    (
        "Uch marta takrorlanish",
        "Threefold repetition",
        "Троекратное повторение",
        "Bir xil pozitsiya uchinchi bor yuzaga kelganda, tegishli shartlar bilan durang da’vosi mumkin. Donalar bilan birga navbat va maxsus yurish huquqlari ham mos kelishi kerak.",
    ),
    (
        "Ellik yurish qoidasi",
        "Fifty-move rule",
        "Правило 50 ходов",
        "Har tomonning oxirgi 50 ta yurishida piyoda yurmagan va dona olinmagan bo‘lsa, tegishli shartlar bilan durang talab qilish mumkin. Bu jami 50 yarim yurish degani emas.",
    ),
    (
        "Algebraik notatsiya",
        "Algebraic notation",
        "Алгебраическая нотация",
        "Yurishni dona va manzil orqali yozish tizimi. Nf3 — ot f3 ga, exd5 — e ustunidagi piyoda d5 dagi donani oladi; + shax, # mot belgisidir.",
    ),
    (
        "Reyting",
        "Rating",
        "Рейтинг",
        "Natijalarga asoslangan o‘yin kuchi bahosi. Turli platforma, vaqt nazorati va masala reytinglarini bevosita bir xil o‘lchov deb solishtirmang; ro‘yxat davri ham muhim.",
    ),
]

TERM_GUIDES = {
    "Rokirovka": "maxsus-yurishlar",
    "Yo‘lakay olish": "maxsus-yurishlar",
    "Piyodaning aylanishi": "maxsus-yurishlar",
    "Qo‘sh shax": "taktik-naqshlar",
    "Shax": "mot-pat-durang",
    "Mot": "mot-pat-durang",
    "Pat": "mot-pat-durang",
    "Uch marta takrorlanish": "mot-pat-durang",
    "Ellik yurish qoidasi": "mot-pat-durang",
    "Mutlaq bog‘lash": "taktik-naqshlar",
    "Nisbiy bog‘lash": "taktik-naqshlar",
    "Bog‘lash": "taktik-naqshlar",
    "Sanchqi": "taktik-naqshlar",
    "Skewer": "taktik-naqshlar",
    "Majburlovchi yurish": "taktik-naqshlar",
    "Himoyachini bartaraf etish": "taktik-naqshlar",
    "Piyoda zarbasi": "piyoda-tuzilmalari",
    "Osilgan piyodalar": "piyoda-tuzilmalari",
    "Orqada qolgan piyoda": "piyoda-tuzilmalari",
    "Fianchetto": "debyutni-tushunish",
    "Piyoda zanjiri": "piyoda-tuzilmalari",
    "Izolyatsiyalangan piyoda": "piyoda-tuzilmalari",
    "Zugzwang": "shoh-va-piyoda",
    "Kalit katak": "shoh-va-piyoda",
    "Kvadrat qoidasi": "shoh-va-piyoda",
    "Oppozitsiya": "shoh-va-piyoda",
    "O‘tkinchi piyoda": "shoh-va-piyoda",
    "Rux, fil yoki otga aylantirish": "shoh-va-piyoda",
    "Rux yettinchi qatorda": "ruxli-endshpil",
    "Sifat ustunligi": "ruxli-endshpil",
    "Mustahkam qal’a": "ruxli-endshpil",
    "Har yurishga qo‘shimcha vaqt": "vaqtni-boshqarish",
    "PGN": "notatsiya-va-yozuv",
    "FEN": "notatsiya-va-yozuv",
    "Algebraik notatsiya": "notatsiya-va-yozuv",
}
