"""Original Uzbek teaching text and composed exercises, authored for Rokirovka.

No text or exercise collection is copied from a commercial book. Sources are
further reading, not claims that these positions occurred in historical games.
"""

import chess

from .study_data import LESSON_NOTES

START = chess.STARTING_FEN
ROOK = "7k/8/8/8/8/8/4K3/R7 w - - 0 1"
BISHOP = "7k/8/8/8/8/8/8/2B1K3 w - - 0 1"
KNIGHT = "7k/8/8/8/8/5N2/8/4K3 w - - 0 1"
MATE = "7k/8/5KQ1/8/8/8/8/8 w - - 0 1"
CHECK = "4r2k/8/8/8/8/8/8/4K3 w - - 0 1"
CASTLE = "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1"
FORK = "8/3q3k/8/8/4N3/8/8/4K3 w - - 0 1"
PIN = "4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1"
SKEWER = "q7/k7/8/8/8/8/4K3/7R w - - 0 1"
DISCOVER = "4k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1"
DOUBLE = "4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1"
PROMOTE = "7k/P7/8/8/8/8/8/4K3 w - - 0 1"
OPPOSITION = "8/8/4k3/8/8/4K3/4P3/8 w - - 0 1"
ROOKMATE = "7k/5K2/8/8/8/8/8/R7 w - - 0 1"


def exercise(fen, prompt, san, explanation, hint, rule="move"):
    board = chess.Board(fen)
    if not board.is_valid():
        raise ValueError(f"Invalid composed position: {fen}")
    moves = [board.parse_san(m).uci() for m in san.split("|")]
    return {
        "fen": fen,
        "prompt": prompt,
        "moves": moves,
        "explanation": explanation,
        "hint": hint,
        "rule": rule,
    }


def opening(moves):
    board = chess.Board()
    for san in moves.split():
        board.push_san(san)
    return board.fen()


STAGES = [
    (
        "poydevor",
        "Qoidalar va donalar",
        "Birinchi yurishdan birinchi motgacha",
        "Doska, donalar va qoidalarni haqiqiy vaziyatlarda o‘rganing. Har dars kichik amaliy mashq bilan tugaydi.",
        "Crown",
        "#b9de8c",
        ["Donalarni to‘g‘ri yurgizish", "Shax va motni farqlash", "Maxsus yurishlarni bajarish"],
    ),
    (
        "xavfsizlik",
        "Dona xavfsizligi",
        "Tahdidni ko‘ring, donalarni asrang",
        "Yurishdan oldin raqib tahdidini ko‘rish, himoyani sanash va oddiy xatolardan qochish odatini hosil qiling.",
        "Shield",
        "#a9cce8",
        ["Himoyasiz donani topish", "Olish va himoyani hisoblash", "Shohni xavfdan chiqarish"],
    ),
    (
        "taktika",
        "Taktik usullar",
        "Ko‘rinmayotgan yurishni toping",
        "Qo‘sh hujum, bog‘lash va ochilgan hujumni pozitsiyada tanishni mashq qiling. Har yechimda raqib javobini ham tekshiring.",
        "Zap",
        "#edc58b",
        ["Taktik usullarni tanish", "Majburiy javoblarni hisoblash", "Ikki tahdidni birlashtirish"],
    ),
    (
        "endshpil",
        "Asosiy endshpillar",
        "Kam dona, aniq hisob",
        "Shohning faolligi, piyoda poygasi va asosiy mot usullarini o‘rganing. Pat xavfini doimo hisobga oling.",
        "Flag",
        "#c5b5e3",
        ["Asosiy motlarni qo‘yish", "Oppozitsiyadan foydalanish", "Piyodani xavfsiz aylantirish"],
    ),
    (
        "debyut",
        "Debyut tamoyillari",
        "Markaz, rivojlanish va xavfsizlik",
        "Yurishlarni maqsadi bilan o‘rganing: markazni egallash, donalarni chiqarish va shohni xavfsiz joyga olib o‘tish.",
        "Compass",
        "#91cfc2",
        ["Markazga ta’sir qilish", "Donalarni uyg‘un rivojlantirish", "Sodda reja tanlash"],
    ),
    (
        "amaliyot",
        "Hisoblash va tahlil",
        "Fikrlash, hisoblash va tahlil",
        "Nomzod yurishlardan ongli tanlovga, partiya yakunidan keyingi mashg‘ulotgacha. Shaxsiy xatolaringizni rivojlanish manbaiga aylantiring.",
        "Activity",
        "#e8adbc",
        ["Nomzod yurishlarni solishtirish", "Raqib javobini tekshirish", "Partiyadan amaliy xulosa olish"],
    ),
]


