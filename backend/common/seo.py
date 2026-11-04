"""Public document metadata and crawl discovery; never includes session data."""

import html
import json
import re
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
from uuid import UUID
from xml.etree.ElementTree import Element, SubElement, tostring

from django.conf import settings
from django.http import HttpResponse, JsonResponse
from django.views.decorators.http import require_GET, require_safe

from apps.academy.models import Guide, Lesson
from apps.archive.models import Event, MasterGame, Player
from apps.training.models import StudyLesson

ORIGIN = "https://rokirovka.uz"
IMAGE = ORIGIN + "/brand/rokirovka-avatar-v1.png"
PAGES = {
    "/": (
        "Rokirovka — o‘zbekcha shaxmat",
        "Shaxmatni o‘zbekcha o‘rganing: interaktiv darslar, taktik masalalar, mashhur partiyalar va O‘zbekiston shaxmatchilarining natijalari.",
    ),
    "/learn": (
        "Shaxmat darslari va boshlang‘ich yo‘l xaritasi",
        "Shaxmat qoidalaridan hisoblashgacha: dona yurishlari, xavfsizlik, taktika, endshpil va debyut bo‘yicha izchil interaktiv darslar.",
    ),
    "/guides": (
        "Shaxmat bo‘yicha o‘zbekcha qo‘llanmalar",
        "Notatsiya, taktika, debyut, endshpil va partiya tahlili: tushuntirishlar, doskadagi misollar va mustaqil mashq savollari.",
    ),
    "/studies": (
        "Doska ustida shaxmat o‘rganish",
        "Haqiqiy partiyalar va endshpil vaziyatlaridagi yurishlarni doskada sinang. Savollar, tushuntirishlar va manbali partiya yozuvlari.",
    ),
    "/puzzles": (
        "Shaxmat masalalari, Puzzle Storm va Streak",
        "O‘z darajangizda taktik masalalar yeching, Puzzle Storm va Streak’da mashq qiling, xatolarni qayta ishlang.",
    ),
    "/puzzles/race": (
        "Do‘stlar bilan shaxmat masalalari poygasi",
        "Bir xil masalalarni vaqtga yeching. Do‘stlarni taklif eting va jonli poyga jadvalida natijalarni solishtiring.",
    ),
    "/play": (
        "Onlayn shaxmat o‘ynash",
        "Stockfish bilan mashq qiling, do‘stingizni taklif eting yoki bir qurilmada shaxmat o‘ynang. Rang va vaqt nazoratini o‘zingiz tanlang.",
    ),
    "/analysis": (
        "Shaxmat tahlil doskasi — Stockfish 19",
        "PGN yoki FEN oching, variantlarni saqlab sinang va Stockfish 19 bilan pozitsiyani tahlil qiling. Bir nechta kuchli davomni solishtiring.",
    ),
    "/library": (
        "Shaxmat kitoblari va o‘quv adabiyotlari",
        "Boshlang‘ich va tajribali shaxmatchilar uchun tanlangan kitoblar, mualliflar, o‘qish vazifalari va qonuniy manbalarga havolalar.",
    ),
    "/glossary": (
        "Shaxmat atamalari — o‘zbekcha, inglizcha va ruscha",
        "Shaxmat atamalarining uch tildagi nomlari va o‘zbekcha izohlari: rokirovka, en passant, taktika, endshpil va FIDE unvonlari.",
    ),
    "/games": (
        "Shaxmat uchun o‘quv o‘yinlari",
        "Dona yurishlari, kataklarni tanish va shaxmat ko‘nikmalarini interaktiv o‘quv o‘yinlarida mashq qiling.",
    ),
    "/master-games": (
        "Mashhur shaxmat partiyalari",
        "Tarixiy va zamonaviy mashhur partiyalar: jahon chempionlari, O‘zbekiston grossmeysterlari, rapid va blits. PGN’ni doskada ko‘ring.",
    ),
    "/uzbekistan": (
        "O‘zbekiston shaxmati — shaxmatchilar va natijalar",
        "O‘zbekiston shaxmatchilarining profillari, FIDE reytinglari, mashhur partiyalari va mavsumlar bo‘yicha manbali musobaqa natijalari.",
    ),
    "/ratings": (
        "Jahon FIDE reytinglari — klassik, rapid va blits",
        "FIDE Top 100: ochiq va ayollar reytinglari, klassik, rapid va blits yo‘nalishlari. Rasmiy oylik reyting va dastlabki hisob alohida ko‘rsatiladi.",
    ),
    "/tournaments": (
        "Jahon shaxmat turnirlari",
        "Davom etayotgan, bo‘lajak va tugagan shaxmat turnirlari, taqvim va O‘zbekiston shaxmatchilari natijalari.",
    ),
}


