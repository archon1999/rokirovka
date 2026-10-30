import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import {
  Button,
  MenuItem,
  Pagination,
  TextField,
  Paper,
  ButtonBase,
} from "@mui/material";
import { Chessboard } from "react-chessboard";
import { Icon } from "../../shared/Icon";
import { SearchField } from "../../shared/SearchField";
import { Empty, ErrorMessage, Loading, PageIntro, Pill } from "../../shared/ui";
import { useResource } from "../../shared/useResource";
import {
  eras,
  speeds,
  gameMatches,
  gameYear,
  masterGameLink,
} from "./master-games";
import type { MasterGame, MasterGameCatalog } from "./types";
import { dateLabel } from "./UzbekistanPage";

const PAGE_SIZE = 8;
const collectionIcons: Record<string, string> = {
  "uzbek-wins": "Trophy",
  sacrifices: "Swords",
  "championship-finals": "Crown",
  "fast-chess": "Zap",
};

function GameCard({
  game,
  topics,
}: {
  game: MasterGame;
  topics: MasterGameCatalog["topics"];
}) {
  return (
    <Paper component="article" className="master-game-card">
      <div className="master-card-meta">
        <span className="master-card-year">{gameYear(game)}</span>
        <span>
          {game.collection === "uzbek" ? "O‘zbekiston" : "Jahon shaxmati"}
        </span>
        <span className="master-speed">
          {speeds.find((s) => s.value === game.details.speed)?.title}
        </span>
        <Pill>
          {game.result === "1/2-1/2" ? "½–½" : game.result.replace("-", "–")}
        </Pill>
      </div>
      <h2>
        <Link to={masterGameLink(game)}>
          {game.details.title || `${game.white} — ${game.black}`}
        </Link>
      </h2>
      <div className="master-card-players">
        <span>
          <i className="white-dot" />
          {game.white}
        </span>
        <span>
          <i className="black-dot" />
          {game.black}
        </span>
      </div>
      <p className="master-card-event">
        {game.event_title}
        {game.date && <> · {dateLabel(game.date)}</>}
      </p>
      <p className="master-card-summary">{game.summary}</p>
      {game.details.media_note && (
        <p className="master-card-media">{game.details.media_note}</p>
      )}
      <div className="master-card-topics">
        {game.details.topics?.map((slug) => (
          <span key={slug}>
            {topics.find((t) => t.slug === slug)?.title || slug}
          </span>
        ))}
        {game.details.ply_count && (
          <small>{Math.ceil(game.details.ply_count / 2)} yurish</small>
        )}
      </div>
      <div className="master-card-actions">
        {game.study_slug && (
          <Button
            component={Link}
            to={`/studies/${game.study_slug}`}
            variant="contained"
            size="small"
          >
            <Icon name="Target" size={16} /> O‘zingiz yuring
          </Button>
        )}
        <Button
          component={Link}
          to={masterGameLink(game)}
          variant="outlined"
          size="small"
        >
          <Icon name="Play" size={16} /> Partiyani ko‘rish
        </Button>
        {game.details.focus_ply !== undefined && (
          <Link className="text-link" to={masterGameLink(game, true)}>
            Muhim vaziyat <Icon name="ArrowRight" size={15} />
          </Link>
        )}
        <a
          className="master-source-link"
          href={game.source_url}
          target="_blank"
          rel="noreferrer"
          aria-label={`${game.details.title || game.white}: manba`}
        >
          <Icon name="ExternalLink" size={15} />
          <span>Manba</span>
        </a>
      </div>
    </Paper>
  );
}

