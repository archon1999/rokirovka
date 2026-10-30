"""Original study notes and composed examples. No commercial exercise text is reproduced."""

import chess

from .reading_data import section

FIDE_RULES = {
    "title": "FIDE — Shaxmat qoidalari, 3, 5 va 9-moddalar",
    "url": "https://handbook.fide.com/chapter/E012023",
}
LICHESS_PRACTICE = {
    "title": "Lichess — qo‘shimcha interaktiv amaliyot",
    "url": "https://lichess.org/practice",
}


def example(title, fen, moves, caption):
    board = chess.Board(fen)
    if not board.is_valid():
        raise ValueError(f"Invalid study example: {title}")
    line, notation = [], []
    for san in moves.split():
        move = board.parse_san(san)
        line.append(move.uci())
        notation.append(board.san(move))
        board.push(move)
    return {"title": title, "fen": fen, "moves": line, "san": notation, "caption": caption}


def question(prompt, choices, answer, explanation):
    return {"prompt": prompt, "choices": choices, "answer": answer, "explanation": explanation}


FORK_EXAMPLE = example(
    "Shoh va farzinga bir vaqtda hujum",
    "8/3q3k/8/8/4N3/8/8/4K3 w - - 0 1",
    "Nf6+ Kh8 Nxd7",
    "Ot f6 dan h7 shohga shax va d7 farzinga hujum beradi. Ko‘rsatilgan javobdan so‘ng ot farzinni oladi. Qoraning boshqa qonuniy shoh yurishlarini tahlil doskasida ham sinang.",
)
PIN_EXAMPLE = example(
    "Shoh ortidagi himoya",
    "4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1",
    "Bb5",
    "b5–c6–d7–e8 diagonalida ot shohni to‘sib turibdi. c6 oti yo‘lni ochsa o‘z shohi shax ostida qoladi; bu mutlaq bog‘lash.",
)
OPENING_EXAMPLE = example(
    "Rivojlanishdan rokirovkagacha",
    chess.STARTING_FEN,
    "e4 e5 Nf3 Nc6 Bc4 Nf6 O-O",
    "Bu o‘quv davomida oq markazga ta’sir qiladi, ikki yengil donani chiqaradi va rokirovka qiladi. Raqib boshqacha o‘ynasa, yangi tahdidlarni tekshiring.",
)
MATE_EXAMPLE = example(
    "Shoh himoyasidagi farzin",
    "7k/5Q2/5K2/8/8/8/8/8 w - - 0 1",
    "Qg7#",
    "f6 shoh g7 farzinni himoya qiladi. Farzin qora shohga shax beradi va uning qochish kataklarini yopadi: mot.",
)
STALEMATE_EXAMPLE = example(
    "Shax bo‘lmagan yakun",
    "7k/5Q2/5K2/8/8/8/8/8 w - - 0 1",
    "Qg6",
    "Qora shoh hujum ostida emas, lekin qonuniy yurishi yo‘q: pat. Faqat qochish kataklarini sanash yetmaydi; shax borligini ham tekshiring.",
)
TEMPO_EXAMPLE = example(
    "Zaxira piyoda yurishi",
    "8/8/4k3/8/4K3/8/P7/8 w - - 0 1",
    "a3 Kd6 Kf5",
    "a3 yurishidan keyin shohlar o‘rnida qoladi va navbat qoraga o‘tadi. Ko‘rsatilgan ...Kd6 javobi oq shohga f5 orqali oldinga chiqish imkonini beradi. Misol navbat qaysi tomonda ekanining ahamiyatini ko‘rsatadi.",
)