def build_lessons():
    entries = [
        (
            "doska-va-rux",
            0,
            "64 katak va birinchi yurish",
            "Doska koordinatalari va ruxning to‘g‘ri chiziqli harakati.",
            [
                "Doska sakkiz ustun va sakkiz qatordan iborat. Oq donalar tomondan qaraganda o‘ng pastki katak h1 bo‘lib, u och rangda turadi. Ustunlar a dan h gacha, qatorlar 1 dan 8 gacha belgilanadi. a1 va h8 bir xil rangdagi kataklardir.",
                "Rux ustun yoki qator bo‘ylab istalgan masofaga yuradi. U boshqa donaning ustidan sakray olmaydi. Yo‘lda raqib donasi tursa, shu katakka borib uni oladi va o‘sha yurish shu yerda tugaydi.",
                "Koordinatani topishda avval ustunni, keyin qatorni ayting. Ruxni yurgizishdan oldin butun yo‘l ochiqligini ko‘ring. Maqsadli katakni tanlang, keyin boshlang‘ich katak bilan bir chiziqda ekanini tekshiring.",
            ],
            [
                exercise(
                    ROOK,
                    "Oq ruxni a4 katagiga olib boring.",
                    "Ra4",
                    "a1 va a4 bitta ustunda. Oradagi a2 va a3 bo‘sh, shuning uchun yurish qonuniy.",
                    "a ustuni bo‘ylab uch katak yuqoriga qarang.",
                )
            ],
        ),
        (
            "fil-va-diagonal",
            0,
            "Filning rangli yo‘llari",
            "Diagonallarni ko‘rish va filning imkoniyatini tushunish.",
            [
                "Fil diagonal bo‘ylab yuradi. Har diagonal qadamda ustun ham, qator ham bittaga o‘zgaradi. Shu sabab fil butun partiya davomida boshlang‘ich katagining rangini saqlaydi.",
                "Fil uzoqdan kuchli, lekin uning yo‘lini o‘z piyodalari ham to‘sishi mumkin. Filni rivojlantirishda faqat bitta manzilga emas, keyin qaysi diagonal ochilishiga ham qarang.",
                "c1 dan h6 gacha bo‘lgan yo‘l d2, e3, f4 va g5 dan o‘tadi. Birgina band katak ham undan keyingi barcha kataklarni hozircha yopadi. Mashqda shu uzun diagonalni toping.",
            ],
            [
                exercise(
                    BISHOP,
                    "Filni c1 dan h6 ga yurgizing.",
                    "Bh6",
                    "c1–d2–e3–f4–g5–h6 diagonali to‘liq ochiq. Fil h6 ga qonuniy bordi.",
                    "Ustun va qator bir xil miqdorda o‘zgaradigan yo‘lni tanlang.",
                )
            ],
        ),
        (
            "otning-yurishi",
            0,
            "Ot, farzin va shoh",
            "Otning maxsus yurishi, farzin kuchi va shohning xavfsiz qadami.",
            [
                "Ot bir yo‘nalishda ikki, unga perpendikulyar yo‘nalishda bir katak siljiydi. Buni 2+1 shakli deb eslab qolish oson. Ot har yurishda katak rangini almashtiradi.",
                "Ot boshqa donalar ustidan sakray oladi. Faqat boradigan katakda o‘z donangiz bo‘lmasin. Markazdagi ot odatda chetdagi otga qaraganda ko‘proq katakka hujum qiladi.",
                "Farzin rux va filning imkoniyatlarini birlashtiradi: ustun, qator yoki diagonal bo‘ylab yuradi, lekin dona ustidan sakramaydi. Shoh ham shu yo‘nalishlarda yuradi, ammo faqat bitta katakka va faqat xavfsiz joyga. Ikki shoh yonma-yon tura olmaydi: har biri qo‘shni kataklarga hujum qiladi. Mashqlarda ot, farzin va shohning yurishlarini alohida sinang.",
            ],
            [
                exercise(
                    KNIGHT,
                    "Otni f3 dan d4 ga yurgizing.",
                    "Nd4",
                    "Ikki ustun chapga va bir qator yuqoriga: f3–d4 otning qonuniy yurishi.",
                    "f3 dan chapga ikki, yuqoriga bir katak hisoblang.",
                ),
                exercise(
                    "7k/8/8/8/8/8/8/3QK3 w - - 0 1",
                    "Farzinni d1 dan d4 ga yurgizing.",
                    "Qd4+",
                    "Farzin rux kabi bir ustun bo‘ylab yurdi va d4–h8 diagonali orqali shax ham berdi.",
                    "Farzin ham to‘g‘ri, ham diagonal yo‘nalishda yura oladi.",
                ),
                exercise(
                    "7k/8/8/8/8/8/8/4K3 w - - 0 1",
                    "Shohni e1 dan d2 ga xavfsiz olib o‘ting.",
                    "Kd2",
                    "Shoh bitta diagonal katakka yurdi. d2 raqib shohi hujumi ostida emas.",
                    "Shoh istalgan yo‘nalishda faqat bir katakka yuradi.",
                ),
            ],
        ),
        (
            "piyoda-va-markaz",
            0,
            "Kichik piyodaning katta vazifasi",
            "Piyoda oldinga yuradi, diagonal oladi.",
            [
                "Oq piyoda qator raqamlari oshadigan tomonga, qora piyoda esa kamayadigan tomonga yuradi. Oddiy yurish bir katak oldinga. O‘z boshlang‘ich joyidan birinchi yurishda, yo‘li ochiq bo‘lsa, ikki katak ham yurishi mumkin.",
                "Piyoda oldidagi donani ola olmaydi. U faqat oldingi diagonalidagi raqib donasini oladi. Piyoda orqaga qaytmagani uchun uning yurishi pozitsiya tuzilmasini uzoq muddatga o‘zgartiradi.",
                "e2–e4 oqning markaziy yurishlaridan biri: piyoda markazga joylashadi va fil bilan farzin uchun yo‘l ochadi. Mashqda yo‘lning e3 va e4 kataklari ochiqligini tekshiring.",
            ],
            [
                exercise(
                    START,
                    "e ustunidagi piyodani ikki katak oldinga suring.",
                    "e4",
                    "Piyoda e2 dagi boshlang‘ich joyidan e4 ga yurdi. e3 ham, e4 ham bo‘sh.",
                    "Oq shoh oldidagi piyodani tanlang.",
                )
            ],
        ),
        (
            "shoh-mot-va-maxsus-yurish",
            0,
            "Shoh xavfsizligi va rokirovka",
            "Shax, mot, pat va maxsus yurishlar.",
            [
                "Shoh raqib donasi hujumi ostida bo‘lsa, bu shax deyiladi. Javobda shohni xavfsiz katakka yurgizish, hujumchi donani olish yoki chiziqli hujum yo‘lini to‘sish kerak. Shohni hujum ostida qoldiradigan yurish qonuniy emas.",
                "Motda shoh hujum ostida va undan qutuladigan yurish yo‘q. Patda esa yurish navbati kelgan tomonning qonuniy yurishi yo‘q, lekin shohi hujum ostida emas. Pat — durang. Raqibning oxirgi bo‘sh katagini yopishdan oldin shu farqni tekshiring.",
                "Qisqa rokirovkada oq shoh e1 dan g1 ga, rux h1 dan f1 ga o‘tadi. Shoh va rux avval yurmagan, oraliq bo‘sh bo‘lishi kerak. Shoh hujum ostida turgan, hujum ostidagi katakdan o‘tadigan yoki hujum ostiga boradigan rokirovka mumkin emas.",
            ],
            [
                exercise(
                    CASTLE,
                    "Oq bilan qisqa rokirovka qiling.",
                    "O-O",
                    "Shoh g1 ga, rux f1 ga o‘tdi. Yo‘l ochiq va shoh o‘tgan kataklar xavfsiz.",
                    "Shohni e1 dan g1 ga yurgizing.",
                ),
                exercise(
                    "7k/8/8/3pP3/8/8/8/4K3 w - d6 0 2",
                    "Qora piyoda hozirgina d7–d5 yurdi. Uni yo‘lakay oling.",
                    "exd6",
                    "e5 piyoda d6 ga o‘tib, d5 dagi piyodani oldi. En passant faqat raqib ikki katak surganidan keyingi darhol javobda mumkin.",
                    "e5 dan d6 ga diagonal yuring.",
                ),
            ],
        ),
        (
            "dona-qiymati",
            1,
            "Almashuvning hisob-kitobi",
            "Taxminiy qiymatni pozitsiya bilan birga baholang.",
            [
                "Dastlabki hisob uchun piyoda 1, ot va fil taxminan 3, rux 5, farzin 9 birlik deb olinadi. Shohga almashuv qiymati berilmaydi: uni saqlash o‘yinning asosiy shartidir.",
                "Bu sonlar qarorga yordam beradi, lekin o‘zi hukm emas. Faol dona, shohga hujum yoki piyodaning aylanishi oddiy hisobni o‘zgartirishi mumkin. Avval olinadigan dona himoyalanganmi, keyin raqib nimani olishini tekshiring.",
                "Bepul piyodani olishda ham ruxingiz yangi katakda hujum ostida qolmasin. Mashqda qora piyodani oling va javob sifatida uni qaytarib oladigan qora dona bor-yo‘qligiga qarang.",
            ],
            [
                exercise(
                    "7k/8/8/8/3p4/8/3R4/4K3 w - - 0 1",
                    "Himoyasiz qora piyodani oling.",
                    "Rxd4",
                    "Rux d4 dagi piyodani oldi. Qora shoh uni qaytarib ololmaydi; oq bir piyoda yutdi.",
                    "Rux bilan bir ustunda turgan raqib piyodasini toping.",
                )
            ],
        ),
        (
            "shohdan-qutulish",
            1,
            "Avval shohni qutqaring",
            "Shax ostidagi vaziyatda qonuniy javobni topish.",
            [
                "Raqib shax berganda avvalgi rejangiz vaqtincha to‘xtaydi. Endi faqat shaxni bartaraf qiladigan yurishlar ko‘rib chiqiladi. Boshqa joydagi foydali yurish ham shoh xavfda qolsa qonuniy bo‘lmaydi.",
                "Rux va fil kabi donalarning hujum yo‘lini boshqa dona bilan to‘sish mumkin. Otdan kelgan shaxni to‘sib bo‘lmaydi. Qo‘sh shaxda esa shohni yurgizish shart.",
                "Xavfsiz katakni tanlashda hujumchi ruxning butun ustunini ko‘ring. e ustunidan chiqish yetarli bo‘lishi mumkin, ammo boradigan yangi katak boshqa dona hujumida emasligini tekshirish zarur.",
            ],
            [
                exercise(
                    CHECK,
                    "Shohni e ustunidagi hujumdan qutqaring.",
                    "Kd2|Kf2|Kd1|Kf1",
                    "Shoh e ustunidan chiqdi. Yangi katak qora ruxning hujumi ostida emas.",
                    "e ustunida qoladigan yurishlar ruxdan qutqarmaydi.",
                )
            ],
        ),
        (
            "himoyani-sanash",
            1,
            "Kim nimani himoya qilyapti?",
            "Olganingizdan keyingi javobni oldindan ko‘rish.",
            [
                "Hujumchilar va himoyachilarni sanash oddiy almashuvni tushunishga yordam beradi. Lekin dona qiymatlari ham ahamiyatli: farzin bilan himoyalangan piyodani olish har doim ham foydali emas.",
                "Sanashni yurish navbati bilan bajaring: men olaman, raqib oladi, men yana olaman. Har olishdan keyin doskadagi ochilgan yo‘l va yangi himoyani qayta tekshiring. Bog‘langan dona har doim ham hisobdagi himoyani bajara olmaydi.",
                "Bu mashqda piyoda faqat raqib nishoni. Uni rux bilan olishdan oldin qora shohning masofasini tekshiring. Olishdan so‘ng ruxni qaytarib oladigan dona yo‘q.",
            ],
            [
                exercise(
                    "7k/8/8/8/4p3/8/4R3/6K1 w - - 0 1",
                    "Rux bilan himoyasiz e4 piyodasini oling.",
                    "Rxe4",
                    "e ustuni ochiq va e4 himoyasiz. Olishdan keyin rux xavfsiz qoldi.",
                    "Olishdan keyingi qora javobni ham tasavvur qiling.",
                )
            ],
        ),
        (
            "raqib-tahdidi",
            1,
            "Raqibning yurishi nimani o‘zgartirdi?",
            "Har javobdan oldin yangi tahdidni aniqlash.",
            [
                "Raqib yurishidan keyin darhol o‘z rejangizni davom ettirish odati ko‘p xatoga olib keladi. Avval yangi hujum, ochilgan chiziq va himoyasiz qolgan donani ko‘ring. Ayniqsa shohga, farzinga va ruxlarga tahdidni tekshiring.",
                "Savolni aniq qo‘ying: agar men hozir foydasiz kutish yurishi qilsam, raqib nima qiladi? Shu savol ko‘pincha yashirin tahdidni ochadi. Keyin tahdidga qarshi himoya, almashuv yoki kuchliroq majburlovchi yurishni solishtiring.",
                "Shoh allaqachon hujum ostida bo‘lsa, tahdidni keyinga surishning iloji yo‘q. Mashqda ruxning e ustunini ko‘rib, shohingiz uchun xavfsiz qo‘shni katak toping.",
            ],
            [
                exercise(
                    CHECK,
                    "Rux shax berdi. Xavfsiz javobni toping.",
                    "Kd1|Kf1|Kd2|Kf2",
                    "Shoh rux hujumidan chiqdi. Raqibning bevosita tahdidiga javob berildi.",
                    "Tahdid e ustuni bo‘ylab kelmoqda.",
                )
            ],
        ),
        (
            "xavfsiz-yurish-odatlari",
            1,
            "Yurishdan oldingi uch savol",
            "Shoshilinch yurishlarni kamaytiradigan odat.",
            [
                "Yurish qilishdan oldin uch narsani tekshiring: raqib qanday tahdid qilyapti, mening yurishimdan keyin qaysi dona himoyasiz qoladi, raqibning eng kuchli javobi nima? Boshida buni sekin bajaring; takrorlash bilan odatga aylanadi.",
                "Faqat hujumni ko‘rib, shoh xavfsizligini unutish oson. Shu sabab shax berish, olish va kuchli tahdidlar kabi majburlovchi yurishlardan boshlang. Keyin tinch rivojlantiruvchi yurishlarga o‘ting.",
                "Mashqda oqda darhol mot bor. Farzinni uzoqqa quvish o‘rniga, qora shohning uch qochish katagini va farzinni himoyalaydigan oq shohni tekshiring.",
            ],
            [
                exercise(
                    MATE,
                    "Xavfsiz va yakunlovchi yurishni toping: bir yurishda mot.",
                    "Qg7#",
                    "Farzin g7 dan shax berdi. Oq shoh farzinni himoya qiladi, qora shohning qochish katagi qolmadi.",
                    "Farzin qora shohga yaqinlashsin, lekin himoyasiz qolmasin.",
                    "mate",
                )
            ],
        ),
        (
            "qosh-hujum",
            2,
            "Bir yurish, ikki tahdid",
            "Ot sanchqisi orqali qo‘sh hujumni tanish.",
            [
                "Qo‘sh hujum bitta yurish bilan ikki muhim nishonga tahdid yaratadi. Raqib ko‘pincha ikkalasini bir vaqtda saqlay olmaydi. Shohga berilgan hujum ayniqsa kuchli, chunki unga darhol javob shart.",
                "Ot bilan sanchqi qilish qulay: uning hujum yo‘llarini chiziqli donalarnikidek to‘sib bo‘lmaydi. Biroq ot boradigan katak raqib donasi bilan olinmasligini tekshiring. Nishonlardan biri shoh, ikkinchisi qimmat dona bo‘lsa, yutuq ko‘pincha majburiy bo‘ladi.",
                "Mashqda e4 dagi otga f6 katagi kerak. f6 dan u h7 dagi shohga ham, d7 dagi farzinga ham hujum qiladi. Raqib avval shohini qutqaradi.",
            ],
            [
                exercise(
                    FORK,
                    "Ot bilan shoh va farzinga qo‘sh hujum qiling.",
                    "Nf6+",
                    "f6 dagi ot h7 shoh va d7 farzinga bir vaqtda hujum qildi. Shaxga javobdan keyin farzinni olish mumkin.",
                    "Otning f6 dan hujum qiladigan kataklarini sanang.",
                )
            ],
        ),
        (
            "boglash",
            2,
            "Dona nega yura olmaydi?",
            "Mutlaq bog‘lashni yaratish.",
            [
                "Bog‘lashda oldingi dona orqasidagi qimmat nishonni ochib yubormaslik uchun harakatini cheklaydi. Orqada shoh turgan bo‘lsa, uni hujum ostida qoldiradigan yurish umuman qonuniy emas. Bu mutlaq bog‘lashdir.",
                "Bog‘langan donaga qo‘shimcha hujum uyushtirish mumkin. Ammo bog‘lash abadiy emas: raqib shohini yurgizishi, hujumchi donani olishi yoki chiziqni boshqa dona bilan to‘sishi mumkin.",
                "Mashqda fil f1 dan b5 ga chiqadi. Hosil bo‘lgan b5–c6–d7–e8 diagonali bo‘ylab qora ot va shoh joylashgan. Ot ketishi bilan shoh ochiladi.",
            ],
            [
                exercise(
                    PIN,
                    "Qora otni shohiga bog‘lang.",
                    "Bb5",
                    "Fil b5 dan c6 otni e8 shohiga bog‘ladi. Otning shohni ochib yuboradigan yurishlari endi qonuniy emas.",
                    "Filni ot va shoh bilan bitta diagonalga qo‘ying.",
                )
            ],
        ),
        (
            "shish-hujum",
            2,
            "Oldingi nishon chekinsa",
            "Shoh orqali orqadagi donaga hujum.",
            [
                "Skewer usulida qimmat nishon oldinda, boshqa nishon esa uning ortida turadi. Oldingi nishon chekingach, orqadagisi olinadi. Bog‘lashda esa odatda arzonroq dona oldinda turadi.",
                "Shohga berilgan skewer kuchli majburiy vosita. Raqib shohini olib qochadi va chiziq ochiladi. Biroq orqadagi dona sizni olish, chiziqni to‘sish yoki qarshi shax berish imkoniga egaligini hisoblang.",
                "Mashqda a7 shohning ortida a8 farzin turibdi. Ruxni a ustuniga olib kelish shohni chekinishga majbur qiladi va farzin bilan bir chiziqqa qo‘yadi.",
            ],
            [
                exercise(
                    SKEWER,
                    "Rux bilan shoh va farzinni bitta hujum chizig‘iga oling.",
                    "Ra1+",
                    "Rux a1 dan a7 shohga shax berdi; a8 farzin shoh ortida qolgan. Bu skewer usulining tuzilishi.",
                    "a ustunidagi ikki qora nishonga qarang.",
                )
            ],
        ),
        (
            "ochilgan-hujum",
            2,
            "Yo‘lni ochadigan yurish",
            "Bitta dona yuradi, boshqasi hujum qiladi.",
            [
                "Ochilgan hujumda bir dona chiziqdan chekinib, orqasidagi donaning hujum yo‘lini ochadi. Yurgan dona o‘zi ham tahdid yaratsa, raqibga ikki vazifani bir vaqtda bajarish qiyinlashadi.",
                "Ochilgan shax — shu g‘oyaning majburiy ko‘rinishi: yo‘l ochilishi shohga hujum beradi. Oldinda turgan dona qayerga yurishini erkinroq tanlay oladi, chunki raqib avval shaxga javob beradi.",
                "Mashqda e4 fil e1 ruxning yo‘lini to‘sib turibdi. Fil f5 ga chekingach e ustuni ochiladi. Shu yurishda shax beruvchi dona fil emas, rux bo‘ladi.",
            ],
            [
                exercise(
                    DISCOVER,
                    "Filni yurgizib, rux orqali ochilgan shax bering.",
                    "Bf5+",
                    "Fil e ustunini bo‘shatdi; e1 rux endi e8 shohga hujum qilyapti.",
                    "Rux va qora shoh orasidagi filni chetga oling.",
                )
            ],
        ),
        (
            "ikki-shoh",
            2,
            "Qo‘sh shax",
            "Ikki hujum birlashganda javoblar torayadi.",
            [
                "Qo‘sh shaxda ikki dona bir vaqtning o‘zida raqib shohiga hujum qiladi. Bitta hujumchini olish yoki bitta hujum yo‘lini to‘sish ikkinchi shaxdan qutqarmaydi. Shohning o‘zi xavfsiz katakka chiqishi kerak bo‘ladi.",
                "Bunday vaziyatni topish uchun ochilgan hujum imkoniyatini qidiring. Oldingi dona chekinayotib o‘zi ham shax bera oladimi? Raqib shohining qochish kataklarini hisoblamasdan kombinatsiyani yakunlangan deb bilmang.",
                "Mashqda e2 fil b5 ga chiqadi. U b5–c6–d7–e8 diagonali bo‘ylab shax beradi va e1 ruxning e8 ga yo‘lini ham ochadi. Ikki hujum bir paytda ishlaydi.",
            ],
            [
                exercise(
                    DOUBLE,
                    "Fil bilan qo‘sh shax hosil qiling.",
                    "Bb5+",
                    "b5 fil ham, e1 rux ham e8 shohga hujum qilmoqda. Qora ikkala hujumdan birdan qutulishi kerak.",
                    "Filni b5 ga chiqarganda e ustunida nima o‘zgarishini ko‘ring.",
                )
            ],
        ),
        (
            "farzin-bilan-mot",
            3,
            "Farzin va shoh hamkorligi",
            "Qochish kataklarini yopib, himoyalangan mot qo‘yish.",
            [
                "Farzin yolg‘iz ko‘p katakni nazorat qiladi, ammo shohni doska chetiga siqish va oxirgi mot uchun o‘z shohining yordami muhim. Farzinni raqib shohi olib qo‘ymaydigan masofada saqlang.",
                "Avval raqib shohining maydonini kichraytiring, keyin o‘z shohingizni yaqinlashtiring. Har yurishda patni tekshiring: shoh hujum ostida bo‘lmasa va yurishi qolmasa, yutuqli ustunlik durangga aylanadi.",
                "Berilgan vaziyatda oq shoh f6 da turib, g7 ni himoya qiladi. Farzin g7 ga qo‘yilsa, u shax beradi va barcha qochish kataklarini yopadi.",
            ],
            [
                exercise(
                    MATE,
                    "Farzin va shoh bilan mot qo‘ying.",
                    "Qg7#",
                    "g7 dagi farzin oq shoh himoyasida. Qora shoh farzinni ololmaydi va qocholmaydi.",
                    "Oq shoh himoya qiladigan yaqin katakdan foydalaning.",
                    "mate",
                )
            ],
        ),
        (
            "rux-bilan-mot",
            3,
            "Rux bilan chetga siqish",
            "Shoh rux uchun to‘siq yaratadi.",
            [
                "Rux bilan motda odatda raqib shohi doska chetiga siqiladi. Rux bir qator yoki ustunni kesadi, o‘z shohingiz esa qo‘shni kataklarga chiqishni cheklaydi. Ikkala dona bir-birini to‘ldiradi.",
                "Ruxni raqib shohining yoniga himoyasiz qo‘ymang. Uni uzoqdan ishlatish va shoh bilan maydonni qisqartirish qulay. Kutish yurishi orqali raqib shohini noqulay joyga majburlash ham kerak bo‘lishi mumkin.",
                "Mashqda oq shoh f7 dan g8 va g7 ni nazorat qiladi. Rux h ustunidan shax bersa, qora shohning qolgan chiqish yo‘li ham yopiladi.",
            ],
            [
                exercise(
                    ROOKMATE,
                    "Rux bilan bir yurishda mot toping.",
                    "Rh1#",
                    "Rux h ustunini, oq shoh esa g7 va g8 ni nazorat qiladi. Qora shohda qonuniy javob yo‘q.",
                    "Ruxni qora shoh bilan bir ustunga olib keling.",
                    "mate",
                )
            ],
        ),
        (
            "oppozitsiya",
            3,
            "Shohlar orasidagi bitta katak",
            "Piyoda endshpilidagi qarama-qarshilik.",
            [
                "Ikki shoh bir qator yoki ustunda, orasida bitta katak bilan tursa, bevosita oppozitsiya hosil bo‘ladi. Yurish navbati kelgan tomon ko‘pincha chekinib, raqib shohiga yo‘l berishga majbur bo‘ladi.",
                "Oppozitsiya o‘zi alohida maqsad emas. U shohni oldinga o‘tkazish, asosiy katakka kirish yoki raqib shohini cheklashga xizmat qiladi. Piyoda yurishi zaxira temp bo‘lishi mumkin, ammo uni erta sarflash vaziyatni o‘zgartiradi.",
                "Bu yerda qora shoh e6 da. Oq shoh e4 ga chiqsa, orada e5 qoladi va navbat qora tomonga o‘tadi. Boshqa donalar yo‘qligi shohlarning geometriyasini aniq ko‘rsatadi.",
            ],
            [
                exercise(
                    OPPOSITION,
                    "Oq shoh bilan bevosita oppozitsiya oling.",
                    "Ke4",
                    "Shohlar e4 va e6 da, orasida e5 bor. Qora yuradi va shu qarama-qarshilikni o‘zgartirishi kerak.",
                    "Qora shoh bilan bitta ustunda, ikki katak masofada turing.",
                )
            ],
        ),
        (
            "piyodani-aylantirish",
            3,
            "Piyoda oxirgi qatorga yetganda",
            "Aylanishni ongli tanlash.",
            [
                "Piyoda oxirgi qatorga yetganda farzin, rux, fil yoki otga aylanadi. Uni yana shohga yoki piyodaga aylantirib bo‘lmaydi. Odatda farzin eng kuchli tanlov, lekin ayrim vaziyatlarda ot shax berishi yoki kamroq kuchli dona patdan saqlashi mumkin.",
                "Piyoda poygasida faqat masofani sanamang. Yurish navbati, piyodani shax berib yangi donaga aylantirish va yangi farzin bilan keladigan hujum ham natijani belgilaydi. Bitta temp butun bahoni o‘zgartiradi.",
                "Mashqda a7 piyodani a8 ga yetkazing. Aylanish oynasida farzinni tanlang. Yangi farzin a8 dan h8 dagi qora shohga chiziqli shax beradi.",
            ],
            [
                exercise(
                    PROMOTE,
                    "a ustunidagi piyodani farzinga aylantiring.",
                    "a8=Q+",
                    "Piyoda a8 da farzinga aylandi va qora shohga shax berdi.",
                    "a7–a8 yuring va farzinni tanlang.",
                )
            ],
        ),
        (
            "patdan-saqlanish",
            3,
            "Yutuqni durangga aylantirmang",
            "Shax berilishi bilan yurish yo‘qligini ajratish.",
            [
                "Yutuqli endshpilda raqibning yurishlari kamayib boradi. Shu payt har tinch yurishdan oldin uning shohi hujum ostida ekanini tekshiring. Hujum yo‘q va boshqa qonuniy yurish ham yo‘q bo‘lsa, pat yuz beradi.",
                "Farzin bilan juda yaqin siqish patning keng tarqalgan sababidir. Yutuqli tomonga shohini yaqinlashtirish uchun raqibda biror qonuniy katak qoldirish kerak bo‘lishi mumkin.",
                "Bu vaziyatda Qf7 qora shohning kataklarini yopadi, lekin shax bermaydi va pat hosil qiladi. Qg7 esa shax berib, oq shoh himoyasida mot qo‘yadi. Mashqda yutuqli yakunni tanlang.",
            ],
            [
                exercise(
                    MATE,
                    "Pat qo‘ymang: mot bilan yakunlang.",
                    "Qg7#",
                    "Farzin g7 dan shax berdi. Patdan farqli ravishda qora shoh hujum ostida va undan qutulolmaydi.",
                    "Faqat kataklarni yopish yetarli emas: qora shoh hujum ostida bo‘lsin.",
                    "mate",
                )
            ],
        ),
        (
            "markaz-uchun-kurash",
            4,
            "Doskaning yuragi",
            "Markaziy piyoda yurishining vazifasi.",
            [
                "d4, e4, d5 va e5 markaziy kataklardir. Ularga ta’sir qilish donalarga ko‘proq yo‘l va qanotlar orasida tezroq harakat imkonini beradi. Markazni piyoda bilan egallash ham, donalar bilan nazorat qilish ham mumkin.",
                "Markaziy piyoda surilishi ortidan qaysi dona yo‘li ochilganini tekshiring. e4 oq fil va farzinga yo‘l beradi. Raqib markazga zarba bera oladigan yurishlarni ham yodda tuting.",
                "Boshlanishda har yurish bir nechta vazifani bajarsa foydali: joy egallash, dona chiqarish va shoh xavfsizligiga tayyorlash. Mashqda markazga bevosita ta’sir qiladigan piyoda yurishini bajaring.",
            ],
            [
                exercise(
                    START,
                    "e ustunidagi piyoda bilan markazga chiqing.",
                    "e4",
                    "e4 markazni egalladi va f1 filning diagonalini ochdi.",
                    "e2 dan e4 ga yurish bir nechta rivojlanish vazifasini bajaradi.",
                )
            ],
        ),
        (
            "donalarni-rivojlantirish",
            4,
            "Donalaringiz o‘yinga kirsin",
            "Otni foydali katakka chiqarish.",
            [
                "Rivojlanish — donalarni boshlang‘ich joyidan faol kataklarga chiqarish. Faol dona markazga, hujumga yoki himoyaga ta’sir qiladi. Bir donani sababsiz qayta-qayta yurgizish boshqa donalarning o‘yinga kirishini kechiktiradi.",
                "Otlar markazga yaqin kataklarda ko‘proq yo‘lga ega. e4 e5 dan keyin Nf3 otni rivojlantiradi, e5 piyodasiga hujum qiladi va qisqa rokirovkaga tayyorlaydi.",
                "Bu tavsiya har pozitsiyada bir xil majburiy retsept emas. Har safar raqibning tahdidini tekshiring. Mashqdagi ochiq, odatiy boshlanishda otni tabiiy faol katakka chiqaring.",
            ],
            [
                exercise(
                    opening("e4 e5"),
                    "Otni rivojlantirib, e5 ga hujum qiling.",
                    "Nf3",
                    "Ot f3 ga chiqdi, e5 ni nishonga oldi va rokirovka yo‘lini bo‘shatdi.",
                    "g1 dagi ot uchun markazga yaqin katakni qidiring.",
                )
            ],
        ),
        (
            "shohni-rokirovka-bilan-asrash",
            4,
            "Shohni xavfsiz joyga olib o‘ting",
            "Rokirovkaning ikki vazifasi.",
            [
                "Debyutda markaz ochilishi mumkin. Shoh markazda qolsa, raqib rux va fillar uchun hujum chiziqlari topishi osonlashadi. Rokirovka shohni chetroqqa olib o‘tadi va ruxni markazga yaqinlashtiradi.",
                "Rokirovka qilish mumkinligi uni har safar darhol qilish kerakligini anglatmaydi. Boradigan qanotdagi piyoda tuzilmasi va raqib hujumini ko‘ring. Qoidaviy shartlar bilan strategik qarorni alohida tekshiring.",
                "Mashqdagi vaziyat Italiya o‘yinining sodda boshlanishidan olingan o‘quv ketma-ketligidir. Ot va fil yo‘ldan chiqqan; endi qisqa rokirovka qilish uchun g1 katagini tanlang.",
            ],
            [
                exercise(
                    opening("e4 e5 Nf3 Nc6 Bc4 Bc5"),
                    "Oq shohni qisqa rokirovka bilan asrang.",
                    "O-O",
                    "Shoh g1 ga o‘tdi, rux f1 da o‘yinga kirdi. Oq markazdagi xavfni kamaytirdi.",
                    "e1 dagi shohdan g1 gacha yo‘l ochiq.",
                )
            ],
        ),
        (
            "debyutdagi-temp",
            4,
            "Har yurishning narxi bor",
            "Rivojlanishda vaqtni tejash.",
            [
                "Shaxmatda temp — bitta yurish imkoniyati. Raqib sizning bir donangizga hujum qilganida, o‘sha donani yana ko‘chirishga majbur bo‘lishingiz mumkin. Shu orada raqib yangi dona rivojlantiradi.",
                "Farzinni erta chiqarish ko‘pincha unga hujum qilib rivojlanish imkonini beradi. Dastlab oddiy va maqsadli yurishlarni tanlash foydali: markazni nazorat qilish, yengil donani chiqarish va rokirovkaga tayyorlanish.",
                "Mashqda e4 e5 Nf3 dan keyin qora yuradi. Nc6 otni rivojlantiradi va hujum ostidagi e5 piyodasini himoya qiladi. Bitta yurish ikkita foydali vazifani bajaradi.",
            ],
            [
                exercise(
                    opening("e4 e5 Nf3"),
                    "Qora otni rivojlantirib e5 piyodasini himoya qiling.",
                    "Nc6",
                    "b8 ot c6 ga chiqib e5 ni himoyaladi. Qora dona rivojlantirdi va tahdidga javob berdi.",
                    "b8 ot uchun e5 ni himoya qiladigan katakni toping.",
                )
            ],
        ),
        (
            "sodda-repertuar",
            4,
            "Debyutni maqsadi bilan eslang",
            "Ketma-ketlik ortidagi g‘oyani tushunish.",
            [
                "Repertuar — tez-tez uchraydigan boshlanishlarga tayyor javoblar to‘plami. Boshlovchi uchun uning kichik va tushunarli bo‘lishi foydali. Har yurish nimaga xizmat qilishini ayta olish quruq ketma-ketlikni eslashdan ko‘proq yordam beradi.",
                "Raqib yodlaganingizdan boshqa yurish qilsa, markaz, rivojlanish va shoh xavfsizligiga qayting. Pozitsiya o‘zgargan bo‘lsa, avvalgi yurishni avtomatik takrorlamang. Yangi tahdidni tekshiring.",
                "e4 e5 Nf3 Nc6 dan keyin Bc4 Italiya o‘yiniga olib keladi. Fil faol diagonalga chiqadi va f7 tomonga qaraydi. Bu mashq bitta sodda tuzilma bilan tanishtiradi.",
            ],
            [
                exercise(
                    opening("e4 e5 Nf3 Nc6"),
                    "Filni c4 ga rivojlantirib Italiya o‘yinini boshlang.",
                    "Bc4",
                    "Fil c4 dan markaz va f7 yo‘nalishiga qaraydi. Oq qisqa rokirovkaga yaqinlashdi.",
                    "f1 filning a6 gacha diagonalidagi c4 katagini tanlang.",
                )
            ],
        ),
        (
            "nomzod-yurishlar",
            5,
            "Birinchi fikr bilan cheklanmang",
            "Bir nechta yurishni tanlab, tartibli solishtirish.",
            [
                "Nomzod yurish — hisoblashga arziydigan variant. Har pozitsiyada barcha yurishni bir xil chuqurlikda tekshirishga vaqt yetmaydi. Avval shax beradigan, dona oladigan yoki bevosita tahdid yaratadigan yurishlarni tekshiring.",
                "Birinchi topgan yurishingiz bilan cheklanmang. Kamida bitta muqobilni topib, ikkalasiga ham raqibning kuchli javobini qo‘ying. Majburlovchi yurish borligi qolgan tekshiruvlarni bekor qilmaydi: donangiz olinishi yoki shohingiz ochilishini ham tekshiring.",
                "Mashqda ot bilan oddiy yurishlar ko‘p. Ammo f6 dagi ot bir vaqtning o‘zida shoh va farzinga hujum qiladi. Bu yurish nega boshqa nomzodlardan kuchliroq ekanini so‘z bilan ayting.",
            ],
            [
                exercise(
                    FORK,
                    "Majburiy tahdid yaratadigan eng kuchli nomzodni tanlang.",
                    "Nf6+",
                    "Shax sabab qora darhol javob berishi shart. d7 farzinga ikkinchi hujum oqning foydasini oshiradi.",
                    "Shax beradigan ot yurishini birinchi tekshiring.",
                )
            ],
        ),
        (
            "variantni-hisoblash",
            5,
            "Men yuraman, raqib javob beradi",
            "Hisobda ikki tomonning ham manfaatini ko‘rish.",
            [
                "Variant hisoblashda faqat o‘zingiz xohlagan javobni tanlash eng keng tarqalgan xatolardan biridir. Raqib yutqazishni istamaydi. Uning shax berish, olish yoki tahdidingizni yo‘qotish imkoniyatini izlang.",
                "Hisobni yurishma-yurish olib boring. Tasavvurdagi doskadan olingan donani olib tashlang, ochilgan chiziqni qayta baholang. Shoxlanish juda ko‘p bo‘lsa, avval majburiy davomlarni hisoblang.",
                "Qo‘sh shax misolida javoblar soni keskin kamayadi. Fil b5 ga chiqishi bilan ruxning yo‘li ham ochiladi. Raqibning faqat bitta hujumchini olish taklifi nega yetarli emasligini tekshiring.",
            ],
            [
                exercise(
                    DOUBLE,
                    "Qo‘sh shax beradigan yurishni toping.",
                    "Bb5+",
                    "Fil va rux bir paytda shax bermoqda. Raqib ikkala hujumdan chiqadigan shoh yurishini topishi kerak.",
                    "Oldingi donaning yurishi orqadagi ruxga yo‘l ochsin.",
                )
            ],
        ),
        (
            "pozitsion-reja",
            5,
            "Tinch vaziyatda nimani yaxshilash kerak?",
            "Eng sust donani topish va foydali joyga ko‘chirish.",
            [
                "Majburiy taktika yo‘q bo‘lsa, o‘z donalaringizni solishtiring. Qaysi biri hech qanday foydali vazifani bajarmayapti? Uni faol katakka olib o‘tish, ochiq chiziqqa rux qo‘yish yoki shoh xavfsizligini yaxshilash reja boshlanishi bo‘lishi mumkin.",
                "Reja pozitsiyaning xususiyatiga tayanadi. Yopiq markazda manevr uchun vaqt bo‘lishi mumkin, ochiq markazda esa rivojlanish va shoh xavfsizligi tezroq ahamiyat kasb etadi. Raqib rejasi siznikiga xalaqit berishini hisobga oling.",
                "Mashqda boshlang‘ich joydagi otni chiqarish bir vaqtning o‘zida markaz va piyoda tahdidiga xizmat qiladi. Har doim katta kombinatsiya qidirish shart emas: foydali rivojlanish ham reja.",
            ],
            [
                exercise(
                    opening("e4 e5"),
                    "Faolligi eng past yengil donalardan birini rivojlantiring: g1 ot.",
                    "Nf3",
                    "Ot f3 da markazga ta’sir qildi va e5 ga hujum yaratdi. Oddiy rivojlanish rejaning boshlanishi.",
                    "Otning markazga yaqin foydali katagini toping.",
                )
            ],
        ),
        (
            "vaqtni-boshqarish",
            5,
            "O‘ylash vaqtini to‘g‘ri sarflang",
            "Oddiy va muhim qarorlarga turlicha vaqt ajratish.",
            [
                "Soat ham pozitsiyaning bir qismidir. Har yurishga bir xil vaqt sarflash noqulay: ba’zi javoblar majburiy, ayrim vaziyatlar esa chuqur tekshiruv talab qiladi. Shoh xavfsizligi, qurbonlik va keskin almashuv oldidan ko‘proq aniqlik kerak.",
                "Mashg‘ulotda sekinroq nazorat tanlab, fikrlash tartibini shakllantiring. Yurish uchun qo‘shimcha soniyalar beriladigan nazorat oxirgi bosqichda yordam beradi. Vaqt kamligida ham raqibning bitta bevosita tahdidini tekshirish odatini saqlang.",
                "Bu mashqda javobni tezroq topish uchun butun doskada tasodifiy yurish qidirmang. Avval shax berilganini ko‘ring. Keyin hujum chizig‘idan chiqadigan qonuniy yurishlarni ajrating.",
            ],
            [
                exercise(
                    CHECK,
                    "Avval majburiy muammoni hal qiling: shohni qutqaring.",
                    "Kd1|Kf1|Kd2|Kf2",
                    "Shoh xavfdan chiqdi. Tahdidni aniqlash keraksiz nomzodlarni hisoblashga ketadigan vaqtni tejadi.",
                    "Shax berilganida faqat undan qutqaradigan javoblar muhim.",
                )
            ],
        ),
        (
            "partiyani-tahlil-qilish",
            5,
            "Har partiyadan bitta saboq",
            "Tahlilni keyingi mashg‘ulotga aylantirish.",
            [
                "Partiya tugagach avval o‘zingiz tahlil qiling. Qayerda ko‘p o‘yladingiz, qaysi tahdidni ko‘rmadingiz, qaysi variantni noto‘g‘ri hisobladingiz? Natijadan tashqari qaror jarayonini ham yozing.",
                "Keyin Stockfish bilan muhim vaziyatlarni tekshiring. Baholash soni faqat belgi: asosiy savol qaysi yurish va qanday javob sabab baho o‘zgarganidir. Dastur tavsiyasini o‘z so‘zingiz bilan tushuntira olmasangiz, o‘sha mavzuga qayting.",
                "Bitta takrorlanadigan xatoni tanlang va undan mashq yarating. Masalan, patni unutgan bo‘lsangiz, farzin endshpilini qayta bajaring. Quyidagi pozitsiyada motni topib, nima uchun pat emasligini tushuntiring.",
            ],
            [
                exercise(
                    MATE,
                    "Tahlildagi xatoni tuzating: pat o‘rniga mot qo‘ying.",
                    "Qg7#",
                    "Farzin g7 dan shax beradi va oq shoh uni himoyalaydi. Shu sabab bu vaziyat pat emas, mot.",
                    "Yakuniy yurishda raqib shohi hujum ostida bo‘lishini tekshiring.",
                    "mate",
                )
            ],
        ),
    ]
    counts = [0] * len(STAGES)
    result = []
    for slug, stage, title, summary, paragraphs, exercises in entries:
        counts[stage] += 1
        for i, ex in enumerate(exercises):
            ex["id"] = f"{slug}-{i + 1}"
        result.append(
            {
                "slug": slug,
                "stage": STAGES[stage][0],
                "title": title,
                "summary": summary,
                "order": counts[stage],
                "minutes": 7 + len(exercises) * 2,
                "sections": [
                    {"title": heading, "text": text}
                    for heading, text in zip(
                        ["Asosiy g‘oya", "Doskada qanday ishlaydi?", "Mashqdan oldin"], paragraphs
                    )
                ]
                + [{"title": "Xatoni oldindan ko‘ring", "text": " ".join(LESSON_NOTES[slug])}],
                "exercises": exercises,
                "sources": [
                    {"title": "Lichess — asosiy qoidalar va amaliyot", "url": "https://lichess.org/learn"}
                ],
            }
        )
    return result


