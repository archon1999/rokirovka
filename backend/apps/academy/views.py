from datetime import timedelta
from urllib.parse import urlencode

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from common.api import member

from .models import Bookmark, GlossaryTerm, Guide, Lesson, LessonProgress, Resource, Stage
from .reading_enrichment import GUIDE_RELATED, TERM_GUIDES
from .search import search_fields
from .services import answer_lesson, review_lesson
from .study_data import BOOK_NOTES, STAGE_PLANS


def lesson_summary(lesson):
    return {
        "slug": lesson.slug,
        "title": lesson.title,
        "summary": lesson.summary,
        "minutes": lesson.minutes,
        "order": lesson.order,
        "stage": lesson.stage.slug,
        "exercise_count": len(lesson.exercises),
    }


@api_view(["GET"])
def curriculum(request):
    progress = (
        {p.lesson_id: p for p in LessonProgress.objects.filter(user=request.user)}
        if request.user.is_authenticated
        else {}
    )
    stages = []
    for stage in Stage.objects.prefetch_related("lessons"):
        lessons = []
        for lesson in stage.lessons.filter(is_published=True):
            p = progress.get(lesson.pk)
            lessons.append(
                {
                    **lesson_summary(lesson),
                    "completed": bool(p and p.completed_at),
                    "solved_count": len(p.solved) if p else 0,
                    "review_due": p.review_due if p else None,
                }
            )
        stages.append(
            {
                "slug": stage.slug,
                "title": stage.title,
                "subtitle": stage.subtitle,
                "description": stage.description,
                "icon": stage.icon,
                "color": stage.color,
                "order": stage.order,
                "objectives": stage.objectives,
                "study_plan": STAGE_PLANS.get(stage.slug),
                "lessons": lessons,
            }
        )
    return Response(stages)


@api_view(["GET"])
def lesson_detail(request, slug):
    lesson = get_object_or_404(Lesson.objects.select_related("stage"), slug=slug, is_published=True)
    ordered = list(Lesson.objects.filter(is_published=True).select_related("stage"))
    index = next(i for i, item in enumerate(ordered) if item.pk == lesson.pk)
    p = (
        LessonProgress.objects.filter(user=request.user, lesson=lesson).first()
        if request.user.is_authenticated
        else None
    )
    return Response(
        {
            **lesson_summary(lesson),
            "stage_title": lesson.stage.title,
            "previous_lesson": lesson_summary(ordered[index - 1]) if index else None,
            "next_lesson": lesson_summary(ordered[index + 1]) if index + 1 < len(ordered) else None,
            "sections": lesson.sections,
            "sources": lesson.sources,
            "exercises": [{k: v for k, v in e.items() if k not in ("moves",)} for e in lesson.exercises],
            "progress": {
                "solved": p.solved if p else [],
                "completed": bool(p and p.completed_at),
                "review_due": p.review_due if p else None,
            },
        }
    )


@api_view(["POST"])
def lesson_answer(request, slug):
    user = member(request)
    lesson = get_object_or_404(Lesson, slug=slug, is_published=True)
    return Response(
        answer_lesson(user, lesson, request.data.get("exercise_id"), str(request.data.get("move", "")))
    )


@api_view(["POST"])
def lesson_review(request, slug):
    user = member(request)
    lesson = get_object_or_404(Lesson, slug=slug, is_published=True)
    answers = request.data.get("answers")
    if not isinstance(answers, dict):
        raise ValidationError("Javoblarni yuboring.")
    return Response(review_lesson(user, lesson, answers))


@api_view(["GET"])
def resources(request):
    saved = (
        set(Bookmark.objects.filter(user=request.user, kind="resource").values_list("slug", flat=True))
        if request.user.is_authenticated
        else set()
    )
    return Response(
        [
            {
                **{
                    f: getattr(r, f)
                    for f in [
                        "slug",
                        "kind",
                        "title",
                        "author",
                        "description",
                        "level",
                        "topics",
                        "language",
                        "url",
                        "sample_url",
                        "color",
                    ]
                },
                "saved": r.slug in saved,
                "study_note": BOOK_NOTES.get(r.slug),
            }
            for r in Resource.objects.all()
        ]
    )


