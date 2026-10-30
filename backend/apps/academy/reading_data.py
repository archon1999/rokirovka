"""Original Uzbek practical reading. External resources are further reading only."""


def section(title, text, items=None):
    return {"title": title, "text": text, "items": items or []}


GUIDES = [
    {
        "slug": "birinchi-hafta",
        "title": "Shaxmatdagi birinchi haftangiz",
        "summary": "Yetti kunlik sodda reja: doskadan birinchi mustaqil partiyagacha.",
        "category": "Boshlash",
        "icon": "Map",
        "color": "#d7e8b2",
        "minutes": 6,
        "sections": [
            section(
                "1–2-kun: doska va donalar",
                "Birinchi maqsad — doskada adashmaslik. O‘ng pastda och katak turishini tekshiring. Ustunlar a–h, qatorlar 1–8 bilan belgilanadi. Ruxni a1 dan a4 ga olib borish kabi oddiy topshiriqni avval xayolda, keyin doskada bajaring.\n\nKeyin ot, fil, farzin, shoh va piyodaning harakatini alohida sinang. Hammasini bir vaqtda yodlash shart emas. Bitta donani tushungach, uning yurishlarini ikki-uch joydan tekshirib ko‘ring.",
                [
                    "Birinchi ikki darsni bajaring.",
                    "Koordinatalar o‘yinida o‘nta katak toping.",
                    "Ot boshqa donalar ustidan sakray olishini sinab ko‘ring.",
                ],
            ),
            section(
                "3–4-kun: shoh xavfsizligi",
                "Shax berilganda uch yo‘lni tekshiring: shohni olib qochish, hujum qilayotgan donani olish yoki hujum yo‘lini to‘sish. Ot hujumini to‘sib bo‘lmaydi. O‘z shohini hujum ostida qoldiradigan yurish qonuniy emas.\n\nMot bilan patni aralashtirmang. Motda shoh hujum ostida va himoya yo‘q. Patda esa shoh hujum ostida emas, lekin navbatdagi tomonning qonuniy yurishi yo‘q. Farzin bilan yutayotganingizda raqib shohiga oxirgi katakni qoldirishni tekshiring.",
                [
                    "Shax va mot darsidagi vaziyatlarni solishtiring.",
                    "Bir yurishdagi uchta mot toping.",
                    "Rokirovkada shoh qaysi kataklardan o‘tishini doskada ko‘ring.",
                ],
            ),
            section(
                "5–6-kun: dona yo‘qotmaslik",
                "Ko‘p boshlang‘ich partiyalarda murakkab kombinatsiyadan oldin oddiy dona yo‘qotish natijani o‘zgartiradi. Har yurishda avval raqib oxirgi yurishi bilan nimaga hujum qilganini ko‘ring. Keyin o‘zingizning himoyasiz donalaringizni sanang.\n\nMasala yechishda javobni taxmin qilib bosing, deb shoshilmang. Yurishni tanlagach, raqibning eng kuchli javobini ham aytib ko‘ring. Xatoni ochganingizda aynan qaysi tahdid ko‘rinmay qolganini bir jumlada yozing.",
                [
                    "Himoyasiz dona o‘yinini bajaring.",
                    "Vaqtsiz rejimda beshta masala yeching.",
                    "Bir xato vaziyatini ertasi kuni yana yeching.",
                ],
            ),
            section(
                "7-kun: birinchi partiya va qayd",
                "Kompyuterning past darajasiga qarshi yoki do‘stingiz bilan 10 + 5 partiya o‘ynang. Bu natija uchun imtihon emas: donalarni chiqarish, shohni xavfsiz joyga olish va raqib tahdidini ko‘rishni birga qo‘llash mashqi.\n\nPartiyadan keyin eng tushunarsiz bitta vaziyatga qayting. Darhol Stockfish’ni yoqmang. O‘zingiz ikkita yurish taklif qiling, keyin tahlil bilan solishtiring. Keyingi hafta uchun bitta aniq maqsad tanlang: masalan, har yurishdan oldin osilib turgan donalarni tekshirish.",
                [
                    "Bitta partiyani tugating.",
                    "Muhim vaziyatni tahlil doskasida oching.",
                    "Keyingi mashq mavzusini bitta jumlada yozing.",
                ],
            ),
        ],
        "takeaways": [
            "Kuniga 15–20 daqiqa yetarli boshlanish.",
            "Tezlikdan oldin qonuniy yurish va xavfsizlik.",
            "Bir partiyadan bitta amaliy xulosa oling.",
        ],
        "links": [
            {"title": "Yo‘l xaritasini ochish", "to": "/learn", "icon": "GraduationCap"},
            {"title": "Koordinatalarni mashq qilish", "to": "/games", "icon": "Focus"},
        ],
    },
    {
        "slug": "20-daqiqalik-mashgulot",
        "title": "20 daqiqalik mashg‘ulot rejasi",
        "summary": "Qisqa mashg‘ulot uchun to‘rtta qadam va tayyor kunlik tartib.",
        "category": "Mashg‘ulot",
        "icon": "Clock3",
        "color": "#ead9b4",
        "minutes": 5,
        "sections": [
            section(
                "0–3-daqiqa: kechagi g‘oyani eslash",
                "Avvalgi xatongiz yoki tugallangan darsdagi bitta pozitsiyani oching. Javobga qaramasdan nima uchun o‘sha yurish ishlashini ayting. Esdan chiqishi muvaffaqiyatsizlik emas; bu aynan qayta ko‘rish kerak bo‘lgan joy.\n\nQaydlaringiz juda uzun bo‘lmasin. «Ot himoyachini urdi va keyin farzin ochiq qoldi» kabi sababni ifodalagan bir jumla foydaliroq. Faqat yurishlar ketma-ketligini yodlash pozitsiya biroz o‘zgarganda yordam bermasligi mumkin.",
            ),
            section(
                "3–10-daqiqa: diqqatli taktika",
                "Darajangizga mos uch-beshta vaziyat tanlang. Vaziyatdan boshqasiga yugurish o‘rniga har birida tahdid, nomzod yurish va raqib javobini ko‘ring. Bu qismni vaqt cheklovisiz bajaring.\n\nYechimni ochsangiz, o‘sha vaziyatni o‘zingiz yechgan deb hisoblamang. G‘oyasini ko‘ring va boshqa kuni mustaqil qayting. Bir xil xato uchrasa, umumiy reytingga emas, o‘sha mavzuga alohida vaqt bering.",
                [
                    "Avval shax berish va olishlarni tekshiring.",
                    "Birinchi yaxshi ko‘ringan yurishdan keyin yana bitta nomzod toping.",
                    "Raqib eng kuchli javob berganda reja ishlashini hisoblang.",
                ],
            ),
            section(
                "10–17-daqiqa: bitta mavzu",
                "Bir kun endshpil, boshqa kun debyutdagi rivojlanish ustida ishlashingiz mumkin. Darsdagi bitta pozitsiyani doskada qayta qurish va o‘zingiz o‘zgartirib ko‘rish ko‘p matnni tez o‘qishdan ko‘ra aniqroq mashq beradi.\n\nEndshpilda kompyuterga qarshi rux va shoh bilan mot qo‘yishga harakat qiling. Debyutda esa uch yurishning nomini emas, har bir yurish nimani nazorat qilayotganini ayting. Maqsad bitta tushunchani amalda ishlatish.",
            ),
            section(
                "17–20-daqiqa: mashg‘ulot yakuni",
                "Bugun nimani tushunganingizni va nimaga yana qaytishingizni yozing. O‘zingizga bajariladigan keyingi qadam qoldiring: «Ertaga bog‘lash mavzusidan uchta vaziyat» yoki «Partiyadagi 12-yurishni dastur yordamisiz tekshirish».\n\nKo‘proq vaqtingiz bo‘lsa, mashg‘ulot ustiga 10 + 5 partiya qo‘shing. Vaqt kam bo‘lsa, birinchi ikki qismni saqlang. Muntazamlikni ketma-ket kunlar belgisi uchun emas, o‘rganilgan g‘oyani eslab qolish uchun quring.",
                [
                    "Bitta o‘rganilgan g‘oya.",
                    "Bitta javobsiz savol.",
                    "Ertaga bajariladigan bitta kichik mashq.",
                ],
            ),
        ],
        "takeaways": [
            "Qisqa mashg‘ulot ham aniq maqsadga ega bo‘lsin.",
            "Diqqatli taktika va tezkor o‘yinni alohida qiling.",
            "Mashg‘ulot oxirida keyingi qadamni belgilang.",
        ],
        "links": [
            {"title": "Vaqtsiz masala yechish", "to": "/puzzles?mode=practice", "icon": "Target"},
            {"title": "Shaxsiy mashg‘ulot", "to": "/dashboard", "icon": "BarChart3"},
        ],
    },
    {
        "slug": "yurishdan-oldin",
        "title": "Yurishdan oldingi tekshiruv",
        "summary": "Raqib tahdidi, nomzod yurishlar va oxirgi xavfsizlik tekshiruvi.",
        "category": "Fikrlash",
        "icon": "Lightbulb",
        "color": "#d9d2e8",
        "minutes": 5,
        "sections": [
            section(
                "Raqibning oxirgi yurishi nimani o‘zgartirdi?",
                "Faqat yurgan donaga qaramang. U bir chiziqni ochgan, muhim katakni bo‘shatgan yoki boshqa donaning himoyasidan voz kechgan bo‘lishi mumkin. Shohingizga hujum, bepul olish va bir yurishlik mot tahdidini birinchi tekshiring.\n\nMasalan, raqib fili boshqa diagonalga chiqqanda sizning farziningiz himoyasiz qolishi mumkin. «Raqib nimani istayapti?» degan savol o‘zingizning rejangizni davom ettirishdan oldin qo‘yiladi. Tahdid bo‘lmasa, sizda pozitsiyani yaxshilash uchun vaqt bor.",
            ),
            section(
                "Qaysi ikki-uch yurish ko‘rib chiqishga arziydi?",
                "Nomzod yurishlarni shax, dona olish va bevosita tahdid yaratish imkoniyatlaridan izlang. Bu yurishlarning hammasi yaxshi degani emas. Ular majburiy javoblarni hisoblashni osonlashtiradi. Keyin eng yomon joylashgan donani yaxshilaydigan tinch yurishni ham qo‘shing.\n\nHar bir variantni juda chuqur ko‘rish shart emas. Avval qisqa tekshiruv bilan yaroqsiz yurishlarni chiqarib tashlang: dona tekin qoladimi, shoh ochiladimi, raqib kuchli javob oladimi? Qolgan ikkita nomzodni batafsilroq solishtiring.",
                ["Majburlovchi yurishlar.", "Raqib tahdidiga javob.", "Eng passiv donani yaxshilash."],
            ),
            section(
                "Raqib eng kuchli javob bersa nima bo‘ladi?",
                "Faqat sizga qulay javobni tasavvur qilish hisoblashdagi keng tarqalgan xato. Hujum qilayotganingizda raqib donani olmasligi, shohni olib qochishi yoki qarshi shax berishi mumkin. Har safar raqib tomondan eng noqulay javobni izlang.\n\nAgar variant yakunida material yutsangiz, u yerda hisobni to‘xtatib qolmang. Keyingi yurishda qaytarib olinmasligini tekshiring. Vaziyat tinchiganda shoh xavfsizligi, material va dona faolligini birga baholang.",
            ),
            section(
                "Qo‘yib yuborishdan oldingi so‘nggi nazar",
                "Tanlovdan keyin doskani bir marta yangidan ko‘ring. Tanlagan yurishingiz qaysi himoyani olib ketadi? Yurayotgan dona ortida farzin yoki shoh qoladimi? Raqibning shax berishi paydo bo‘ladimi?\n\nBu odat tezkor o‘yinda juda qisqa bo‘lishi mumkin. Sekin partiyalarda esa muhim qarorda bir necha qo‘shimcha soniya ajrating. Har yurishga bir xil uzun marosim kerak emas; xavfga mos tekshiruv kerak.",
                ["Shohim xavfsizmi?", "Himoyasiz dona qoldirmadimmi?", "Raqibda majburiy javob bormi?"],
            ),
        ],
        "takeaways": [
            "Raqib yurishi rejadan oldin tekshiriladi.",
            "Birinchi nomzodga darhol yopishib olmang.",
            "Variantni raqibning eng kuchli javobi bilan sinang.",
        ],
        "links": [
            {"title": "Himoyasiz donalarni topish", "to": "/games", "icon": "Shield"},
            {"title": "Taktik mashqlar", "to": "/puzzles", "icon": "Target"},
        ],
    },
    {
        "slug": "debyutni-tushunish",
        "title": "Debyut: markaz, rivojlanish va rokirovka",
        "summary": "Markaz, rivojlanish va shoh xavfsizligi orqali birinchi rejani topish.",
        "category": "Debyut",
        "icon": "Compass",
        "color": "#bddbd0",
        "minutes": 6,
        "sections": [
            section(
                "Yurish nomidan oldin uning vazifasi",
                "1. e4 markazga ta’sir qiladi va fil bilan farzinga yo‘l ochadi. 1. d4 ham markazni egallaydi, lekin boshqa tuzilmaga olib keladi. Qaysi birini tanlashingizdan ko‘ra, undan keyin nima qilishni tushunishingiz muhimroq.\n\nOchiq o‘yindagi 1. e4 e5 2. Nf3 Nc6 3. Bc4 misolida har yurishning vazifasini ayting. Ot e5 piyodasiga hujum qiladi, qora ot uni himoya qiladi, oq fil markaz va f7 atrofiga qaraydi. Har yurish nima uchun tanlanganini kuzating.",
            ),
            section(
                "Donalarni bir jamoa sifatida chiqaring",
                "Ot va fillarni foydali kataklarga rivojlantiring. Bir donani takror-takror yurgizishdan oldin nima yutayotganingizni so‘rang. Agar aniq sabab bo‘lmasa, boshqa donani o‘yinga kiritish foydaliroq bo‘lishi mumkin.\n\nMarkaz piyodalari ochgan yo‘llarni ham hisobga oling. Piyodalarni faqat hujum qilish uchun oldinga surish filingizni to‘sib qo‘yishi yoki shohingiz atrofida zaif kataklar qoldirishi mumkin. Har bir yurish oldingi rejangizni qo‘llasin.",
                [
                    "Markazga ta’sirni sanang.",
                    "Ot va fillarning foydali kataklarini belgilang.",
                    "Bir dona yana yurishi uchun aniq sabab toping.",
                ],
            ),
            section(
                "Shoh va ruxlarni unutmang",
                "Rokirovka ko‘pincha shohni markazdan olib chiqib, ruxni o‘yinga yaqinlashtiradi. Lekin rokirovka har doim avtomatik to‘g‘ri yurish emas: raqibning hujumi qaysi tomonda kuchli ekanini ko‘ring. Qonuniylik shartlarini darsdagi doskada tekshiring.\n\nMarkaz ochilayotgan bo‘lsa, shoh bilan keraksiz piyoda olish xavfli. Debyutda bitta piyoda uchun rivojlanishni tashlab ketishdan oldin raqib qancha temp olishini va sizning shohingiz qayerga borishini hisoblang.",
            ),
            section(
                "Kichik repertuarni qanday quring?",
                "Oq bilan bir boshlanish, qora bilan 1. e4 va 1. d4 ga bittadan sodda javob tanlashdan boshlang. Har birida odatiy piyoda tuzilmasi, donalar kataklari va bitta namunaviy rejani biling. Uzun variantlar ro‘yxati shart emas.\n\nO‘z partiyangizda yangi javob uchrasa, o‘sha pozitsiyani saqlang. Avval o‘zingiz reja taklif qiling; keyin tahlil doskasida tekshiring. Bir vaqtning o‘zida ko‘p debyut qo‘shish o‘rniga mavjud boshlanishdagi savollaringizga javob toping.",
            ),
        ],
        "takeaways": [
            "Har yurishning vazifasini ayta oling.",
            "Rivojlanish va shoh xavfsizligini birga baholang.",
            "Kichik repertuarni o‘z partiyalaringiz bilan boyiting.",
        ],
        "links": [
            {"title": "Debyut darslari", "to": "/learn?stage=debyut", "icon": "GraduationCap"},
            {"title": "Doskada variant sinash", "to": "/analysis", "icon": "Focus"},
        ],
    },
    {
        "slug": "xatodan-rejaga",
        "title": "Partiya tahlili va mashq rejasi",
        "summary": "Dastur bahosidan amaliy xulosaga: uch vaziyat, ikki nomzod, bitta mashq.",
        "category": "Tahlil",
        "icon": "Focus",
        "color": "#ccdbe8",
        "minutes": 6,
        "sections": [
            section(
                "Avval o‘zingizga savol bering",
                "Partiya tugagach, xotirangiz yangi paytda eng muhim uch joyni belgilang: rejangiz yo‘qolgan vaziyat, uzoq o‘ylagan qaror va natija o‘zgargan joy. Faqat eng katta dastur belgilagan xatoni topish bilan cheklanmang.\n\nO‘sha vaqtda nimani ko‘rganingizni yozing. Masalan: «Otni urib piyoda yutaman deb o‘yladim, lekin orqa qator tahdidini ko‘rmadim». Bu yozuv keyin natijani bilgan holda o‘zingizni ortiqcha ayblashdan ko‘ra foydaliroq ma’lumot beradi.",
            ),
            section(
                "Dastur yordamisiz ikkita nomzod",
                "Muhim pozitsiyani tahlil doskasida oching. Siz o‘ynagan yurishga bitta muqobil toping va ikkala variantda raqibning eng kuchli javobini hisoblang. Yurishlar ro‘yxatini bosib avvalgi vaziyatga qaytishingiz, so‘ng o‘z variantingizni yurishingiz mumkin.\n\nHisobingiz yetmagan joyni aniq belgilang: bir oraliq shax berishni o‘tkazib yubordingizmi yoki variant oxiridagi pozitsiyani noto‘g‘ri baholadingizmi? Bu ikkisi turli mashq talab qiladi.",
            ),
            section(
                "Hisobingizni Stockfish bilan tekshiring",
                "Tahlilni yoqqach, taklif qilingan uch variantni ko‘ring. Baho oq tomon nuqtai nazaridan ko‘rsatiladi: musbat son oq foydasiga, manfiy son qora foydasiga. M belgisi majburiy mot chizig‘ini bildiradi. Qisqa hisob natijasi yangi chuqurlikda o‘zgarishi mumkin.\n\nEng yaxshi yurishni doskada qo‘llang va raqib nima uchun eng oddiy himoyadan foydalana olmasligini tekshiring. Faqat baho raqamini ko‘chirib olish o‘rniga yurish qaysi muammoni hal qilayotganini tushuntiring.",
            ),
            section(
                "Bitta xatoni bitta mashqqa bog‘lang",
                "Qayd qilgan xatongizga mos mashq tanlang. Himoyasiz dona qolgan bo‘lsa, xavfsizlik tekshiruvi va himoyasiz donani topish mashqi; bog‘lash ko‘rinmagan bo‘lsa, shu mavzudagi masala; yutuqli endshpil boy berilgan bo‘lsa, o‘sha turdagi yakunni qayta o‘ynash.\n\nKeyingi partiyada tuzatiladigan bitta odat tanlang. Bir partiyadan o‘nta majburiyat chiqarish amalda unutilib ketadi. Bir hafta o‘tgach shu vaziyatga qaytib, yechimni dastur yordamisiz tushuntira olishingizni tekshiring.",
                [
                    "Xato sababi: nima ko‘rinmadi?",
                    "Mashq: qaysi ko‘nikma kerak?",
                    "Tekshiruv: bir haftadan keyin yana yechish.",
                ],
            ),
        ],
        "takeaways": [
            "Tahlilni o‘z fikringizdan boshlang.",
            "Raqamdan ko‘ra yurish sababini tushuning.",
            "Xulosani bajariladigan mashqqa aylantiring.",
        ],
        "links": [
            {"title": "Tahlil doskasini ochish", "to": "/analysis", "icon": "Focus"},
            {"title": "Xato masalalarga qaytish", "to": "/puzzles?mode=review", "icon": "RotateCcw"},
        ],
    },
    {
        "slug": "endshpil-hisoblash",
        "title": "Endshpilni hisoblash",
        "summary": "Faol shoh, piyoda poygasi va patdan ehtiyot bo‘lish uchun amaliy yo‘l.",
        "category": "Endshpil",
        "icon": "Flag",
        "color": "#dfd5e8",
        "minutes": 6,
        "sections": [
            section(
                "Shohni o‘yinga qaytaring",
                "Kam dona qolganida shoh faqat himoyalanadigan dona emas. U piyodani qo‘llab-quvvatlaydi, raqib shohini cheklaydi va o‘tkinchi piyodani to‘xtatadi. Lekin faol katakka borishda raqibning hujum kataklariga kirish qonuniy emas.\n\nShohni markazga olib chiqishdan oldin aniq xavflarni tekshiring. Rux yoki farzin hali faol bo‘lsa, shohga beriladigan ketma-ket shaxlar rejangizni buzishi mumkin. Endshpil ham avval xavfsizlik, keyin faollik bilan boshlanadi.",
            ),
            section(
                "Piyoda poygasini yurish bilan sanang",
                "«Mening piyodam yaqinroq» degan taassurot yetarli emas. Aylanishgacha necha yurish borligini, navbat kimdaligini va birinchi yurishda ikki katak yurish imkonini hisoblang. Aylangan dona shax berib chiqishi keyingi yurishlar tartibini ham o‘zgartiradi.\n\nRaqib shohi piyodangizga yetib keladimi, degan savolni doskada tekshiring. Piyoda kvadrati qoidasini yordamchi vosita sifatida ishlatish mumkin, lekin yo‘ldagi donalar va shohning kesib o‘tadigan hujum kataklarini hisobdan chiqarib yubormang.",
            ),
            section(
                "Oppozitsiyada navbat hal qilishi mumkin",
                "Shohlar bir chiziqda, o‘rtada bitta katak qolganida yurish navbati muhim bo‘ladi. Qaysi tomon yo‘l berishga majbur ekanini ko‘ring. Piyoda bilan kutish yurishi mavjud bo‘lsa, navbat tartibi o‘zgarishi mumkin.\n\nFaqat shohlarning ko‘rinishiga qarab pozitsiyani yutuq deb baholamang. Piyodaning ustuni, shohning oldinda yoki orqada turishi va chet piyodaga xos duranglar ham hisobga olinadi. Darsdagi pozitsiyani navbatni o‘zgartirib solishtirish farqni tushunishga yordam beradi.",
            ),
            section(
                "Ustunlikni g‘alabaga aylantirish",
                "Rux va shoh bilan raqib shohiga qarshi o‘ynaganda rux bilan bir qator yoki ustunni kesing, o‘z shohingizni yaqinlashtiring, keyin maydonni bosqichma-bosqich qisqartiring. Ruxni raqib shohi bepul oladigan joyga qo‘ymang.\n\nFarzin bilan mot qo‘yishda ayniqsa patni tekshiring. Raqib shohi shaxda bo‘lmasa va boshqa qonuniy yurish qolmasa, ustun materialga qaramay durang bo‘ladi. Har cheklov yurishidan keyin raqibning kamida bitta yurishi qolganini yoki aniq mot borligini ko‘ring.",
                [
                    "Raqib shohining maydonini cheklash.",
                    "O‘z shohini yordamga olib kelish.",
                    "Oxirgi yurishda mot va patni ajratish.",
                ],
            ),
        ],
        "takeaways": [
            "Piyoda poygasida navbatni ham sanang.",
            "Shoh faolligi material bilan birga baholanadi.",
            "Yutuqli vaziyatda ham pat tekshiruvi qoladi.",
        ],
        "links": [
            {"title": "Endshpil darslari", "to": "/learn?stage=endshpil", "icon": "GraduationCap"},
            {"title": "Rux bilan mot missiyasi", "to": "/games", "icon": "Flag"},
        ],
    },
    {
        "slug": "vaqtni-boshqarish",
        "title": "Partiyada vaqtni boshqarish",
        "summary": "Vaqt nazoratini tanlash, muhim qarorlarga vaqt ajratish va shoshilishni kamaytirish.",
        "category": "Amaliyot",
        "icon": "Clock3",
        "color": "#e8d9c3",
        "minutes": 5,
        "sections": [
            section(
                "10 + 5 nimani anglatadi?",
                "Bu formatda har bir tomon o‘n daqiqadan boshlaydi va o‘z yurishini tugatganda besh soniya qo‘shiladi. Qo‘shimcha soniyalar uzoq partiyada yordam beradi, lekin boshlang‘ich vaqtni to‘g‘ri taqsimlash o‘rnini bosmaydi. Rokirovka’dagi onlayn partiyalarda soatni server hisoblaydi.\n\nYangi o‘rganayotgan bo‘lsangiz, faqat bir daqiqalik o‘yin bilan cheklanmaslikka harakat qiling. Qarorning sababini o‘ylashga vaqt beradigan format tanlang. Natijadan keyin o‘sha qarorni tahlil qilish ham osonroq bo‘ladi.",
            ),
            section(
                "Har yurish bir xil vaqt talab qilmaydi",
                "Majburiy olishga qaytarib olish bilan yangi piyoda qurilishini tanlash bir xil qaror emas. Shohingiz xavfga tushgan, material qurbon qilinadigan yoki endshpilga o‘tiladigan vaziyatda ko‘proq hisob kerak bo‘lishi mumkin.\n\nOddiy pozitsiyada ham avtomatik yurmang. Qisqa xavfsizlik tekshiruvi qolsin. Lekin tanish va qonuniy qaytarib olishda oldingi hisobni boshidan yana uzoq takrorlash vaqtni behuda olishi mumkin.",
            ),
            section(
                "Soat kamayganda rejani soddalashtiring",
                "Vaqt oz bo‘lganda bajariladigan reja tanlang. Raqibning eng aniq tahdidini yo‘qoting, himoyasiz donalarni tekshiring va hisoblay oladigan variantni afzal ko‘ring. Bu har qanday donani almashtirish yoki avtomatik durangga intilish degani emas.\n\nRaqibni faqat soatdan yutishga umid qilib qonuniy bo‘lmagan yurish yoki xavfli taxmin qilmang. Kompyuterga qarshi mashqda kerak bo‘lsa uzunroq vaqt nazoratiga qayting. Tezlikni alohida Storm yoki koordinata mashqi bilan sinashingiz mumkin.",
            ),
            section(
                "Partiyadan keyin soatni ham tahlil qiling",
                "Qayerda ko‘p vaqt ketganini eslang. Pozitsiyani tushunmaganingiz uchunmi, variantlarni tartibsiz aylantirganingiz uchunmi yoki oldin ko‘rgan chiziqni qayta-qayta hisoblaganingiz uchunmi? Sabablar turlicha.\n\nKeyingi mashg‘ulotga sababga mos vazifa belgilang. Debyutdagi reja tushunarsiz bo‘lsa, odatiy pozitsiyani ko‘ring. Nomzodlar tartibsiz bo‘lsa, avval uchta nomzodni yozib, keyin hisoblashni sinang. Faqat «tezroq o‘ynashim kerak» degan xulosa yetarli emas.",
            ),
        ],
        "takeaways": [
            "Mashg‘ulot uchun fikrlashga vaqt beradigan format tanlang.",
            "Murakkab qaror va majburiy javobni ajrating.",
            "Soatdagi xatoni uning sababiga bog‘lang.",
        ],
        "links": [
            {"title": "Partiya boshlash", "to": "/play", "icon": "Swords"},
            {"title": "Tezkor masala mashqi", "to": "/puzzles?mode=storm", "icon": "Zap"},
        ],
    },
    {
        "slug": "turnirga-tayyorgarlik",
        "title": "Do‘stona turnirga tayyorgarlik",
        "summary": "Ro‘yxatdan o‘tishdan tur yakunigacha: nimalarni oldindan tekshirish kerak?",
        "category": "Amaliyot",
        "icon": "Trophy",
        "color": "#e8dfb5",
        "minutes": 5,
        "sections": [
            section(
                "Format va vaqtni oldindan biling",
                "Turnirning nechta turdan iboratligi, vaqt nazorati va keyingi tur qachon boshlanishini ko‘ring. Rokirovka’dagi do‘stona turnirda turlarni tashkilotchi boshqaradi. Barcha joriy partiyalar tugagach keyingi tur ochiladi.\n\nQurilmangiz va internetni oldindan tekshiring. Tashkilotchi turnirni boshlaganda soat ishlaydi; shuning uchun faqat ro‘yxatdan o‘tib boshqa ishga ketib qolmang. Turnir sahifasidagi «Partiyaga o‘tish» havolasi shaxsiy doskangizni ochadi.",
            ),
            section(
                "Jadvalni to‘g‘ri o‘qing",
                "Bu platformada g‘alaba bir, durang yarim ochko beradi. Ishtirokchilar soni toq bo‘lsa, bir ishtirokchi shu turda raqibsiz qoladi va bir ochko oladi. Birinchi saralash ochko, undan keyin Buxgolts va g‘alabalar bo‘yicha amalga oshiriladi.\n\nBuxgolts raqiblaringiz to‘plagan ochkolarga bog‘liq qo‘shimcha ko‘rsatkichdir. Bu yerda uning oddiy yig‘indi varianti qo‘llanadi. Boshqa turnirlarning qo‘shimcha ko‘rsatkichlari farq qilishi mumkin, shuning uchun tashqi musobaqaning o‘z nizomini o‘qing.",
            ),
            section(
                "Tur oralig‘ida nimani qilish kerak?",
                "Tugagan partiyani darhol boshidan oxirigacha chuqur tahlil qilish o‘rniga keyin ko‘riladigan bitta vaziyatni belgilang. Ko‘zingizni doskadan uzing, biroz dam oling va keyingi turga qayting.\n\nOldingi natija keyingi partiyani belgilab bermaydi. Yutqazgan bo‘lsangiz ham har yurishda avvalgi xavfsizlik tekshiruvini bajaring. Yutgan bo‘lsangiz ham birinchi qarorlarni haddan tashqari tezlashtirmang.",
            ),
            section(
                "Turnirdan keyin uchta xulosa",
                "Natija jadvalini saqlab qo‘yishdan tashqari o‘z o‘yiningizga ham qayting. Qaysi vaziyat turi ko‘p uchradi? Soat qayerda yetishmadi? Qaysi bir yaxshi odat yordam berdi? Faqat yomon yurishlarni emas, ishlagan qarorlarni ham qayd qiling.\n\nKeyingi hafta uchun bitta mavzu tanlang va unga dars, masala hamda bitta amaliy partiyani bog‘lang. Turnir shunchaki yakuniy o‘rin emas, keyingi mashg‘ulot yo‘nalishini topish imkonidir.",
                [
                    "Bitta takrorlangan xato.",
                    "Bitta yaxshi ishlagan odat.",
                    "Keyingi hafta uchun bitta mavzu.",
                ],
            ),
        ],
        "takeaways": [
            "Boshlanish paytida doska yonida bo‘ling.",
            "Vaqt nazorati va saralash tartibini oldindan biling.",
            "Natijani keyingi mashg‘ulot rejasiga aylantiring.",
        ],
        "links": [
            {"title": "Turnirlarni ko‘rish", "to": "/tournaments", "icon": "Trophy"},
            {"title": "Partiya tahlili bo‘yicha qo‘llanma", "to": "/guides/xatodan-rejaga", "icon": "Focus"},
        ],
    },
]