RESOURCES = [
    (
        "fischer-teaches",
        "Bobby Fischer Teaches Chess",
        "Bobby Fischer, Stuart Margulies, Don Mosenfelder",
        "Savol-javob shaklidagi mashqlar orqali mot usullarini tanishga yordam beradi. Qoidalar darsidan so‘ng mustaqil mashq sifatida o‘qing.",
        "Boshlang‘ich",
        ["Mot", "Taktika"],
        "EN",
        "https://www.penguinrandomhouse.com/books/49784/bobby-fischer-teaches-chess-by-bobby-fischer/",
        "#b9d7a4",
    ),
    (
        "soviet-primer",
        "The Soviet Chess Primer",
        "Ilya Maizelis",
        "Qoidalar, kombinatsiyalar va o‘yin tamoyillarini birlashtirgan keng qamrovli kirish. Sekin o‘qib, misollarni doskada tekshirish uchun mos.",
        "Boshlang‘ich",
        ["Poydevor", "Strategiya"],
        "EN / RU",
        "https://www.qualitychess.co.uk/ebooks/Soviet_Chess_Primer-extract.pdf",
        "#d8b59b",
    ),
    (
        "logical-chess",
        "Logical Chess: Move by Move",
        "Irving Chernev",
        "Izohlangan to‘liq partiyalar orqali yurishlarning maqsadini kuzating. Avval o‘zingiz nomzod tanlab, keyin muallif izohi bilan solishtiring.",
        "O‘rta",
        ["Partiyalar", "Reja"],
        "EN",
        "https://www.batsfordbooks.com/book/logical-chess-move-by-move-2/",
        "#a9becf",
    ),
    (
        "silman-endgames",
        "Silman’s Complete Endgame Course",
        "Jeremy Silman",
        "Endshpilni bilim darajasiga qarab o‘rganish uchun tuzilgan qo‘llanma. Asosiy motlardan murakkabroq pozitsiyalarga bosqichma-bosqich o‘ting.",
        "Barcha daraja",
        ["Endshpil"],
        "EN",
        "https://www.silmanjamespress.com/shop/chess/silmans-complete-endgame-course/",
        "#c5b2d4",
    ),
    (
        "100-endgames",
        "100 Endgames You Must Know",
        "Jesús de la Villa",
        "Amaliy partiyalarda qayta uchraydigan endshpil g‘oyalari. Asosiy motlar va piyoda endshpili bilan tanishgach, mavzular bo‘yicha o‘qing.",
        "O‘rta",
        ["Endshpil", "Amaliyot"],
        "EN",
        "https://www.newinchess.com/100-endgames-you-must-know",
        "#9bbbc4",
    ),
    (
        "yusupov-1",
        "Build Up Your Chess 1",
        "Artur Yusupov",
        "Taktika, strategiya, hisoblash va endshpilni mashqlar bilan birlashtirgan kurs. Poydevori bor o‘quvchi uchun muntazam, jiddiy ishlashni talab qiladi.",
        "O‘rta",
        ["Kurs", "Hisoblash"],
        "EN",
        "https://www.simonandschuster.com/books/Build-Up-Your-Chess-1/Artur-Yusupov/9781906552671",
        "#d8af7b",
    ),
    (
        "my-system",
        "My System",
        "Aron Nimzowitsch",
        "Markaz, ochiq chiziqlar, blokada va pozitsion o‘yin haqidagi klassik asar. G‘oyalarni zamonaviy partiyalar bilan taqqoslab o‘qish foydali.",
        "Yuqori",
        ["Strategiya", "Pozitsion o‘yin"],
        "EN / RU",
        "https://www.qualitychess.co.uk/ebooks/MySystem-excerpt.pdf",
        "#bfaaa1",
    ),
]