@api_view(["GET", "POST"])
def bookmarks(request):
    user = member(request)
    if request.method == "GET":
        return Response(list(Bookmark.objects.filter(user=user).values("kind", "slug")))
    kind, slug = request.data.get("kind"), request.data.get("slug")
    model = {"lesson": Lesson, "resource": Resource, "guide": Guide}.get(kind)
    if not model or not model.objects.filter(slug=slug).exists():
        raise ValidationError("Saqlanadigan material topilmadi.")
    obj, created = Bookmark.objects.get_or_create(user=user, kind=kind, slug=slug)
    if not created:
        obj.delete()
    return Response({"saved": created})


@api_view(["GET"])
def glossary(request):
    published = set(Guide.objects.filter(is_published=True).values_list("slug", flat=True))
    terms = GlossaryTerm.objects.order_by("term").values("term", "english", "russian", "description")
    return Response(
        [
            {
                **term,
                "guide": TERM_GUIDES.get(term["term"])
                if TERM_GUIDES.get(term["term"]) in published
                else None,
            }
            for term in terms
        ]
    )


def guide_summary(guide, saved):
    return {
        **{
            field: getattr(guide, field)
            for field in ("slug", "title", "summary", "category", "icon", "color", "minutes")
        },
        "saved": guide.slug in saved,
        "example_count": sum(len(section.get("examples", [])) for section in guide.sections),
        "check_count": sum(bool(section.get("check")) for section in guide.sections),
    }


def saved_guides(user):
    return (
        set(Bookmark.objects.filter(user=user, kind="guide").values_list("slug", flat=True))
        if user.is_authenticated
        else set()
    )


@api_view(["GET"])
def guides(request):
    saved = saved_guides(request.user)
    return Response([guide_summary(guide, saved) for guide in Guide.objects.filter(is_published=True)])


@api_view(["GET"])
def guide_detail(request, slug):
    guide = get_object_or_404(Guide, slug=slug, is_published=True)
    saved = saved_guides(request.user)
    priorities = {slug: index for index, slug in enumerate(GUIDE_RELATED.get(guide.slug, []))}
    related = sorted(
        Guide.objects.filter(is_published=True).exclude(pk=guide.pk),
        key=lambda item: (
            priorities.get(item.slug, len(priorities)),
            item.category != guide.category,
            abs(item.order - guide.order),
            item.order,
        ),
    )[:3]
    return Response(
        {
            **guide_summary(guide, saved),
            "sections": guide.sections,
            "takeaways": guide.takeaways,
            "links": guide.links,
            "related": [guide_summary(item, saved) for item in related],
        }
    )