LESSON_NOTES = {
    "doska-va-rux": (
        "Rux diagonal bo‘ylab yura olmaydi; maqsad uzoqda bo‘lsa ham yo‘lda turgan donadan sakramaydi.",
        "Ruxni d4 ga qo‘yib, to‘rtta yo‘nalishdagi kataklarni ovoz chiqarib ayting. Keyin yo‘lga bitta piyoda qo‘yib qaysi kataklar endi yopilganini solishtiring.",
    ),
    "fil-va-diagonal": (
        "Fil o‘z katagi rangini almashtirmaydi. Boshqa rangdagi nishon yaqin ko‘rinsa ham unga shu fil bilan yetib bo‘lmaydi.",
        "c1 fil uchun b2, a3, d2 va e3 kataklarini toping. O‘z piyodangiz d2 da turganda filingizning qaysi tomoni yopilishini doskada ko‘ring.",
    ),
    "otning-yurishi": (
        "Otning oxirgi katagi tekshiriladi: oradagi donalar to‘siq emas, lekin manzilda o‘z donangiz tursa yurish mumkin emas.",
        "d4 dagi otning sakkiz ehtimoliy manzilini belgilang. Burchakdagi a1 ot bilan solishtiring. Shohni markazga olib kelganda esa raqib nazoratidagi katakka kirmasligini alohida tekshiring.",
    ),
    "piyoda-va-markaz": (
        "Piyoda yurishi bilan olish yo‘li turlicha. Ikki katak yurish faqat boshlang‘ich qatoridan, oradagi va manzildagi kataklar bo‘sh bo‘lsa mumkin.",
        "e2 piyodasi uchun oddiy yurishlar va d3 yoki f3 dagi raqibni olishni alohida ayting. Piyodani oldinga surgach, uning ortga qaytolmasligi sababli qaysi kataklar himoyasiz qolganini ko‘ring.",
    ),
    "shoh-mot-va-maxsus-yurish": (
        "Rokirovkadan oldin faqat donalar orasidagi bo‘shliqni tekshirish yetmaydi. Shoh bosib o‘tadigan kataklar ham xavfsiz bo‘lishi kerak.",
        "Qisqa rokirovkada e1, f1, g1 kataklarini ko‘rsating. Qora fil f1 ni nazorat qilsa nima o‘zgarishini o‘zingiz tushuntiring. Shoh va rux avval yurgan-yurmaganini ham eslang.",
    ),
    "dona-qiymati": (
        "Dona qiymatlari hisoblash uchun taxminiy yo‘riq; ular shoh xavfsizligi va aniq taktikani almashtirmaydi.",
        "Har almashuvni oxirigacha tasavvur qiling: kim birinchi oladi, kim qaytarib oladi, yakunda qaysi donalar qoladi? So‘ng material bilan birga shohlarning xavfsizligini va faol donalarni solishtiring.",
    ),
    "shohdan-qutulish": (
        "Shaxni oddiy tahdid bilan tenglashtirmang: navbatdagi qonuniy yurish shaxdan chiqarishi shart. Otdan kelgan shaxni boshqa dona bilan to‘sib bo‘lmaydi.",
        "Berilgan vaziyatda shoh yurishi, hujumchini olish va chiziqni to‘sish yo‘llarini alohida ko‘rib chiqing. Har nomzoddan keyin shohingiz hali hujum ostida qolmayotganini tekshiring.",
    ),
    "himoyani-sanash": (
        "Hujumchilar sonini bilishning o‘zi yetmaydi: eng qimmat dona bilan birinchi olish zararli bo‘lishi, bog‘langan himoyachi esa qonuniy yura olmasligi mumkin.",
        "Bitta nishonga hujum qilayotgan va uni himoyalayotgan barcha donalarni sanang. Almashuvni eng arzon qonuniy olishdan boshlab doskada bajaring, so‘ng har ikki tomon yo‘qotgan materialni yozing.",
    ),
    "raqib-tahdidi": (
        "Oxirgi yurgan donagagina qarash ochilgan chiziqdagi hujumni yashirib qo‘yadi. Bo‘shagan katak ham vaziyatni o‘zgartiradi.",
        "Raqib yurishidan keyin uch nishonni tekshiring: shohingiz, farziningiz va himoyasiz qolgan dona. Shu yurish bilan ochilgan diagonal yoki ustunni ham barmog‘ingiz bilan boshidan oxirigacha kuzating.",
    ),
    "xavfsiz-yurish-odatlari": (
        "Yaxshi ko‘ringan birinchi g‘oya raqibning majburiy javobini bekor qilmaydi. Yurishdan keyingi pozitsiyani tekshirmasdan donani qo‘yib yubormang.",
        "O‘zingiz tanlagan yurishdan keyin raqibning barcha shaxlarini va bepul olishlarini izlang. Xavf topilmasa, rejangizni bir jumlada ayting. Tezlikni oshirishdan oldin shu odatni uchta sekin vaziyatda bajaring.",
    ),
    "qosh-hujum": (
        "Ikki dona bir vaqtda hujum ostida bo‘lishi hali yutuq degani emas: raqib shax bilan javob berishi yoki hujumchini olishi mumkin.",
        "Sanchqidan keyin raqibning shaxdan chiqishlari va otni olish imkonini tekshiring. Olinadigan nishon himoyalangan bo‘lsa, qaytarib olishdan keyingi materialni ham hisoblang. Natijani faqat birinchi yurish bilan baholamang.",
    ),
    "boglash": (
        "Shohga mutlaq bog‘langan dona chiziqni ochib yura olmaydi. Farzinga nisbiy bog‘langan dona esa qonuniy yurishi mumkin, garchi bu material yo‘qotsa ham.",
        "Bog‘lash chizig‘ida hujumchi, to‘sib turgan dona va orqadagi nishonni toping. So‘ng raqib shohini boshqa katakka qo‘yib ko‘ring: oldin mumkin bo‘lmagan yurish endi nega qonuniy bo‘lib qoldi?",
    ),
    "shish-hujum": (
        "Skewer usulida oldindagi qimmatroq nishon chekinadi va orqadagi dona ochiladi. Bog‘lashda esa oldindagi donaning chekinishi cheklanadi.",
        "Rux yoki filning bir chizig‘ida ikkita nishon toping. Oldindagi nishon shoh bo‘lsa, uning har bir qonuniy javobidan keyin orqadagi dona olinayotganini tekshiring. Shax hujumni hisoblashni qanday soddalashtirishini ayting.",
    ),
    "ochilgan-hujum": (
        "Yo‘lni ochuvchi dona foydali tahdid yaratmasa, raqib orqadagi hujumdan oson himoyalanishi mumkin. Ikki donaning vazifasini birga ko‘ring.",
        "Orqadagi rux yoki filni topib, uning yo‘lini qaysi o‘z donangiz to‘sayotganini ayting. Oldingi donaga shax yoki boshqa kuchli tahdid beradigan manzil izlang, lekin o‘z shohingizni ochib qo‘ymang.",
    ),
    "ikki-shoh": (
        "Qo‘sh shaxda faqat bitta hujumchini olish yoki bitta chiziqni to‘sish ikkinchi hujumni saqlab qoladi. Qonuniy javob shohning yurishi bo‘lishi kerak.",
        "Avval ikki hujumchini alohida ko‘rsating. Raqib shohi uchun qo‘shni kataklarni tekshirib chiqing; ularni o‘z donalari band qilganmi yoki raqib nazoratidami? Shundan keyingina davomni tanlang.",
    ),
    "farzin-bilan-mot": (
        "Farzin bilan raqib shohiga juda yaqin kelish patga olib kelishi mumkin. Oxirgi yurishda shax va barcha qochish kataklarini birga tekshiring.",
        "Qora shohni chetga siqib, o‘z shohingizni yaqinlashtiring. Har farzin yurishidan keyin raqib uchun kamida bitta qonuniy yurish bormi, deb so‘rang. Mot qo‘yishda farziningizni qaysi dona himoya qilayotganini ayting.",
    ),
    "rux-bilan-mot": (
        "Rux raqib shohiga himoyasiz yaqinlashsa olinishi mumkin. Yolg‘iz rux shohning barcha qochish yo‘llarini mustaqil yopa olmaydi.",
        "Rux bilan qator yoki ustunni kesing, keyin shohni yordamga olib keling. Raqib shohi ruxga yaqinlashganda xavfsiz masofaga o‘tkazing. Oxirgi motda ikkala shohning nazoratidagi kataklarni ko‘rsating.",
    ),
    "oppozitsiya": (
        "Shohlar joylashuvi bir xil bo‘lsa ham yurish navbati natijani o‘zgartirishi mumkin. Oppozitsiyani har qanday piyoda endshpili uchun tayyor yutuq deb qabul qilmang.",
        "Shohlarni e4 va e6 ga qo‘ying. Navbatni almashtirib qaysi tomon yon tomonga chekinishini kuzating. Keyin bir tomonga zaxira piyoda yurishi berib, navbatni shohlarni ko‘chirmasdan o‘tkazish mumkinligini sinang.",
    ),
    "piyodani-aylantirish": (
        "Piyoda oxirgi qatorga yetgan yurishning o‘zida yangi donaga aylanadi. Oldin olingan donalar ro‘yxati tanlovni cheklamaydi.",
        "Farzinga aylanishdan keyin pat yoki raqibning majburiy shaxi bormi, tekshiring. Otga aylanish qaysi kataklarga darhol hujum qilishini solishtiring. Tanlovni dona qiymatiga qarab emas, aniq pozitsiyaga qarab qiling.",
    ),
    "patdan-saqlanish": (
        "Material ustunligi partiya tugashini kafolatlamaydi. Navbatdagi tomonda yurish yo‘q bo‘lsa, avval uning shohi hujum ostidaligini tekshiring.",
        "Motga o‘xshagan har yakunda «shax bormi?» va «qonuniy yurish bormi?» savollarini alohida bering. Farzinli misolda raqibning bitta qochish katagini ochib qoldirib, o‘z shohingizni yaqinlashtirishni mashq qiling.",
    ),
    "markaz-uchun-kurash": (
        "Markaz faqat piyoda bilan band qilinmaydi: uni dona bilan nazorat qilish ham muhim. Raqibning markaziy piyoda zarbasini ham hisobga oling.",
        "d4, e4, d5, e5 kataklarini kim nazorat qilishini sanang. Tanlagan piyoda yurishingiz qaysi filga yo‘l ochadi va qaysi katakni himoyasiz qoldiradi? Shu ikki savolga javob bergach rivojlanishni davom ettiring.",
    ),
    "donalarni-rivojlantirish": (
        "Bir donani qayta yurgizish har doim xato emas, lekin yangi hujum yoki himoya vazifasi bo‘lmasa boshqa donani chiqarishga vaqt qolmaydi.",
        "Beshinchi yurishda hali boshlang‘ich katagida turgan ot va fillarni sanang. Eng passiv donaga foydali manzil tanlang. Shu yurishdan keyin qisqa rokirovkaga qaysi to‘siqlar qolishini ham tekshiring.",
    ),
    "shohni-rokirovka-bilan-asrash": (
        "Rux hujum ostida turishi rokirovkani o‘zi taqiqlamaydi; asosiy hujum tekshiruvi shohning yo‘liga tegishli. Shoh yoki tegishli rux oldin yurgan bo‘lsa huquq yo‘qoladi.",
        "Oqning qisqa rokirovkasida f1 va g1 ni hujum qilayotgan donalarni toping. So‘ng faqat h1 ruxga hujum qo‘shib ko‘ring: shoh yo‘li xavfsiz bo‘lsa qonuniylik nega saqlanishini tushuntiring.",
    ),
    "debyutdagi-temp": (
        "Farzinga hujum qilish rivojlanishga yordam bersagina foydali temp bo‘lishi mumkin. Har qanday tahdid uchun yomon katakka chiqish reja emas.",
        "Bir yurish bilan ikki vazifa bajaradigan rivojlanishni qidiring: dona chiqishi va piyodani himoyalash, yoki markazga bosim va rokirovkaga yo‘l. Raqib tahdid qilganda xavfsiz, faol javobni birga izlang.",
    ),
    "sodda-repertuar": (
        "Yodlangan ketma-ketlikdan birinchi og‘ish partiyani buzmaydi. Pozitsiya o‘zgarganida eski yurishni avtomatik bajarish esa yangi tahdidni o‘tkazib yuborishi mumkin.",
        "Bitta tanlangan boshlanish uchun uch maqsad yozing: markaz, dona rivojlanishi va shoh xavfsizligi. Keyin raqibning boshqa tabiiy yurishini qo‘shib, o‘sha maqsadlarga mos yangi javob tanlang. Yurishning nomidan ko‘ra vazifasini eslang.",
    ),
    "nomzod-yurishlar": (
        "Faqat hujumkor yurishlarni ro‘yxatlash raqibning tahdidini javobsiz qoldirishi mumkin. Tinch himoya yoki yaxshi almashuv ham nomzod bo‘ladi.",
        "Ikki hujum va bitta himoya nomzodini yozing. Har biriga raqibning eng noqulay javobini toping. Bitta variantni yaxshi ko‘rganingiz uchun boshqasini erta tashlamang; material va shoh xavfsizligini bir mezonda solishtiring.",
    ),
    "variantni-hisoblash": (
        "Tasavvurdagi doskada olingan donani unutish yoki piyodani eski katagida qoldirish hisobni buzadi. Yurishlar tartibi ham natijani o‘zgartiradi.",
        "Uch yarim yurishli davomni avval yodda hisoblang, keyin doskada bajaring. Yakuniy pozitsiyadagi donalarni boshidan sanang. Xato topilsa, aynan qaysi yurishdan keyin tasavvur va haqiqiy doska ajralganini belgilang.",
    ),
    "pozitsion-reja": (
        "Eng passiv donani yaxshilashdan oldin taktika yo‘qligini tekshiring. Yaxshi uzoq muddatli reja bir yurishdagi material yo‘qotishni qoplamasligi mumkin.",
        "Avval majburiy tahdidlarni chiqarib tashlang. Keyin eng passiv donangizni va unga kerakli ikki katakni tanlang. Raqib shu rejaga qanday xalaqit berishi mumkinligini ayting, zarur bo‘lsa avval uning rejasini cheklang.",
    ),
    "vaqtni-boshqarish": (
        "Har yurishga bir xil vaqt sarflash muhim qarorda zaxirasiz qoldiradi. Qo‘shimcha soniyalar esa o‘ylashni butunlay almashtirmaydi.",
        "10 + 5 partiyadan keyin uzoq o‘ylagan ikkita vaziyatni belgilang. Ular haqiqatan muhim qaror bo‘lganmi, tekshiring. Keyingi o‘yinda tanish xavfsiz yurishlarni tezroq, qaytmas piyoda qarorlarini esa diqqat bilan bajaring.",
    ),
    "partiyani-tahlil-qilish": (
        "Dastur bahosi xatoning insoniy sababini o‘zi aytib bermaydi. Faqat qizil raqamlarni ko‘rish o‘sha xatoni qaytarishga xalaqit bermaydi.",
        "Stockfish’ni yoqmasdan bitta burilish nuqtasini tanlang va ikkita nomzod yozing. Tahlildan keyin xatoni «tahdidni ko‘rmadim», «variantni erta to‘xtatdim» yoki «soatni noto‘g‘ri sarfladim» kabi amaliy sabab bilan bog‘lang.",
    ),
}