TERMS = [
    (
        "Rokirovka",
        "Castling",
        "Рокировка",
        "Shoh va rux qatnashadigan maxsus yurish. Shoh hujum ostidagi katakdan o‘tolmaydi.",
    ),
    (
        "Qo‘sh hujum",
        "Double attack",
        "Двойной удар",
        "Bitta yurish bilan ikki nishonga tahdid yaratish.",
    ),
    (
        "Bog‘lash",
        "Pin",
        "Связка",
        "Oldingi donaning yurishi ortidagi muhim nishonni ochib yuboradigan hujum.",
    ),
    (
        "Skewer",
        "Skewer",
        "Сквозной удар",
        "Oldingi qimmat nishon chekingach, orqadagi dona olinadigan chiziqli hujum.",
    ),
    (
        "Ochilgan hujum",
        "Discovered attack",
        "Вскрытое нападение",
        "Bir dona chekinib, orqasidagi donaning hujum yo‘lini ochishi.",
    ),
    (
        "Qo‘sh shax",
        "Double check",
        "Двойной шах",
        "Ikki donaning bir vaqtda raqib shohiga shax berishi. Javobda shohni xavfsiz katakka yurgizish shart.",
    ),
    (
        "Oppozitsiya",
        "Opposition",
        "Оппозиция",
        "Shohlar orasida bitta katak qoladigan qarama-qarshilik; piyoda endshpilida muhim vosita.",
    ),
    (
        "Pat",
        "Stalemate",
        "Пат",
        "Yurish navbatidagi tomonning shohi hujum ostida emas, ammo qonuniy yurishi yo‘q. Natija durang.",
    ),
    ("Mot", "Checkmate", "Мат", "Shoh hujum ostida va undan qutuladigan qonuniy yurish mavjud emas."),
    (
        "Temp",
        "Tempo",
        "Темп",
        "Bitta yurish imkoniyati. Rivojlanish yoki tahdid bilan raqibdan oldinga chiqishda ishlatiladi.",
    ),
    (
        "Debyut",
        "Opening",
        "Дебют",
        "Partiyaning dastlabki bosqichi: markaz, rivojlanish va shoh xavfsizligiga e’tibor beriladi.",
    ),
    (
        "Endshpil",
        "Endgame",
        "Эндшпиль",
        "Donalar kamaygan yakuniy bosqich; shoh faolligi va piyodalar ko‘pincha hal qiluvchi bo‘ladi.",
    ),
    (
        "Yo‘lakay olish",
        "En passant",
        "Взятие на проходе",
        "Raqib piyodasi ikki katak surilgach, yonidagi piyoda uni bir katak yurgandek olishi. Faqat darhol javobda mumkin.",
    ),
    (
        "Piyodaning aylanishi",
        "Promotion",
        "Превращение",
        "Oxirgi qatorga yetgan piyodaning farzin, rux, fil yoki otga aylanishi.",
    ),
    (
        "Farzin",
        "Queen",
        "Ферзь",
        "Vazir deb ham ataladi. Ustun, qator va diagonal bo‘ylab istalgan masofaga yuradigan eng kuchli dona. Boshqa donalar ustidan sakray olmaydi.",
    ),
    ("Rux", "Rook", "Ладья", "Ustun va qator bo‘ylab yuradigan dona."),
    (
        "Fil",
        "Bishop",
        "Слон",
        "Diagonal bo‘ylab yuradigan va doimo bitta rangdagi kataklarda qoladigan dona.",
    ),
    ("Ot", "Knight", "Конь", "2+1 shaklda yuradigan va boshqa donalar ustidan sakray oladigan dona."),
    (
        "Nomzod yurish",
        "Candidate move",
        "Ход-кандидат",
        "Chuqurroq hisoblash uchun saralangan, mantiqli yurish.",
    ),
    (
        "PGN",
        "Portable Game Notation",
        "Формат записи партии",
        "Partiya yurishlari va asosiy ma’lumotlarini matn shaklida saqlash formati.",
    ),
    (
        "FEN",
        "Forsyth–Edwards Notation",
        "Запись позиции FEN",
        "Donalar joylashuvi, yurish navbati va maxsus huquqlarni yozadigan pozitsiya formati.",
    ),
    ("Qurbonlik", "Sacrifice", "Жертва", "Hujum, vaqt yoki pozitsion foyda uchun materialni ongli berish."),
    (
        "Ochiq ustun",
        "Open file",
        "Открытая линия",
        "Ikki tomonning ham piyodasi bo‘lmagan ustun; ruxlar uchun foydali yo‘l.",
    ),
    (
        "O‘tkinchi piyoda",
        "Passed pawn",
        "Проходная пешка",
        "O‘z ustuni va qo‘shni ustunlarda yo‘lini to‘sadigan raqib piyodasi qolmagan piyoda.",
    ),
]
