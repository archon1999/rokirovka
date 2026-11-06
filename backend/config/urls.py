from django.urls import path, re_path

from apps.academy import views as academy
from apps.accounts import views as accounts
from apps.accounts.admin_views import admin_dashboard, visitor_report
from apps.accounts.visits import record_visit
from apps.archive import views as archive
from apps.play import reviews, tournaments
from apps.play import views as play
from apps.training import drills, races, studies
from apps.training import views as training
from common import seo
from common.health import health

urlpatterns = [
    path("robots.txt", seo.robots),
    path("sitemap.xml", seo.sitemap),
    path("api/seo/", seo.descriptor),
    re_path(r"^admin(?:/visitors)?/?$", admin_dashboard),
    path("api/health/", health),
    path("api/session/", accounts.session_view),
    path("api/visits/", record_visit),
    path("api/admin/visitors/", visitor_report),
    path("api/session/guest/", accounts.guest),
    path("api/auth/register/", accounts.register),
    path("api/auth/login/", accounts.sign_in),
    path("api/auth/logout/", accounts.sign_out),
    path("api/preferences/", accounts.preferences),
    path("api/curriculum/", academy.curriculum),
    path("api/lessons/<slug:slug>/", academy.lesson_detail),
    path("api/lessons/<slug:slug>/answer/", academy.lesson_answer),
    path("api/lessons/<slug:slug>/review/", academy.lesson_review),
    path("api/resources/", academy.resources),
    path("api/bookmarks/", academy.bookmarks),
    path("api/glossary/", academy.glossary),
    path("api/guides/", academy.guides),
    path("api/guides/<slug:slug>/", academy.guide_detail),
    path("api/dashboard/", academy.dashboard),
    path("api/search/", academy.search),
    path("api/training/", training.catalog),
    path("api/training/start/", training.begin),
    path("api/training/runs/<uuid:pk>/", training.run_detail),
    path("api/training/runs/<uuid:pk>/move/", training.move),
    path("api/training/runs/<uuid:pk>/next/", training.next_puzzle),
    path("api/training/runs/<uuid:pk>/reveal/", training.reveal),
    path("api/games/", play.games),
    path("api/games/<uuid:pk>/", play.detail),
    path("api/games/<uuid:pk>/join/", play.join),
    path("api/games/<uuid:pk>/move/", play.move),
    path("api/games/<uuid:pk>/action/", play.action),
    path("api/games/<uuid:pk>/pgn/", play.pgn),
    path("api/analysis/", play.analyze),
    path("api/studies/", studies.catalog),
    path("api/studies/<slug:slug>/", studies.lesson_detail),
    path("api/study-sessions/<uuid:pk>/", studies.session_detail),
    path("api/study-sessions/<uuid:pk>/play/", studies.play_position),
    path("api/games/<uuid:pk>/review/", reviews.review_game),
    path("api/games/<uuid:pk>/review/practice/", reviews.practice_review),
    path("api/pgn/import/", play.import_pgn),
    path("api/matchmaking/", play.matchmaking),
    path("api/uzbekistan/", archive.overview),
    path("api/ratings/", archive.world_ratings),
    path("api/world-tournaments/", archive.world_tournaments),
    path("api/master-games/", archive.master_games),
    path("api/master-games/<slug:slug>/", archive.master_game),
    path("api/uzbekistan/players/<slug:slug>/", archive.player_detail),
    path("api/uzbekistan/events/<slug:slug>/", archive.event_detail),
    path("api/uzbekistan/games/<slug:slug>/", archive.master_game),
    path("api/races/", races.create),
    path("api/races/<uuid:pk>/", races.detail),
    path("api/races/<uuid:pk>/start/", races.start),
    path("api/drills/", drills.drills),
    path("api/drills/<uuid:pk>/", drills.drill_detail),
    path("api/drills/<uuid:pk>/answer/", drills.drill_answer),
    path("api/tournaments/", tournaments.collection),
    path("api/tournaments/<uuid:pk>/", tournaments.detail),
    path("api/tournaments/<uuid:pk>/advance/", tournaments.advance),
    path("api/tournaments/<uuid:pk>/cancel/", tournaments.cancel),
    path("api/tournaments/<uuid:pk>/pgn/", tournaments.pgn),
    re_path(r"^(?P<path>.*)$", seo.document),
]