EXTRA_RESOURCES = [
    {
        "slug": "lichess-basics",
        "title": "Lichess — shaxmat asoslari",
        "kind": "course",
        "author": "Lichess",
        "description": "Donalar yurishi, olish, shoh va motni interaktiv doskada mashq qilish. Eng birinchi qadamlar uchun bepul qo‘shimcha manba.",
        "level": "Boshlang‘ich",
        "language": "Turli tillar",
        "url": "https://lichess.org/learn",
        "topics": ["Qoidalar", "Interaktiv"],
        "color": "#c7d8ad",
    },
    {
        "slug": "lichess-practice",
        "title": "Lichess — taktika va endshpil",
        "kind": "course",
        "author": "Lichess",
        "description": "Bog‘lash, qo‘sh hujum, mot usullari va asosiy yakunlarni interaktiv vaziyatlarda mustahkamlash. Darsdan keyingi amaliyot uchun.",
        "level": "O‘rta",
        "language": "Turli tillar",
        "url": "https://lichess.org/practice",
        "topics": ["Taktika", "Endshpil"],
        "color": "#c7d6e5",
    },
    {
        "slug": "lichess-coordinates",
        "title": "Lichess — koordinatalar",
        "kind": "course",
        "author": "Lichess",
        "description": "Doska kataklarini tez tanish va a–h, 1–8 tizimiga ko‘nikish uchun qisqa mashq. Notatsiya o‘qishni osonlashtiradigan qo‘shimcha trening.",
        "level": "Boshlang‘ich",
        "language": "Turli tillar",
        "url": "https://lichess.org/training/coordinate",
        "topics": ["Koordinatalar", "Diqqat"],
        "color": "#e4d3b1",
    },
]