STAGE_PLANS = {
    "poydevor": {
        "guide": "notatsiya-va-yozuv",
        "goal": "Yurishni ayting, doskada bajaring, yozuvdan qayta tiklang.",
        "routine": [
            "5 daqiqa: bitta dona va uning yo‘llari",
            "5 daqiqa: darsdagi doska topshirig‘i",
            "5 daqiqa: koordinata yoki xotira o‘yini",
        ],
        "checkpoint": "Rux, fil, ot va piyodani adashtirmasdan yurgiza olasiz; mot bilan patni ajratasiz.",
    },
    "xavfsizlik": {
        "guide": "yurishdan-oldin",
        "goal": "Har yurishda raqib tahdidini ko‘rishni odatga aylantiring.",
        "routine": [
            "3 daqiqa: oxirgi xatoni qayta ko‘rish",
            "7 daqiqa: himoyasiz dona va olishlarni tekshirish",
            "5 daqiqa: uchta vaqtsiz masala",
        ],
        "checkpoint": "Yurishingizdan keyin shax, bepul olish va bir yurishlik mot tahdidini tekshirasiz.",
    },
    "taktika": {
        "guide": "taktik-naqshlar",
        "goal": "Naqshni tanish bilan birga raqibning javobini ham hisoblang.",
        "routine": [
            "4 daqiqa: bitta taktik usulni doskada ko‘rish",
            "8 daqiqa: shu mavzudan uchta masala",
            "3 daqiqa: xato sababini bir jumlada aytish",
        ],
        "checkpoint": "Sanchqi, bog‘lash va ochilgan hujumni nomlay olasiz; yutuqni oxirgi olishgacha tekshirasiz.",
    },
    "endshpil": {
        "guide": "shoh-va-piyoda",
        "goal": "Kam dona qolganida shoh va yurish navbatini hisobga oling.",
        "routine": [
            "5 daqiqa: piyoda poygasini hisoblash",
            "5 daqiqa: mot yoki oppozitsiya misoli",
            "5 daqiqa: endshpil missiyasini sinash",
        ],
        "checkpoint": "Farzin va rux bilan asosiy motni bilasiz; piyoda poygasida navbatni va pat xavfini tekshirasiz.",
    },
    "debyut": {
        "guide": "piyoda-tuzilmalari",
        "goal": "Yodlangan nomlardan oldin markaz va dona faolligini ko‘ring.",
        "routine": [
            "5 daqiqa: bir boshlanishni maqsadi bilan takrorlash",
            "5 daqiqa: o‘z partiyangizning dastlabki yurishlari",
            "5 daqiqa: markaziy piyoda zarbasini izlash",
        ],
        "checkpoint": "Dastlabki yurishlar markaz, rivojlanish yoki shoh xavfsizligiga qanday xizmat qilishini ayta olasiz.",
    },
    "amaliyot": {
        "guide": "xatodan-rejaga",
        "goal": "Natijani keyingi mashg‘ulot uchun aniq topshiriqqa aylantiring.",
        "routine": [
            "5 daqiqa: bitta burilish nuqtasini dastur yordamisiz ko‘rish",
            "7 daqiqa: ikki nomzod va kuchli javobni solishtirish",
            "3 daqiqa: keyingi mashq mavzusini yozish",
        ],
        "checkpoint": "Bir partiyadan bitta takrorlanadigan xatoni topasiz va unga mos dars yoki masala tanlaysiz.",
    },
}

