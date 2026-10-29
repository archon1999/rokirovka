"""Small, explainable practice plan based on untimed attempts and saved lessons."""

from collections import defaultdict
from datetime import timedelta

from django.db.models import Q
from django.utils import timezone

from .models import PuzzleAttempt, StudyLesson, StudySession
from .services import THEMES


def topic_statistics(user):
    counts, seen = defaultdict(lambda: [0, 0]), set()
    attempts = (
        PuzzleAttempt.objects.filter(
            user=user,
            run__mode__in=["practice", "review", "daily"],
            created_at__gte=timezone.now() - timedelta(days=30),
        )
        .select_related("puzzle")
        .order_by("-created_at")[:300]
    )
    for attempt in attempts:
        if attempt.puzzle_id in seen:
            continue
        seen.add(attempt.puzzle_id)
        for topic in set(attempt.puzzle.themes) & (THEMES.keys() - {"all"}):
            counts[topic][0] += 1
            counts[topic][1] += int(attempt.solved)
    return sorted(
        [
            {
                "key": key,
                "title": THEMES[key],
                "attempts": total,
                "solved": solved,
                "accuracy": round(100 * solved / total),
                "enough": total >= 5,
            }
            for key, (total, solved) in counts.items()
        ],
        key=lambda row: (not row["enough"], row["accuracy"], -row["attempts"]),
    )


def learning_plan(user, next_lesson=None):
    from apps.academy.models import LessonProgress

    today, now = timezone.localdate(), timezone.now()
    stats = topic_statistics(user)
    weak = next((row for row in stats if row["enough"] and row["accuracy"] < 80), None)
    sessions = list(StudySession.objects.filter(user=user).select_related("lesson").order_by("-updated_at"))
    unfinished = next((session for session in sessions if not session.finished), None)
    latest, due = set(), None
    for session in sessions:
        identity = (session.lesson_id, session.source_game_id)
        if identity in latest:
            continue
        latest.add(identity)
        if (
            session.finished
            and session.review_due
            and session.review_due <= now
            and session.lesson_id
            and session.lesson.is_published
        ):
            due = session
            break
    completed = {session.lesson_id for session in sessions if session.finished}
    master = (
        StudyLesson.objects.filter(is_published=True, kind="master")
        .exclude(pk__in=[pk for pk in completed if pk])
        .first()
    )
    today_done = [
        session
        for session in sessions
        if session.finished and timezone.localdate(session.updated_at) == today
    ]
    today_master = next(
        (session for session in today_done if session.lesson_id and session.lesson.kind == "master"), None
    )
    today_study = next(
        (session for session in today_done if not session.lesson_id or session.lesson.kind != "master"), None
    )
    today_lesson = (
        LessonProgress.objects.filter(user=user)
        .filter(Q(completed_at__date=today) | Q(reviewed_at__date=today))
        .select_related("lesson")
        .first()
    )
    first = None
    if unfinished:
        slug = unfinished.lesson.slug if unfinished.lesson_id else "game-review"
        first = {
            "title": unfinished.title,
            "description": "Qolgan vaziyatdan davom eting.",
            "url": f"/studies/{slug}?run={unfinished.pk}",
            "kind": "Davom ettirish",
        }
    elif today_study or today_lesson:
        first = {
            "title": today_study.title if today_study else today_lesson.lesson.title,
            "description": "Bugungi o‘quv qadami bajarildi.",
            "kind": "Dars",
            "url": "/studies" if today_study else f"/learn/{today_lesson.lesson.slug}",
            "done": True,
        }
    elif due:
        first = {
            "title": due.title,
            "description": "O‘tilgan vaziyatlarni ishorasiz qayta yechib ko‘ring.",
            "url": f"/studies/{due.lesson.slug}",
            "kind": "Takrorlash",
        }
    elif weak:
        first = {
            "title": weak["title"],
            "description": f"{weak['attempts']} vaziyatdan {weak['solved']} tasi to‘g‘ri yechilgan. Avval g‘oyani qayta ko‘ring.",
            "url": "/studies?kind=endgame" if weak["key"] == "endgame" else "/guides/taktik-naqshlar",
            "kind": "Mavzuni tushunish",
        }
    elif next_lesson:
        first = {
            "title": next_lesson.title,
            "description": next_lesson.summary,
            "url": f"/learn/{next_lesson.slug}",
            "kind": "Navbatdagi dars",
        }
    else:
        first = {
            "title": "Endshpilni mustahkamlang",
            "description": "Asosiy katak, oppozitsiya yoki ruxli endshpilni tanlang.",
            "url": "/studies?kind=endgame",
            "kind": "Amaliy dars",
        }
    puzzle_done = (
        PuzzleAttempt.objects.filter(user=user, created_at__date=today, run__mode="practice").count() >= 5
    )
    master_done = bool(today_master)
    if today_master:
        master = today_master.lesson
    steps = [
        {"done": False, **first},
        {
            "title": f"5 ta {weak['title'].lower()} mashqi" if weak else "5 ta o‘z darajangizdagi mashq",
            "description": "Shoshilmasdan hisoblang. Birinchi urinishni mustaqil bajaring.",
            "url": "/puzzles?mode=practice&count=5" + (f"&theme={weak['key']}" if weak else ""),
            "kind": "Mashq",
            "done": puzzle_done,
        },
        {
            "title": master.title if master else "Mashhur partiyadan o‘rganing",
            "description": "Ustaning qarorlarini doskada mustaqil toping.",
            "url": f"/studies/{master.slug}" if master else "/studies?kind=master",
            "kind": "Partiya",
            "done": master_done,
        },
    ]
    return {
        "date": str(today),
        "steps": steps,
        "topics": stats,
        "basis": "So‘nggi 30 kundagi 300 tagacha vaqtsiz urinish. Har bir vaziyatning oxirgi urinishi hisoblanadi; mavzu tanlash uchun kamida 5 ta vaziyat kerak.",
    }