def clean(value, limit=180):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", str(value))).strip()[:limit]


def metadata(target):
    split = urlsplit(target)
    path = split.path.rstrip("/") or "/"
    query = parse_qs(split.query)
    title, description = PAGES.get(
        path,
        (
            "Sahifa topilmadi",
            "Bu manzildagi sahifa topilmadi. Rokirovka bosh sahifasidan kerakli bo‘limni tanlang.",
        ),
    )
    canonical = ORIGIN + path
    status, indexable = (200, True) if path in PAGES else (404, False)
    parent, schema = "/", None
    if path == "/analysis" and "master" in query and not ({"game", "fen"} & query.keys()):
        game = MasterGame.objects.filter(slug=query["master"][0]).first()
        if game:
            title = f"{game.white} — {game.black}: {game.details.get('title', 'partiya tahlili')}"
            description = game.summary
            canonical += "?" + urlencode({"master": game.slug})
            parent = "/master-games"
            schema = {
                "@type": "CreativeWork",
                "name": title,
                "description": clean(description),
                "inLanguage": "uz",
                "isAccessibleForFree": True,
                "citation": game.source_url,
            }
        else:
            status, indexable = 404, False
    elif path.startswith("/analysis") and query:
        indexable = False
    elif path.startswith(("/learn/", "/guides/", "/studies/", "/uzbekistan/players/", "/uzbekistan/events/")):
        options = [
            ("/learn/", Lesson.objects.filter(is_published=True), "/learn"),
            ("/guides/", Guide.objects.filter(is_published=True), "/guides"),
            ("/studies/", StudyLesson.objects.filter(is_published=True), "/studies"),
            ("/uzbekistan/players/", Player.objects.all(), "/uzbekistan"),
            ("/uzbekistan/events/", Event.objects.all(), "/uzbekistan"),
        ]
        for prefix, objects, parent_path in options:
            if not path.startswith(prefix):
                continue
            obj = objects.filter(slug=path[len(prefix) :]).first()
            if obj:
                status, indexable, parent = 200, True, parent_path
                title = obj.name if isinstance(obj, Player) else obj.title
                description = (
                    getattr(obj, "summary", None)
                    or getattr(obj, "intro", None)
                    or getattr(obj, "description", None)
                    or getattr(obj, "bio", "")
                )
                schema = {
                    "@type": "Person" if isinstance(obj, Player) else "Article",
                    "name": title,
                    "description": clean(description),
                    "url": canonical,
                }
                if isinstance(obj, Player):
                    indexable = obj.is_listed
                    schema["sameAs"] = [f"https://ratings.fide.com/profile/{obj.fide_id}"]
                else:
                    schema.update(headline=title, inLanguage="uz", isAccessibleForFree=True)
            break
    elif path in {"/login", "/register", "/dashboard"}:
        title = {"/login": "Kirish", "/register": "Ro‘yxatdan o‘tish", "/dashboard": "Mashg‘ulotlarim"}[path]
        status, indexable = 200, False
    elif path in {"/admin", "/admin/visitors"}:
        title, description = "Mehmonlar va tashriflar", "Rokirovka boshqaruv paneli."
        status, indexable = 200, False
    elif path == "/play/tournaments":
        title, status, indexable = "Do‘stona turnirlar", 200, False
    elif re.fullmatch(r"/(play|play/tournaments|review|tournaments|puzzles/race)/[a-fA-F0-9-]+", path):
        try:
            UUID(path.rsplit("/", 1)[-1])
            title, status = "Shaxmat mashg‘uloti", 200
        except ValueError:
            pass
    if query and path != "/analysis":
        indexable = False
    title = clean(title, 140)
    if not title.startswith("Rokirovka"):
        title += " — Rokirovka"
    graph = [
        {
            "@type": "WebSite",
            "@id": ORIGIN + "/#website",
            "name": "Rokirovka",
            "url": ORIGIN + "/",
            "inLanguage": "uz",
        }
    ]
    if indexable and path != "/":
        crumbs = [{"@type": "ListItem", "position": 1, "name": "Rokirovka", "item": ORIGIN + "/"}]
        if parent != "/":
            crumbs.append(
                {"@type": "ListItem", "position": 2, "name": PAGES[parent][0], "item": ORIGIN + parent}
            )
        crumbs.append(
            {
                "@type": "ListItem",
                "position": len(crumbs) + 1,
                "name": title.removesuffix(" — Rokirovka"),
                "item": canonical,
            }
        )
        graph.append({"@type": "BreadcrumbList", "itemListElement": crumbs})
    if schema and indexable:
        graph.append(schema)
    return {
        "title": title,
        "description": clean(description),
        "canonical": canonical,
        "robots": "index, follow, max-image-preview:large" if indexable else "noindex, follow",
        "image": IMAGE,
        "status": status,
        "structured": {"@context": "https://schema.org", "@graph": graph},
    }