TOPIC_GUIDANCE = {
    "mateIn1": {
        "description": "Shax bering va raqibning barcha qonuniy javoblari tugaganini tekshiring.",
        "guide": "mot-pat-durang",
        "focus": "Shoh qochishi, olish va to‘sish yo‘llari qolganmi?",
    },
    "mateIn2": {
        "description": "Birinchi yurishdan keyin raqibning har bir javobiga keyingi motni hisoblang.",
        "guide": "taktik-naqshlar",
        "focus": "Raqib siz kutganingizdan boshqa himoyani tanlasa nima bo‘ladi?",
    },
    "fork": {
        "description": "Bitta yurish bilan ikki nishonga hujum yarating. Shax bilan kelgan sanchqini avval ko‘ring.",
        "guide": "taktik-naqshlar",
        "focus": "Hujumchi olinmayaptimi va ikkinchi nishon haqiqatan yutiladimi?",
    },
    "pin": {
        "description": "Bir chiziqda hujumchi, to‘sib turgan dona va orqadagi qimmatroq nishonni toping.",
        "guide": "taktik-naqshlar",
        "focus": "Mutlaq bog‘lashmi yoki raqib material berib bo‘lsa ham yura oladimi?",
    },
    "skewer": {
        "description": "Oldindagi qimmat nishonni chekinishga majbur qilib, ortidagi donaga yetib boring.",
        "guide": "taktik-naqshlar",
        "focus": "Oldingi nishon chekingach qaysi dona ochiladi?",
    },
    "endgame": {
        "description": "Shoh faolligi, piyoda poygasi va aniq hisobga e’tibor bering.",
        "guide": "shoh-va-piyoda",
        "focus": "Yurish navbati yoki bitta zaxira temp natijani o‘zgartiradimi?",
    },
    "discoveredAttack": {
        "description": "Oldingi donani foydali tahdid bilan olib chiqib, ortidagi fil yoki ruxning yo‘lini oching.",
        "guide": "taktik-naqshlar",
        "focus": "Yo‘lni ochgan dona va orqadagi hujumchi birga nima qilmoqda?",
    },
    "hangingPiece": {
        "description": "Himoyasiz nishonni toping, lekin olishdan keyingi qaytarib olishni ham hisoblang.",
        "guide": "yurishdan-oldin",
        "focus": "Bepul ko‘ringan olish ortida shax yoki farzinga hujum yo‘qmi?",
    },
    "deflection": {
        "description": "Muhim vazifani bajarayotgan himoyachini o‘sha joydan ketishga majbur qiling.",
        "guide": "taktik-naqshlar",
        "focus": "Himoyachi ketganda qaysi katak yoki dona himoyasiz qoladi?",
    },
    "promotion": {
        "description": "Piyodani oxirgi qatorga yetkazing va yangi donani aniq vaziyatga qarab tanlang.",
        "guide": "shoh-va-piyoda",
        "focus": "Farzinga aylanish patga olib kelmayaptimi?",
    },
}

BOOK_NOTES = {
    "fischer-teaches": "javobni yopib, shohning qochish kataklarini sanang; keyin xato javob nima uchun ishlamasligini ayting.",
    "soviet-primer": "bir mashg‘ulotda bitta tushuncha oling, misolni alohida doskada tiklang va yurish navbatini o‘zgartirib tekshiring.",
    "logical-chess": "har bir muhim yurish oldidan to‘xtang, o‘z nomzodingizni yozing, keyin izohdagi maqsad bilan solishtiring.",
    "silman-endgames": "avval o‘zingizga mos poydevor bo‘limini tanlang; pozitsiyani ikki rangdan o‘ynab, usulni mustaqil qaytara olganingizni tekshiring.",
    "100-endgames": "bir mavzudan bir pozitsiya tanlang, yutuq yoki durang rejasini ayting va boshqa yurish navbati bilan qayta sinang.",
    "yusupov-1": "mashqqa vaqt ajratib, hisobni doskaga tegmasdan yozing; tekshirgach bir haftadan so‘ng xato misolga qayting.",
    "my-system": "har bobdan bitta g‘oyani tanlab, o‘z partiyangizda shu g‘oya ishlagan yoki ishlamagan vaziyatni qidiring.",
}


def chapter(title, text, items=None, examples=None, check=None, source=None):
    result = section(title, text, items)
    if examples:
        result["examples"] = examples
    if check:
        result["check"] = check
    if source:
        result["source"] = source
    return result