@api_view(["GET"])
def dashboard(request):
    from apps.play.models import Game
    from apps.training.learning_plan import learning_plan
    from apps.training.models import DrillAttempt, PuzzleAttempt, StudySession, TrainingRun

    user = member(request)
    today = timezone.localdate()
    attempts = PuzzleAttempt.objects.filter(user=user)
    completed = LessonProgress.objects.filter(user=user, completed_at__isnull=False)
    games = Game.objects.filter(white=user) | Game.objects.filter(black=user)
    finished_drills = DrillAttempt.objects.filter(user=user, finished=True)
    activity = []
    all_dates = set(attempts.values_list("created_at__date", flat=True)) | set(
        completed.values_list("completed_at__date", flat=True)
    )
    all_dates |= set(finished_drills.values_list("created_at__date", flat=True))
    all_dates |= set(
        StudySession.objects.filter(user=user, finished=True).values_list("updated_at__date", flat=True)
    )
    all_dates |= {
        day for day in games.filter(status="finished").values_list("ended_at__date", flat=True) if day
    }
    for offset in range(27, -1, -1):
        day = today - timedelta(days=offset)
        activity.append(
            {
                "date": str(day),
                "puzzles": attempts.filter(created_at__date=day).count(),
                "active": day in all_dates,
            }
        )
    streak = 0
    day = today if today in all_dates else today - timedelta(days=1)
    while day in all_dates:
        streak += 1
        day -= timedelta(days=1)
    recent = (
        LessonProgress.objects.filter(user=user, completed_at__isnull=True, lesson__is_published=True)
        .select_related("lesson__stage")
        .order_by("-updated_at")
        .first()
    )
    next_lesson = (
        recent.lesson
        if recent
        else Lesson.objects.filter(is_published=True)
        .exclude(pk__in=completed.values_list("lesson_id", flat=True))
        .select_related("stage")
        .first()
    )
    runs = TrainingRun.objects.filter(user=user)
    now = timezone.now()

    def history_item(run):
        return {
            "id": str(run.id),
            "mode": run.mode,
            "score": run.score,
            "mistakes": run.mistakes,
            "date": run.created_at,
            "finished": run.finished or bool(run.expires_at and run.expires_at <= now),
            "expires_at": run.expires_at,
            "url": f"/puzzles/race/{run.room_id}"
            if run.mode == "race" and run.room_id
            else f"/puzzles?mode={run.mode}&run={run.id}",
        }

    history = [history_item(run) for run in runs.order_by("-created_at")[:10]]
    active_run = (
        runs.filter(finished=False)
        .exclude(mode="race")
        .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
        .order_by("-created_at")
        .first()
    )
    mistakes = list(
        attempts.filter(solved=False)
        .order_by("-created_at")
        .values("puzzle__id", "puzzle__themes", "puzzle__rating", "created_at")[:20]
    )
    return Response(
        {
            "completed_lessons": completed.count(),
            "total_lessons": Lesson.objects.filter(is_published=True).count(),
            "puzzles_solved": attempts.filter(solved=True).count(),
            "today_solved": attempts.filter(solved=True, created_at__date=today).count(),
            "accuracy": round(100 * attempts.filter(solved=True).count() / attempts.count())
            if attempts.exists()
            else None,
            "streak": streak,
            "activity": activity,
            "history": history,
            "continue_training": history_item(active_run) if active_run else None,
            "mistakes": mistakes,
            "learning_plan": learning_plan(user, next_lesson),
            "review_lessons": [
                lesson_summary(p.lesson)
                for p in completed.select_related("lesson__stage").filter(review_due__lte=timezone.now())
            ],
            "continue_lesson": lesson_summary(next_lesson) if next_lesson else None,
            "games_played": games.filter(status="finished").count(),
            "drills_played": DrillAttempt.objects.filter(user=user, finished=True).count(),
            "storm_best": runs.filter(mode="storm").order_by("-score").values_list("score", flat=True).first()
            or 0,
        }
    )


@api_view(["GET"])
def search(request):
    query = request.query_params.get("q", "").strip()[:100]
    if len(query) < 2:
        return Response([])
    from apps.archive.models import Event, MasterGame, Player
    from apps.training.models import StudyLesson

    results = []
    for study in StudyLesson.objects.filter(search_fields(["title", "summary"], query), is_published=True)[
        :6
    ]:
        results.append({"title": study.title, "kind": "Interaktiv dars", "url": f"/studies/{study.slug}"})
    for guide in Guide.objects.filter(search_fields(["title", "summary"], query), is_published=True)[:8]:
        results.append({"title": guide.title, "kind": "Qo‘llanma", "url": f"/guides/{guide.slug}"})
    for lesson in Lesson.objects.filter(search_fields(["title", "summary"], query), is_published=True)[:12]:
        results.append({"title": lesson.title, "kind": "Dars", "url": f"/learn/{lesson.slug}"})
    for book in Resource.objects.filter(search_fields(["title", "author"], query))[:8]:
        results.append(
            {
                "title": book.title,
                "kind": "Kutubxona",
                "url": "/library?" + urlencode({"tab": book.kind, "q": book.title}),
            }
        )
    for player in Player.objects.filter(search_fields(["name"], query))[:6]:
        results.append(
            {"title": player.name, "kind": "Shaxmatchi", "url": f"/uzbekistan/players/{player.slug}"}
        )
    for event in Event.objects.filter(search_fields(["title"], query))[:6]:
        results.append({"title": event.title, "kind": "Turnir", "url": f"/uzbekistan/events/{event.slug}"})
    for game in MasterGame.objects.filter(
        search_fields(["white", "black", "summary", "details__title"], query)
    )[:8]:
        results.append(
            {
                "title": f"{game.white} — {game.black}",
                "kind": "Partiya",
                "url": f"/analysis?master={game.slug}",
            }
        )
    return Response(results)