def head_tags(meta):
    def esc(text):
        return html.escape(text, quote=True)

    tags = [
        f"<title>{esc(meta['title'])}</title>",
        f'<link rel="canonical" href="{esc(meta["canonical"])}" />',
    ]
    values = {
        "description": meta["description"],
        "robots": meta["robots"],
        "twitter:card": "summary_large_image",
        "twitter:title": meta["title"],
        "twitter:description": meta["description"],
        "twitter:image": meta["image"],
    }
    tags += [f'<meta name="{key}" content="{esc(value)}" />' for key, value in values.items()]
    values = {
        "og:type": "website",
        "og:site_name": "Rokirovka",
        "og:locale": "uz_UZ",
        "og:title": meta["title"],
        "og:description": meta["description"],
        "og:url": meta["canonical"],
        "og:image": meta["image"],
        "og:image:alt": "Rokirovka — o‘zbekcha shaxmat",
    }
    tags += [f'<meta property="{key}" content="{esc(value)}" />' for key, value in values.items()]
    safe_json = (
        json.dumps(meta["structured"], ensure_ascii=False)
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("&", "\\u0026")
    )
    tags.append(f'<script id="seo-structured" type="application/ld+json">{safe_json}</script>')
    return "\n".join(tags)


@require_safe
def document(request, path=""):
    template = Path(settings.FRONTEND_INDEX_PATH)
    if not template.is_file():
        return HttpResponse("Frontend build is not available.", status=503)
    meta = metadata(request.get_full_path())
    markup = template.read_text(encoding="utf8")
    markup = re.sub(r"<title>.*?</title>", "", markup, flags=re.S)
    markup = re.sub(r'<meta\s+name="description".*?/>', "", markup, flags=re.S)
    markup = markup.replace("</head>", head_tags(meta) + "\n</head>")
    response = HttpResponse(markup, status=meta["status"], content_type="text/html; charset=utf-8")
    response["Cache-Control"] = "no-cache"
    response["X-Robots-Tag"] = meta["robots"]
    return response


@require_GET
def descriptor(request):
    target = request.GET.get("path", "/")
    if not target.startswith("/") or target.startswith("//") or len(target) > 2048:
        return JsonResponse({"detail": "Invalid path"}, status=400)
    response = JsonResponse(metadata(target))
    response["Cache-Control"] = "public, max-age=60"
    response["X-Robots-Tag"] = "noindex"
    return response


@require_safe
def robots(request):
    return HttpResponse(
        "User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: " + ORIGIN + "/sitemap.xml\n",
        content_type="text/plain; charset=utf-8",
    )


@require_safe
def sitemap(request):
    paths = list(PAGES)
    for prefix, rows in [
        ("/learn/", Lesson.objects.filter(is_published=True)),
        ("/guides/", Guide.objects.filter(is_published=True)),
        ("/studies/", StudyLesson.objects.filter(is_published=True)),
        ("/uzbekistan/players/", Player.objects.filter(is_listed=True)),
        ("/uzbekistan/events/", Event.objects.all()),
    ]:
        paths += [prefix + slug for slug in rows.values_list("slug", flat=True)]
    paths += [
        "/analysis?" + urlencode({"master": slug})
        for slug in MasterGame.objects.values_list("slug", flat=True)
    ]
    root = Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for path in sorted(set(paths)):
        SubElement(SubElement(root, "url"), "loc").text = ORIGIN + path
    response = HttpResponse(
        tostring(root, encoding="utf-8", xml_declaration=True), content_type="application/xml; charset=utf-8"
    )
    response["Cache-Control"] = "public, max-age=300"
    return response