NEW_GUIDES = [
    {
        "slug": "notatsiya-va-yozuv",
        "title": "Notatsiya, PGN va FEN",
        "summary": "Nf3 nimani anglatadi? Partiya yozuvi bilan bitta pozitsiya yozuvini doskada farqlang.",
        "category": "Boshlash",
        "icon": "BookOpen",
        "color": "#d5dfba",
        "minutes": 7,
        "sections": [
            chapter(
                "Katak nomi — yurishning manzili",
                "Ustunlar oq tomondan a–h, qatorlar 1–8 bilan belgilanadi. Doskani aylantirsangiz ham katak nomi o‘zgarmaydi. e4 har doim bir xil katak; u ekranda chapda yoki o‘ngda ko‘rinishi boshqa masala.\n\nYozuvni o‘qishdan oldin doskada e4, d5, f3 va c6 ni toping. Keyin qaysi donalar shu katakka qonuniy yetishi mumkinligini so‘rang. Katak nomini bilish yurishning qonuniyligini hali kafolatlamaydi.",
            ),
            chapter(
                "Harflar, olish va shax belgisi",
                "Bu platformadagi xalqaro yozuvda K — shoh, Q — farzin, R — rux, B — fil, N — ot. Piyoda oldidan harf yozilmaydi: e4 odatda piyodaning e4 ga yurishini bildiradi. Nf3 esa otning f3 ga chiqishidir.\n\nx olishni, + shaxni, # motni bildiradi. O-O qisqa, O-O-O uzun rokirovkadir. exd5 da e ustunidagi piyoda d5 dagi donani oladi. Bir xil ikki dona bir manzilga bora olsa, yozuvda ularni ajratadigan ustun yoki qator ham ko‘rsatiladi.",
                examples=[OPENING_EXAMPLE],
            ),
            chapter(
                "PGN — yurishlar hikoyasi",
                "PGN partiya haqidagi sarlavhalar va yurishlarni birga saqlaydi. White va Black o‘yinchilarni, Result natijani ko‘rsatadi. 1-0 oq g‘alabasi, 0-1 qora g‘alabasi, 1/2-1/2 durang, * esa ko‘rsatilmagan yoki tugallanmagan natijadir.\n\nTahlil sahifasiga PGN matnini joylang yoki fayl tanlang. Boshiga qaytib yurishlarni bittadan ko‘ring. Raqib javobidan oldin o‘zingiz nomzod aytsangiz, partiya yozuvi passiv tomoshadan faol mashqqa aylanadi.",
            ),
            chapter(
                "FEN — ayni vaziyatning surati",
                "FEN bitta pozitsiyani saqlaydi: donalar, yurish navbati, rokirovka va yo‘lakay olish huquqi hamda hisoblagichlar. U oldingi barcha yurishlarni o‘z ichiga olmaydi. Bir xil dona joylashuvi turli navbat yoki rokirovka huquqi bilan boshqa vaziyat bo‘lishi mumkin.\n\nFaqat qiziq vaziyatni ulashmoqchi bo‘lsangiz, tahlildagi pozitsiya havolasini nusxalang. Butun partiyani keyin o‘rganish uchun esa PGN yuklab oling. Ko‘rsatilayotgan yurish raqami bilan fayldagi to‘liq davomni farqlashni ham odat qiling.",
                check=question(
                    "Butun partiya yurishlarini do‘stingizga yuborish uchun qaysi formatni tanlaysiz?",
                    ["Faqat FEN", "PGN", "Faqat oxirgi yurish nomi"],
                    1,
                    "PGN yurishlar ketma-ketligini saqlaydi. FEN esa bitta vaziyatni, shu jumladan navbat va maxsus huquqlarni tasvirlaydi.",
                ),
            ),
        ],
        "takeaways": [
            "Katak nomi doska aylansa ham o‘zgarmaydi.",
            "N — ot, B — fil; + shax, # mot.",
            "PGN partiya uchun, FEN bitta pozitsiya uchun.",
        ],
        "links": [
            {"title": "Yozuvni tahlil doskasida ochish", "to": "/analysis", "icon": "Focus"},
            {"title": "Doska va rux darsi", "to": "/learn/doska-va-rux", "icon": "GraduationCap"},
        ],
    },
    {
        "slug": "taktik-naqshlar",
        "title": "Sanchqi, bog‘lash va ochilgan hujum",
        "summary": "Taktik usulni taning, javobni hisoblang va g‘oyani mavzuli masala’da mustahkamlang.",
        "category": "Taktika",
        "icon": "Zap",
        "color": "#ead1a9",
        "minutes": 8,
        "sections": [
            chapter(
                "Birinchi belgi: bir vaqtning o‘zida ikki nishon",
                "Sanchqida bitta dona ikki yoki undan ortiq nishonga hujum qiladi. Bu faqat otga tegishli emas: piyoda, fil, rux va farzin ham ikki nishonni birlashtirishi mumkin. Shohga shax kelgan sanchqida raqib avval shohini qutqarishi kerak.\n\nHar ikki hujumni ko‘rsatgach hisobni to‘xtatmang. Hujumchi olinmayaptimi? Raqib shax bilan javob bera oladimi? Ikkinchi nishonni olgach qaytarib olinmaysizmi? Usul nomi taxmin beradi, aniq variant esa natijani tasdiqlaydi.",
                examples=[FORK_EXAMPLE],
            ),
            chapter(
                "Bir chiziqdagi uch dona",
                "Bog‘lashda fil, rux yoki farzinning chizig‘ida oldingi dona orqadagi nishonni to‘sib turadi. Orqada shoh bo‘lsa, yo‘lni ochadigan yurish noqonuniy. Orqada farzin yoki rux bo‘lsa, oldingi dona yurishi qonuniy bo‘lishi mumkin, lekin material yo‘qotadi.\n\nSkewer usulida shu tartib o‘zgaradi: qimmat nishon oldinda turadi va chekinganda orqadagi dona ochiladi. Ikkalasida ham chiziqni boshidan oxirigacha kuzatish yordam beradi; faqat hujum ostidagi birinchi donaga qaramang.",
                examples=[PIN_EXAMPLE],
            ),
            chapter(
                "Oldingi donaning yurishi orqadagini uyg‘otadi",
                "Ochilgan hujumda o‘z donangiz fil yoki rux yo‘lidan chiqadi. Kuchli davomda yo‘l ochgan dona ham tahdid yaratadi. Shunda raqib ikki vazifani bir yurishda bajarishga majbur bo‘ladi.\n\nOchilgan shaxda aynan orqadagi dona shax beradi. Qo‘sh shaxda esa oldingi va orqadagi dona ikkalasi shohga hujum qiladi. Bunday vaziyatda bitta chiziqni to‘sish yetmaydi: shoh xavfsiz katakka yurishi kerak. Avval har ikki hujum qayerdan kelayotganini ayting.",
            ),
            chapter(
                "Naqshdan mustaqil hisobga",
                "Bir mashg‘ulotda bitta mavzu bilan ishlang. Avval misolni doskada qayta ko‘ring, keyin yechimga qaramay raqibning boshqa javobini toping. Shundan so‘ng shu mavzudan uch-beshta masala tanlang.\n\nXato bo‘lsa, «sanchqini bilmas ekanman» deyish bilan cheklanmang. Otning yurishini ko‘rmadingizmi, raqibning shaxini o‘tkazdingizmi yoki oxirgi qaytarib olishni hisoblamadingizmi? Sabab aniq bo‘lsa, keyingi mashq ham aniq bo‘ladi.",
                check=question(
                    "Bog‘langan dona orqasida farzin turibdi. U albatta yura olmaydimi?",
                    [
                        "Har qanday bog‘langan dona uchun yurish noqonuniy",
                        "Faqat ot bo‘lsa yura olmaydi",
                        "O‘z shohini shaxda qoldirmasa, yurishi qonuniy bo‘lishi mumkin",
                    ],
                    2,
                    "Farzinga nisbiy bog‘lash ko‘pincha materialni yo‘qotish xavfidir. Shohga mutlaq bog‘lashda esa chiziqni ochib o‘z shohini shaxda qoldirish mumkin emas.",
                ),
                source=LICHESS_PRACTICE,
            ),
        ],
        "takeaways": [
            "Naqshni ko‘rgach raqibning kuchli javobini hisoblang.",
            "Bog‘lash va skewer usulida donalar tartibiga qarang.",
            "Xato sababiga mos bitta mavzuni takrorlang.",
        ],
        "links": [
            {
                "title": "Sanchqi vaziyatlarini yechish",
                "to": "/puzzles?mode=practice&theme=fork",
                "icon": "Target",
            },
            {
                "title": "Bog‘lash mavzusini mashq qilish",
                "to": "/puzzles?mode=practice&theme=pin",
                "icon": "Shield",
            },
        ],
    },
    {
        "slug": "piyoda-tuzilmalari",
        "title": "Piyoda tuzilmalari: zanjir va zaifliklar",
        "summary": "Zanjir, izolyatsiyalangan piyoda, ochiq ustun va markaziy zarbani o‘zaro bog‘lang.",
        "category": "Debyut",
        "icon": "Layers",
        "color": "#bed8cb",
        "minutes": 7,
        "sections": [
            chapter(
                "Piyoda qaytmaydi, reja esa unga moslashadi",
                "Piyoda yurishi yangi yo‘l ochishi bilan birga oldin himoyalangan katakni ham bo‘shatadi. Shuning uchun tuzilmani faqat piyodalar soni bilan baholamang. Qaysi filning yo‘li ochildi, qaysi ustun ruxga qulay bo‘ldi va qaysi katakka raqib ot kela oladi?\n\nAvval markazdagi ikki tomonga qarang. Markaz yopiq bo‘lsa donalarni manevr qilishga ko‘proq vaqt topilishi mumkin. Markaz ochilsa rivojlanish va shoh xavfsizligiga qayting. Bu kuzatuvlar aniq taktik tekshiruvning o‘rnini bosmaydi.",
            ),
            chapter(
                "Zanjir va tayanchni ajrating",
                "Piyoda zanjirida piyodalar bir-birini diagonal bo‘ylab himoya qiladi. Zanjirning tagi boshqa piyoda bilan himoyalanmayotgan bo‘lishi mumkin; raqib ko‘pincha shu nuqtaga bosim izlaydi. Lekin har safar zanjir tagiga hujum qilish majburiy emas.\n\nMasalan, oq piyodalar c3, d4 va e5 da bo‘lsa, c3 piyodasi d4 ni, d4 esa e5 ni himoyalaydi. Qora ...c5 bilan d4 ga zarba berishni o‘ylashi mumkin. Oq javobida almashtirish, mustahkamlash yoki faol qarshi o‘yinni solishtiradi.",
            ),
            chapter(
                "Izolyatsiyalangan piyoda: nishon va imkoniyat",
                "Qo‘shni ustunlarda o‘z piyodasi bo‘lmagan piyoda izolyatsiyalangan deyiladi. Uni boshqa piyoda bilan himoyalab bo‘lmaydi. Ustunlar ochilishi va yonidagi kataklardan dona foydalanishi esa faol o‘yin imkonini berishi mumkin.\n\nQuyidagi almashuvdan keyin oqning d4 piyodasi izolyatsiyalanadi. «Bu piyoda yomon» deb bahoni darhol tugatmang. Donalar qanchalik faol, d5 katagiga kim joylashadi va oq d4–d5 zarbasini tayyorlay oladimi, tekshiring.",
                examples=[
                    example(
                        "Almashuvdan keyingi d4 piyodasi",
                        chess.STARTING_FEN,
                        "d4 d5 c4 e6 Nc3 Nf6 Nf3 c5 e3 Nc6 Bd3 cxd4 exd4 dxc4 Bxc4",
                        "Yakunida oqning c va e ustunlarida o‘z piyodasi qolmagan. d4 piyodasi izolyatsiyalangan; uning dinamik imkoniyati dona faolligiga bog‘liq.",
                    )
                ],
            ),
            chapter(
                "Tuzilmadan bitta reja chiqaring",
                "Ochiq ustunda ikki tomonning ham piyodasi yo‘q; yarim ochiq ustunda faqat sizning piyodangiz yo‘q. Ruxni foydali ustunga qo‘yishdan oldin kirish katagini va raqibning almashuv imkonini ko‘ring. Ustun egallangani avtomatik ustunlik emas.\n\nO‘z partiyangizdan bitta vaziyat tanlang. Piyoda zaifligi, foydali ustun va ehtimoliy piyoda zarbasini bittadan belgilang. Keyin eng passiv donangizni shu rejalardan biriga bog‘lang. Bir vaqtning o‘zida barcha rejani bajarishga urinmang.",
                check=question(
                    "Oqning d4 piyodasi bor, c va e ustunlarida oq piyoda yo‘q. Bu nimani bildiradi?",
                    ["d4 piyodasi izolyatsiyalangan", "Oq darhol yutqazgan", "d4 piyodasi o‘tkinchi"],
                    0,
                    "Qo‘shni ustunlarda o‘z piyodasi bo‘lmagani uni izolyatsiyalaydi. O‘tkinchilik esa oldinda va qo‘shni ustunlarda raqib piyodalari bor-yo‘qligiga bog‘liq.",
                ),
            ),
        ],
        "takeaways": [
            "Piyoda yurishi ochgan yo‘l va zaiflashtirgan katakni birga ko‘ring.",
            "Tuzilmani dona faolligi bilan baholang.",
            "Bitta ustun, bitta zarba, bitta bajariladigan reja tanlang.",
        ],
        "links": [
            {
                "title": "Markaz uchun kurash darsi",
                "to": "/learn/markaz-uchun-kurash",
                "icon": "GraduationCap",
            },
            {"title": "Debyut tamoyillarini o‘qish", "to": "/guides/debyutni-tushunish", "icon": "Compass"},
        ],
    },
    {
        "slug": "shoh-va-piyoda",
        "title": "Shoh va piyoda: navbat, oppozitsiya, poyga",
        "summary": "Zaxira temp va kvadrat qoidasini ikki yurish navbatida doskada tekshiring.",
        "category": "Endshpil",
        "icon": "Flag",
        "color": "#d3c8e3",
        "minutes": 8,
        "sections": [
            chapter(
                "Shoh endi faol dona",
                "Farzin va ko‘p donalar almashgach, shohni uzoqda qoldirish piyodani himoyasiz qilishi mumkin. Avval raqibning shax va olish imkonini tekshiring, keyin shohni markaz yoki muhim piyodaga olib boradigan yo‘l tanlang.\n\nEng qisqa geometrik yo‘l har doim xavfsiz emas. Shoh raqib shohi nazoratidagi katakka kira olmaydi. Shu sabab ikki shoh orasida masofa va navbatni birga hisoblang. Donalar kamaygani hisoblashni keraksiz qilmaydi; aksincha, bitta tempning ahamiyati oshadi.",
            ),
            chapter(
                "Oppozitsiya va zaxira temp",
                "Ikki shoh bir chiziqda orada bitta katak bilan turganda, yurish navbati kirish yo‘lini belgilaydi. Chekinishga majbur bo‘lgan tomon raqib shohiga yon tomondan o‘tish imkonini berishi mumkin. Buni o‘zingiz ikki rangda sinab ko‘ring.\n\nZaxira piyoda yurishi shohlarni ko‘chirmasdan navbatni almashtiradi. Biroq bu har vaziyatda yutuq bermaydi: piyodaning ustuni, shohlarning joyi va raqibning qarshi piyodasi ham muhim. Pozitsiya hukmini usul nomidan emas, aniq davomdan chiqaring.",
                examples=[TEMPO_EXAMPLE],
            ),
            chapter(
                "Kvadrat qoidasi va kim yurishi",
                "To‘siqsiz oldinga ketayotgan piyodaga raqib shohi yetishini taxmin qilish uchun uning aylanish katagigacha masofani ko‘ring. Bu sodda geometrik qoida yo‘l ochiq bo‘lgan vaziyatda foydali; shax, to‘siq va boshqa piyodalarni alohida hisoblash kerak.\n\nQuyidagi ikkita misolda donalar bir xil, faqat navbat boshqa. Oq boshlasa piyoda aylanadi, qora boshlasa shoh uni tutadi. Hisoblagichni emas, yurish navbatini o‘zgartirishning o‘zi nega davomni almashtirganini ayting.",
                examples=[
                    example(
                        "Oq boshlaydi: piyoda yetib boradi",
                        "7k/8/8/4P3/8/8/8/K7 w - - 0 1",
                        "e6 Kg7 e7 Kf7 e8=Q+",
                        "Oq birinchi tempdan foydalanadi. Yangi farzin shax beradi; bu davomda piyoda to‘xtatilmadi.",
                    ),
                    example(
                        "Qora boshlaydi: shoh tutadi",
                        "7k/8/8/4P3/8/8/8/K7 b - - 0 1",
                        "Kg7 e6 Kf6 e7 Kxe7",
                        "Qora birinchi yurishda yaqinlashib oladi va e7 da piyodani tutadi. Yakunda faqat ikki shoh qoladi.",
                    ),
                ],
            ),
            chapter(
                "Pozitsiyani o‘zingiz o‘zgartiring",
                "Misolni ko‘rgach, uni faqat qayta bosib chiqish bilan cheklanmang. Piyodani bitta qator orqaga yoki shohni bitta ustun yon tomonga surib, taxminingizni ayting. Keyin tahlil doskasida qonuniy davomlarni tekshiring.\n\nPiyoda endshpiliga almashuvdan oldin yakuniy pozitsiyani oldindan tasavvur qiling. Qaysi shoh faolroq va birinchi kim yuradi? Agar bu savolga javob yo‘q bo‘lsa, «piyodam ko‘p» degan sababning o‘zi almashuvga yetarli bo‘lmasligi mumkin.",
                check=question(
                    "Bir xil piyoda poygasida qaysi ma’lumotni albatta tekshirasiz?",
                    [
                        "Faqat piyodaning rangini",
                        "Doska qaysi tomonga aylantirilganini",
                        "Kimning yurish navbati ekanini",
                    ],
                    2,
                    "Navbatdagi bir temp shoh piyodani tutishi yoki piyoda aylanishi o‘rtasidagi farq bo‘lishi mumkin. Doskaning ko‘rinishi bu huquqni o‘zgartirmaydi.",
                ),
            ),
        ],
        "takeaways": [
            "Shohning xavfsiz, faol yo‘lini qidiring.",
            "Oppozitsiyani navbat va zaxira temp bilan birga ko‘ring.",
            "Piyoda poygasini ikki tomon yurishi bilan tekshiring.",
        ],
        "links": [
            {"title": "Endshpil masalalari", "to": "/puzzles?mode=practice&theme=endgame", "icon": "Target"},
            {"title": "Oppozitsiya darsi", "to": "/learn/oppozitsiya", "icon": "GraduationCap"},
        ],
    },
    {
        "slug": "ruxli-endshpil",
        "title": "Ruxli endshpil: faollik va himoya",
        "summary": "Ruxning ochiq yo‘li, shohni kesish va o‘tkinchi piyodani qo‘llash uchun amaliy reja.",
        "category": "Endshpil",
        "icon": "Grid2X2",
        "color": "#c0d3df",
        "minutes": 7,
        "sections": [
            chapter(
                "Faol ruxning vazifasini ayting",
                "Rux faolligi faqat ko‘p katakka yura olish emas. U raqib shohini kesishi, piyodalarga yon tomondan hujum qilishi yoki o‘z o‘tkinchi piyodasini qo‘llab-quvvatlashi mumkin. Bir yurish bilan qaysi vazifa yaxshilanayotganini ayting.\n\nPassiv rux bir piyodani doimiy himoya qilib qolsa, raqib shohi boshqa qanotga kirishi mumkin. Lekin faollik deb himoyadagi piyodani hisoblamasdan berib yubormang. Har bir faol yurishdan oldin raqibning shaxlari va bepul olishlarini tekshiring.",
            ),
            chapter(
                "Yettinchi qator — maqsad, sehrli katak emas",
                "Oq ruxning yettinchi qatorga kirishi ko‘pincha piyodalarga yon tomondan hujum va qora shohni oxirgi qatorda cheklash imkonini beradi. Qora uchun mos yo‘nalish ikkinchi qatordir. Qaysi piyodaga hujum borligini aniq ko‘rsata olmasangiz, shunchaki qatorning nomi yetarli emas.\n\nMisoldagi Ra7 ruxni faol qatorga olib chiqadi. Raqib ruxining qarshi shaxlari va shohning chiqish yo‘lini ham ko‘ring. Bu boshlang‘ich o‘quv vaziyati uchun reja misoli; ko‘rsatilgan yurish barcha ruxli endshpillarda yagona to‘g‘ri javob emas.",
                examples=[
                    example(
                        "Ruxga ochiq yo‘l",
                        "7k/8/6rp/4P3/8/8/5K2/R7 w - - 0 1",
                        "Ra7 Kg8",
                        "Rux a ustunidan yettinchi qatorga chiqadi. Endi e5 piyodasi, qora shoh va g6 ruxning qarshi imkoniyatlarini birga baholang.",
                    )
                ],
            ),
            chapter(
                "O‘tkinchi piyoda va shohni kesish",
                "Ruxni o‘tkinchi piyoda ortiga qo‘yish ko‘p vaziyatlarda piyoda oldinga yurgan sari ruxga ochiq yo‘l qoldiradi. Ammo aniq shax, aylanish tahdidi yoki raqibning faol qarshi o‘yini bu odatiy yo‘riqni o‘zgartirishi mumkin.\n\nShohni qator yoki ustun bilan kesib qo‘yganingizda raqib shohi yordamga kechikadi. O‘z shohingizni yaqinlashtirish uchun xavfsiz vaqt toping. Rux yolg‘iz hamma ishni bajarmaydi: shoh, rux va piyodaning vazifasi bir reja bo‘lsin.",
            ),
            chapter(
                "Murakkab nazariyadan oldin amaliy poydevor",
                "Avval rux va shoh bilan motni mustaqil qo‘ya oling. Keyin ruxning faol va passiv joylashuvini o‘z partiyangizdan solishtiring. Nazariy nomni bilish foydali, lekin o‘sha pozitsiyaning shartlarini bilmasdan nomga suyanmang.\n\nBir vaziyatni ikki rangda o‘ynang: hujumda piyodani oldinga olib boring, himoyada ruxni faol tutib shax masofasini izlang. Mashq oxirida qaysi yurish ruxni majburiy himoyaga bog‘lab qo‘yganini yoki raqib shohini ozod qilganini belgilang.",
                check=question(
                    "Ruxingiz faol bo‘lsin deyishdan oldin qaysi savol foydaliroq?",
                    [
                        "Rux aniq qaysi vazifani bajaryapti?",
                        "Rux doimo eng chetki ustunda turibdimi?",
                        "Rux har yurishda shax beryaptimi?",
                    ],
                    0,
                    "Faollik vazifaga bog‘liq: shohni kesish, piyodaga bosim yoki o‘tkinchini qo‘llash. Uzluksiz shax berishning o‘zi yutuq rejasi emas.",
                ),
                source=LICHESS_PRACTICE,
            ),
        ],
        "takeaways": [
            "Ruxingizning aniq vazifasini ayting.",
            "Shohni kesish bilan o‘z shohingizni faollashtirishni bog‘lang.",
            "Umumiy tamoyilni raqibning shaxlari bilan tekshiring.",
        ],
        "links": [
            {"title": "Rux bilan mot darsi", "to": "/learn/rux-bilan-mot", "icon": "GraduationCap"},
            {"title": "Endshpil missiyasini o‘ynash", "to": "/games", "icon": "Flag"},
        ],
    },
    {
        "slug": "mot-pat-durang",
        "title": "Mot, pat va durang qoidalari",
        "summary": "Bir farzin yurishi natijani o‘zgartiradi. Takrorlanish va 50 yurish da’vosini ham ajrating.",
        "category": "Qoidalar",
        "icon": "Shield",
        "color": "#e3d5c0",
        "minutes": 7,
        "sections": [
            chapter(
                "Yakun oldidan ikkita savol",
                "Avval navbatdagi tomonning shohi hujum ostidami, deb so‘rang. Keyin uning hech bo‘lmaganda bitta qonuniy yurishi bormi, tekshiring. Shu ikkita savol mot bilan patni farqlash uchun kerak. Material soni bu tekshiruvni almashtirmaydi.\n\nQonuniy yurish deganda faqat shohning qochishi nazarda tutilmaydi. Boshqa dona hujumchini olishi yoki chiziqni to‘sishi mumkin. Doskadagi barcha imkoniyatlar tugagandagina yakun haqida hukm qiling. Raqibning bitta yurishini unutish butun hisobni o‘zgartiradi.",
            ),
            chapter(
                "Bir vaziyat, ikki xil farzin yurishi",
                "Ikki misolning boshlanishi bir xil. Birida farzin himoyalangan katakka borib mot beradi; boshqasida barcha qochish kataklari yopiladi-yu, shax berilmaydi. Yakuniy kataklarni ko‘rib, natijani o‘zingiz ayting.\n\nFarzin bilan yutayotganingizda raqib shohini keragidan ortiq siqishdan ehtiyot bo‘ling. O‘z shohingizni yordamga olib kelish uchun raqibga yurish qoldirish ba’zan eng sodda yo‘l. «Yana bir katakni yopaman» degan niyatdan oldin patni tekshiring.",
                examples=[MATE_EXAMPLE, STALEMATE_EXAMPLE],
            ),
            chapter(
                "Takrorlanish va yurish hisobi",
                "Bir xil pozitsiya uchinchi marta kelganda yoki har tomon 50 tadan yurishda piyoda yurmagan va dona olinmagan bo‘lsa, tegishli shartlar bilan durang da’vosi mumkin. Takrorlanishda navbat, rokirovka va yo‘lakay olish imkoniyati ham hisobga olinadi. Besh takrorlanish yoki shu shartdagi 75 yurish avtomatik durang; oxirgi yurishdagi mot ustun turadi.\n\nRokirovka’dagi partiyada durangni talab qilish amali ochilsa, uni doska holatiga qarab ishlating. Tashqi jonli turnirda esa hakamga murojaat qilish tartibini o‘sha musobaqa qoidalaridan tekshiring.",
                source=FIDE_RULES,
            ),
            chapter(
                "Durangni amalda tekshirish",
                "Misoldagi har farzin yurishidan keyin javobni aytishdan oldin qora shoh kataklarini qo‘lda sanang. So‘ng misolni tahlilda ochib shohni boshqa katakka qo‘ying. Xuddi shu farzin yurishi endi ham motmi yoki qochish paydo bo‘ldimi?\n\nO‘z partiyangizda yutuq ko‘ringan almashuvni tahlil qilayotganda oxirida faqat materialni sanamang. Qolgan donalar bilan motga umuman yetishish mumkinmi va navbatdagi tomon qonuniy yurishga egami, deb tekshiring. Bu odat ustunlikni ehtiyotkorlik bilan yakunlashga yordam beradi.",
                check=question(
                    "Raqib shohi shax ostida emas, navbat unda, lekin birorta qonuniy yurishi yo‘q. Natija nima?",
                    ["Mot: g‘alaba", "Pat: durang", "Raqib bir yurish o‘tkazib yuboradi"],
                    1,
                    "Bu pat. Mot bo‘lishi uchun shoh shax ostida ham bo‘lishi kerak. Shaxmatda navbatni shunchaki o‘tkazib yuborish mumkin emas.",
                ),
            ),
        ],
        "takeaways": [
            "Shax bormi va qonuniy javob bormi — alohida tekshiring.",
            "Farzin bilan siqayotganda patni unutmang.",
            "Durang da’vosi bilan avtomatik yakunni farqlang.",
        ],
        "links": [
            {
                "title": "Bir yurishdagi mot masalalari",
                "to": "/puzzles?mode=practice&theme=mateIn1",
                "icon": "Target",
            },
            {"title": "Patdan saqlanish darsi", "to": "/learn/patdan-saqlanish", "icon": "GraduationCap"},
        ],
    },
]