export default function MasterGamesPage() {
  const { data, loading, error, reload } =
    useResource<MasterGameCatalog>("/master-games/");
  const [params, setParams] = useSearchParams();
  const collection = ["world", "uzbek"].includes(params.get("collection") || "")
    ? params.get("collection")!
    : "all";
  const q = params.get("q") || "";
  const series = data?.collections?.find(
    (item) => item.slug === params.get("series"),
  );
  const collectionOptions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = collectionOptions.current;
    const selected = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (list && selected && list.scrollWidth > list.clientWidth)
      list.scrollTo({ left: selected.offsetLeft, behavior: "instant" });
  }, [series?.slug]);
  const era = eras.some((e) => e.value === params.get("era"))
    ? params.get("era")!
    : "all";
  const topic = data?.topics.some((t) => t.slug === params.get("topic"))
    ? params.get("topic")!
    : "all";
  const speed = speeds.some((s) => s.value === params.get("speed"))
    ? params.get("speed")!
    : "all";
  const player = data?.players.some((p) => p.slug === params.get("player"))
    ? params.get("player")!
    : "all";
  const order = ["oldest", "newest"].includes(params.get("order") || "")
    ? params.get("order")!
    : "curated";
  const filtered = (data?.games || []).filter(
    (game) =>
      gameMatches(game, { q, collection, player, era, topic, speed }) &&
      (!series || series.games.includes(game.slug)),
  );
  if (order !== "curated")
    filtered.sort(
      (a, b) =>
        (a.year - b.year || (a.date || "").localeCompare(b.date || "")) *
        (order === "newest" ? -1 : 1),
    );
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const requestedPage = Number(params.get("page") || 1);
  const page = Number.isInteger(requestedPage)
    ? Math.max(1, Math.min(requestedPage, pageCount || 1))
    : 1;
  const displayed = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === "all" || value === "curated") next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    if (key === "collection" && value !== "uzbek") next.delete("player");
    if (key === "player" && value !== "all") next.set("collection", "uzbek");
    setParams(next, { replace: key === "q" });
  };
  const featured = data?.games.find(
    (game) => game.slug === "morphy-opera-1858",
  );
  const showFeature =
    featured &&
    !series &&
    !q &&
    collection === "all" &&
    topic === "all" &&
    era === "all" &&
    speed === "all" &&
    player === "all" &&
    page === 1;
  return (
    <>
      <PageIntro
        eyebrow="PARTIYALAR ARXIVI"
        title="Mashhur partiyalar"
        description="Tarixiy klassikalar, chempionlik finallari va mediada muhokama qilingan rapid hamda blits o‘yinlari. Partiyani ko‘ring, muhim vaziyatda o‘z davomingizni sinang."
        action={
          <Button component={Link} to="/master-games?era=21" variant="outlined">
            Zamonaviy partiyalar <Icon name="ArrowRight" size={16} />
          </Button>
        }
      />
      <ErrorMessage message={error} onRetry={reload} />
      {!!data?.collections?.length && (
        <section
          className="master-collections"
          aria-label="Mavzuli partiya to‘plamlari"
        >
          <div className="master-collections-heading">
            <span>Partiya to‘plamlari</span>
            <small>{data.collections.length} to‘plam</small>
          </div>
          <div className="master-collection-options" ref={collectionOptions}>
            {data.collections.map((item) => (
              <ButtonBase
                key={item.slug}
                className="master-collection-choice"
                aria-pressed={series?.slug === item.slug}
                onClick={() =>
                  update(
                    "series",
                    series?.slug === item.slug ? "all" : item.slug,
                  )
                }
              >
                <Icon name={collectionIcons[item.slug] || "Layers"} size={20} />
                <span className="master-collection-copy">
                  <strong>{item.title}</strong>
                  <small>{item.games.length} partiya</small>
                </span>
                <Icon
                  name={
                    series?.slug === item.slug ? "CheckCircle2" : "ChevronRight"
                  }
                  size={17}
                />
              </ButtonBase>
            ))}
          </div>
          {series && (
            <div className="master-collection-intro">
              <h2>{series.title}</h2>
              <p>{series.description}</p>
              <small>{series.goal}</small>
            </div>
          )}
        </section>
      )}
      {loading && <Loading count={2} />}
      {showFeature && (
        <Paper
          component="section"
          className="master-feature"
          aria-labelledby="master-feature-title"
        >
          <Link
            to={masterGameLink(featured, true)}
            className="master-feature-board"
            aria-label="Opera partiyasi: 16-yurish oldidagi vaziyatni ochish"
          >
            <div inert aria-hidden="true">
              <Chessboard
                options={{
                  id: "opera-preview",
                  position: featured.details.focus_fen,
                  allowDragging: false,
                  showNotation: false,
                  animationDurationInMs: 0,
                  darkSquareStyle: { backgroundColor: "#789780" },
                  lightSquareStyle: { backgroundColor: "#eef0dc" },
                  boardStyle: { borderRadius: 8, overflow: "hidden" },
                }}
              />
            </div>
            <span>
              Oq yuradi · 16-yurish oldidan{" "}
              <Icon name="ArrowUpRight" size={15} />
            </span>
          </Link>
          <div className="master-feature-copy">
            <span className="overline">BOSHLASH UCHUN · 1858</span>
            <h2 id="master-feature-title">17 yurishlik Opera partiyasi</h2>
            <p>
              Donalarni tez rivojlantirishning foydasini bitta qisqa partiyada
              ko‘ring. Morphy finalda vazirni beradi — lekin hujumni tugatish
              uchun unga ikkita faol dona yetadi.
            </p>
            <div>
              <Button
                component={Link}
                to={masterGameLink(featured)}
                variant="contained"
              >
                <Icon name="Play" size={17} /> Boshidan ko‘rish
              </Button>
              <Link className="text-link" to={masterGameLink(featured, true)}>
                Vaziyatdan boshlash <Icon name="ArrowRight" size={16} />
              </Link>
            </div>
          </div>
        </Paper>
      )}
      {data && (
        <>
          <div className="master-catalog-heading">
            <div className="segmented-control" aria-label="Partiyalar to‘plami">
              {[
                { value: "all", title: "Barchasi" },
                { value: "world", title: "Jahon" },
                { value: "uzbek", title: "O‘zbekiston" },
              ].map((c) => (
                <ButtonBase
                  type="button"
                  key={c.value}
                  aria-pressed={collection === c.value}
                  onClick={() => update("collection", c.value)}
                >
                  {c.title}
                  <span>
                    {c.value === "all"
                      ? data.games.length
                      : data.games.filter((g) => g.collection === c.value)
                          .length}
                  </span>
                </ButtonBase>
              ))}
            </div>
            <span className="muted">
              {data.games.length > 0
                ? `${Math.min(...data.games.map((g) => g.year))}–${Math.max(...data.games.map((g) => g.year))}`
                : "To‘plam"}
            </span>
          </div>
          <div className="master-filters">
            <SearchField
              label="Partiya yoki shaxmatchini topish"
              value={q}
              onChange={(v) => update("q", v)}
            />
            <TextField
              select
              label="Davr"
              value={era}
              size="small"
              onChange={(e) => update("era", e.target.value)}
            >
              {eras.map((e) => (
                <MenuItem key={e.value} value={e.value}>
                  {e.title}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Format"
              value={speed}
              size="small"
              onChange={(e) => update("speed", e.target.value)}
            >
              {speeds.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.title}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Mavzu"
              value={topic}
              size="small"
              onChange={(e) => update("topic", e.target.value)}
            >
              <MenuItem value="all">Barcha mavzular</MenuItem>
              {data.topics.map((t) => (
                <MenuItem key={t.slug} value={t.slug}>
                  {t.title}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Tartib"
              value={order}
              size="small"
              onChange={(e) => update("order", e.target.value)}
            >
              <MenuItem value="curated">Tavsiya tartibida</MenuItem>
              <MenuItem value="oldest">Avval eskilari</MenuItem>
              <MenuItem value="newest">Avval yangilari</MenuItem>
            </TextField>
          </div>
          {collection === "uzbek" && (
            <div
              className="master-player-filters"
              aria-label="O‘zbekiston shaxmatchilari"
            >
              <ButtonBase
                type="button"
                aria-pressed={player === "all"}
                onClick={() => update("player", "all")}
              >
                Barcha shaxmatchilar
              </ButtonBase>
              {data.players.map((p) => (
                <ButtonBase
                  type="button"
                  key={p.slug}
                  aria-pressed={player === p.slug}
                  onClick={() => update("player", p.slug)}
                >
                  {p.name}
                </ButtonBase>
              ))}
            </div>
          )}
          <div className="master-results-caption">
            <p role="status">
              {filtered.length} ta partiya
              {filtered.length > PAGE_SIZE &&
                ` · ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filtered.length)} ko‘rsatilmoqda`}
            </p>
            {(q ||
              series ||
              collection !== "all" ||
              player !== "all" ||
              era !== "all" ||
              topic !== "all" ||
              speed !== "all" ||
              order !== "curated") && (
              <Button
                size="small"
                color="inherit"
                onClick={() => setParams({})}
              >
                <Icon name="X" size={14} /> Filtrlarni tozalash
              </Button>
            )}
          </div>
          {filtered.length ? (
            <div className="master-game-grid">
              {displayed.map((game) => (
                <GameCard key={game.slug} game={game} topics={data.topics} />
              ))}
            </div>
          ) : (
            <Empty
              title="Partiya topilmadi"
              text="Ism, yil yoki boshqa mavzu bilan qidirib ko‘ring."
              onAction={() => setParams({})}
              action="Filtrlarni tozalash"
            />
          )}
          {pageCount > 1 && (
            <nav
              className="master-pagination"
              aria-label="Partiyalar sahifalari"
            >
              <Pagination
                count={pageCount}
                page={page}
                getItemAriaLabel={(type, item, selected) =>
                  type === "page"
                    ? `${item}-sahifa${selected ? ", tanlangan" : "ga o‘tish"}`
                    : {
                        next: "Keyingi sahifa",
                        previous: "Oldingi sahifa",
                        first: "Birinchi sahifa",
                        last: "Oxirgi sahifa",
                        "start-ellipsis": "Oldingi sahifalar",
                        "end-ellipsis": "Keyingi sahifalar",
                      }[type] || "Sahifa"
                }
                onChange={(_, p) => {
                  update("page", String(p));
                  document
                    .querySelector(".master-catalog-heading")
                    ?.scrollIntoView({ block: "start" });
                }}
              />
            </nav>
          )}
          <aside className="master-archive-note">
            <Icon name="BookOpen" size={20} />
            <p>
              Har bir partiyada to‘liq yurishlar va manba havolasi bor. Izohlar
              o‘zbekcha tayyorlangan. Tarixiy partiyaning aniq kuni noma’lum
              bo‘lsa, faqat yili ko‘rsatiladi; o‘ynalmagan tahlil variantlari
              asosiy yozuvga kiritilmagan.
            </p>
          </aside>
        </>
      )}
    </>
  );
}