EXTRA_TERMS = [
    (
        "Kompensatsiya",
        "Compensation",
        "Компенсация",
        "Berilgan material evaziga olinadigan pozitsion imkoniyat: faol donalar, shohga hujum yoki kuchli o‘tkinchi piyoda. Ustunlik davomli yoki vaqtinchaligini tekshirish kerak.",
    ),
    (
        "Temp",
        "Tempo",
        "Темп",
        "Rejani amalga oshirishda sarflanadigan bitta yurish. Raqibni foydali bo‘lmagan javobga majbur qilib rivojlanish uchun vaqt yutish mumkin.",
    ),
    (
        "Oraliq yurish",
        "Zwischenzug",
        "Промежуточный ход",
        "Kutilgan qaytarib olishdan oldin bajariladigan kuchli yurish. Masalan, avval shax berib, keyin osilib turgan donani olish.",
    ),
    (
        "Sanchqi",
        "Fork",
        "Вилка",
        "Bitta dona bilan bir vaqtda ikki yoki undan ortiq nishonga hujum. Ot, piyoda va boshqa donalar ham sanchqi qilishi mumkin.",
    ),
    (
        "Zaif katak",
        "Weak square",
        "Слабое поле",
        "Piyoda bilan himoyalash qiyin bo‘lgan va raqib dona joylashtirishi mumkin bo‘lgan katak. Uning ahamiyati atrofdagi donalarga bog‘liq.",
    ),
    (
        "Tayanch katak",
        "Outpost",
        "Форпост",
        "Raqib piyodalari quvib chiqara olmaydigan, dona uchun foydali oldingi katak. Ko‘pincha o‘z piyodasi bilan qo‘llab-quvvatlanadi.",
    ),
    (
        "Ikki fil",
        "Bishop pair",
        "Два слона",
        "Ikki rangli diagonallarga ta’sir qiladigan ikki fil ustunligi. Ochiq pozitsiyada kuchli bo‘lishi mumkin, lekin har doim avtomatik yutuq emas.",
    ),
    (
        "Izolyatsiyalangan piyoda",
        "Isolated pawn",
        "Изолированная пешка",
        "Qo‘shni ustunlarda o‘z piyodasi bo‘lmagan piyoda. Uni boshqa piyoda bilan himoyalash mumkin emas.",
    ),
    (
        "Qo‘sh piyodalar",
        "Doubled pawns",
        "Сдвоенные пешки",
        "Bir ustunda turgan bir tomonga tegishli ikki piyoda. Ularning kuchli va zaif tomonlari pozitsiyaga qarab baholanadi.",
    ),
    (
        "Piyoda zanjiri",
        "Pawn chain",
        "Пешечная цепь",
        "Bir-birini diagonal bo‘ylab himoya qilayotgan piyodalar tuzilmasi. Zanjirning tagidagi piyoda muhim nishon bo‘lishi mumkin.",
    ),
    (
        "Yarim ochiq ustun",
        "Half-open file",
        "Полуоткрытая линия",
        "Bir tomonning piyodasi qolmagan, lekin raqib piyodasi mavjud ustun. Rux shu ustunda raqib piyodasiga bosim berishi mumkin.",
    ),
    (
        "Blokada",
        "Blockade",
        "Блокада",
        "Raqib piyodasi oldidagi katakni dona bilan band qilib, uning oldinga yurishini to‘xtatish.",
    ),
    (
        "Himoyachini chalg‘itish",
        "Deflection",
        "Отвлечение",
        "Muhim katak yoki donani himoya qilayotgan raqib donasini boshqa vazifaga majbur qilish g‘oyasi.",
    ),
    (
        "O‘ta yuklangan dona",
        "Overloaded piece",
        "Перегруженная фигура",
        "Bir vaqtning o‘zida bajarishi kerak bo‘lgan himoya vazifalari juda ko‘p dona. Bir tahdidga javob berganda boshqasi ochilib qolishi mumkin.",
    ),
    (
        "Rux, fil yoki otga aylantirish",
        "Underpromotion",
        "Слабое превращение",
        "Piyodani farzinga emas, rux, fil yoki otga aylantirish. Ba’zan shax berish, mot yoki patdan qochish uchun kerak bo‘ladi.",
    ),
    (
        "Takroriy shax",
        "Perpetual check",
        "Вечный шах",
        "Raqib shohiga ketma-ket shax berib, uning qochib ketishiga yo‘l qo‘ymaslik g‘oyasi. Durang amaldagi takrorlanish kabi qoidalar orqali qayd etiladi.",
    ),
    (
        "Buxgolts",
        "Buchholz",
        "Бухгольц",
        "Turnirda teng ochkoli ishtirokchilarni ajratishda ishlatiladigan, raqiblar ochkolariga asoslangan ko‘rsatkich. Aniq hisoblash turi musobaqa nizomiga bog‘liq.",
    ),
]
