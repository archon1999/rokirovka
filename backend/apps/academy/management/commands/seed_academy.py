import json

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.academy.models import GlossaryTerm, Guide, Lesson, Resource, Stage
from apps.academy.reading_data import EXTRA_RESOURCES, EXTRA_TERMS
from apps.academy.reading_enrichment import NEW_TERMS, all_guides
from apps.academy.seed_data import RESOURCES, STAGES, TERMS, build_lessons
from apps.academy.terminology import TERM_RENAMES, TITLE_TERMS
from apps.training.models import Puzzle


class Command(BaseCommand):
    help = "Idempotently import original lessons, exercises and curated resources. Learner records are preserved."

    @transaction.atomic
    def handle(self, *args, **options):
        stages = {}
        for i, (slug, title, subtitle, description, icon, color, objectives) in enumerate(STAGES):
            stages[slug], _ = Stage.objects.update_or_create(
                slug=slug,
                defaults={
                    "title": title,
                    "subtitle": subtitle,
                    "description": description,
                    "icon": icon,
                    "color": color,
                    "order": i + 1,
                    "objectives": objectives,
                },
            )
        for item in build_lessons():
            data = dict(item)
            slug = data.pop("slug")
            data["stage"] = stages[data["stage"]]
            Lesson.objects.update_or_create(slug=slug, defaults=data)
            for e in item["exercises"]:
                if e["rule"] == "mate":
                    Puzzle.objects.update_or_create(
                        key=f"original-{e['id']}",
                        defaults={
                            "fen": e["fen"],
                            "moves": e["moves"][:1],
                            "rating": 600,
                            "themes": ["mateIn1", "endgame"],
                            "explanation": e["explanation"],
                            "source": "original",
                            "source_url": "",
                        },
                    )
        for i, (slug, title, author, description, level, topics, language, url, color) in enumerate(
            RESOURCES
        ):
            Resource.objects.update_or_create(
                slug=slug,
                defaults={
                    "title": title,
                    "author": author,
                    "description": description,
                    "level": level,
                    "topics": topics,
                    "language": language,
                    "url": url,
                    "color": color,
                    "order": i,
                },
            )
        for previous, current in TERM_RENAMES.items():
            GlossaryTerm.objects.filter(term=previous).update(term=current)
        for term, english, russian, description in [*TERMS, *EXTRA_TERMS, *NEW_TERMS, *TITLE_TERMS]:
            GlossaryTerm.objects.update_or_create(
                term=term, defaults={"english": english, "russian": russian, "description": description}
            )
        snapshot = settings.BASE_DIR.parent / "content" / "puzzles.json"
        if snapshot.exists():
            Puzzle.objects.bulk_create(
                [Puzzle(**row) for row in json.loads(snapshot.read_text(encoding="utf-8"))],
                update_conflicts=True,
                unique_fields=["key"],
                update_fields=[
                    "fen",
                    "moves",
                    "rating",
                    "themes",
                    "explanation",
                    "source",
                    "source_url",
                    "popularity",
                ],
            )
        videos = [
            (
                "uzchess-videos",
                "UzChess — o‘zbekcha videodarslar",
                "UzChess",
                "O‘zbek tilidagi shaxmat darslari, partiya tahlillari va strategiya mavzulari. Rasmiy kanalning videolarini mavzu bo‘yicha tanlab ko‘ring.",
                "https://www.youtube.com/@uzchesss/playlists",
                "UZ",
                "#b9d7a4",
            ),
            (
                "lichess-videos",
                "Lichess video kutubxonasi",
                "Lichess hamjamiyati",
                "Turli murabbiylarning shaxmat videolari jamlangan katalog. Daraja va mavzu bo‘yicha manba tanlab, ko‘rgan g‘oyangizni doskada mashq qiling.",
                "https://lichess.org/video",
                "Turli tillar",
                "#a9becf",
            ),
        ]
        for i, (slug, title, author, description, url, language, color) in enumerate(videos):
            Resource.objects.update_or_create(
                slug=slug,
                defaults={
                    "kind": "video",
                    "title": title,
                    "author": author,
                    "description": description,
                    "url": url,
                    "language": language,
                    "color": color,
                    "level": "Barcha daraja",
                    "topics": ["Videodarslar"],
                    "order": 20 + i,
                },
            )
        for index, item in enumerate(EXTRA_RESOURCES):
            data = dict(item)
            slug = data.pop("slug")
            Resource.objects.update_or_create(slug=slug, defaults={**data, "order": 30 + index})
        for index, item in enumerate(all_guides()):
            data = dict(item)
            slug = data.pop("slug")
            Guide.objects.update_or_create(slug=slug, defaults={**data, "order": index})
        self.stdout.write(
            self.style.SUCCESS(
                f"{Stage.objects.count()} stages, {Lesson.objects.count()} lessons, {Resource.objects.count()} resources, {GlossaryTerm.objects.count()} terms."
            )
        )
