import { useQueuedSearchParams } from "../../shared/useQueuedSearchParams";
import { pageIntros } from "../../shared/pageIntros";
import { RatingsTableSkeleton } from "./ArchiveSkeletons";
import { useEffect } from "react";
import { Link } from "react-router";
import {
  Alert,
  Button,
  MenuItem,
  TextField,
  Pagination,
  Paper,
  ButtonBase,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "@mui/material";
import { PageIntro, ErrorMessage, Empty } from "../../shared/ui";
import { SearchField } from "../../shared/SearchField";
import { DataTable } from "../../shared/DataTable";
import { Icon } from "../../shared/Icon";
import { useResource } from "../../shared/useResource";
import { PlayerPhoto } from "./PlayerPhoto";
import { Disclosure } from "../../shared/Disclosure";
import {
  disciplines,
  filterWorldRatings,
  ratingNumber,
  ratingPeriod,
  validDiscipline,
  checkedLabel,
} from "./ratings";
import type { WorldRatings } from "./types";

export default function RatingsPage() {
  const [params, setParams] = useQueuedSearchParams();
  const discipline = validDiscipline(params.get("discipline"));
  const category = params.get("category") === "women" ? "women" : "open";
  const expected = params.get("view") !== "official";
  const query = params.get("q") || "";
  const federation = params.get("federation") || "all";
  const { data, loading, error, reload } = useResource<WorldRatings>(
    `/ratings/?discipline=${discipline}&category=${category}`,
  );
  const update = (key: string, value: string, replace = false) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== "page") next.delete("page");
      return next;
    }, { replace });
  };
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) reload();
    }, 900_000);
    return () => clearInterval(timer);
  }, [reload]);
  const rows = filterWorldRatings(
    data?.players || [],
    query,
    federation,
    expected,
  );
  const federations = [
    ...new Set(data?.players.map((row) => row.federation)),
  ].sort();
  const pageCount = Math.max(1, Math.ceil(rows.length / 25));
  const requestedPage = Number(params.get("page")) || 1;
  const currentPage = Math.min(
    pageCount,
    Math.max(1, Math.floor(requestedPage)),
  );
  const visibleRows = rows.slice((currentPage - 1) * 25, currentPage * 25);
  const checked = data && checkedLabel(data.checked_at);
  return (
    <>
      <PageIntro
        eyebrow="REYTINGLAR"
        {...pageIntros["/ratings"]}
        action={
          <Button
            component="a"
            href={
              data?.source_url || "https://ratings.fide.com/top_lists.phtml"
            }
            target="_blank"
            rel="noreferrer"
            variant="outlined"
          >
            FIDE manbasi <Icon name="ExternalLink" size={16} />
          </Button>
        }
      />
      <div className="rating-source-bar">
        <span>
          <span className="source-dot" /> FIDE reyting ro‘yxati{" "}
          {data && <b>· {ratingPeriod(data.period)}</b>}
        </span>
        <span>
          {checked ? `Tekshirildi: ${checked} · Toshkent` : "Manba yuklanmoqda"}
          <Button
            size="small"
            onClick={reload}
            disabled={loading}
            aria-label="Reytinglarni qayta tekshirish"
          >
            <Icon name="RotateCcw" size={15} />
          </Button>
        </span>
      </div>
      <Paper component="section" className="world-rating-panel">
        <div className="ratings-controls">
          <div className="segmented-control" aria-label="Reyting yo‘nalishi">
            {disciplines.map((d) => (
              <ButtonBase
                key={d.key}
                type="button"
                aria-pressed={discipline === d.key}
                onClick={() => update("discipline", d.key)}
              >
                {d.title}
              </ButtonBase>
            ))}
          </div>
          <div className="segmented-control" aria-label="Ro‘yxat toifasi">
            <ButtonBase
              type="button"
              aria-pressed={category === "open"}
              onClick={() => update("category", "open")}
            >
              Ochiq
            </ButtonBase>
            <ButtonBase
              type="button"
              aria-pressed={category === "women"}
              onClick={() => update("category", "women")}
            >
              Ayollar
            </ButtonBase>
          </div>
        </div>
        <div className="ratings-toolbar">
          <SearchField
            label="Ism yoki FIDE ID"
            value={query}
            onChange={(value) => update("q", value, true)}
          />
          <TextField
            select
            size="small"
            label="Federatsiya"
            value={federation}
            onChange={(e) => update("federation", e.target.value)}
          >
            <MenuItem value="all">Barcha davlatlar</MenuItem>
            {[
              ...new Set([
                "UZB",
                ...federations,
                ...(federation !== "all" ? [federation] : []),
              ]),
            ].map((fed) => (
              <MenuItem key={fed} value={fed}>
                {fed === "UZB" ? "O‘zbekiston · UZB" : fed}
              </MenuItem>
            ))}
          </TextField>
          <div
            className="segmented-control rating-view"
            aria-label="Reyting ko‘rinishi"
          >
            <ButtonBase
              type="button"
              aria-pressed={expected}
              onClick={() => update("view", "expected")}
            >
              Kutilayotgan
            </ButtonBase>
            <ButtonBase
              type="button"
              aria-pressed={!expected}
              onClick={() => update("view", "official")}
            >
              Rasmiy oylik
            </ButtonBase>
          </div>
        </div>
        <ErrorMessage message={error} onRetry={reload} />
        {data?.stale && (
          <Alert severity="warning">
            Manbani hozir yangilab bo‘lmadi. Oxirgi tekshirilgan ro‘yxat
            ko‘rsatilmoqda.
          </Alert>
        )}
        {loading ? (
          <RatingsTableSkeleton expected={expected} />
        ) : (
          data && (
            <>
              <div className="rating-table-caption" role="status">
                <strong>
                  {rows.length
                    ? `${(currentPage - 1) * 25 + 1}–${Math.min(currentPage * 25, rows.length)} / ${rows.length} shaxmatchi`
                    : "0 shaxmatchi"}
                </strong>
                <span>
                  {expected
                    ? "Oylik Top 100 tarkibi · FIDE’ning kutilayotgan qiymatlari"
                    : "O‘rin va reyting FIDE’ning rasmiy oylik ro‘yxatidan"}
                </span>
              </div>
              {rows.length ? (
                <>
                  <DataTable panel={false} label="Jahon shaxmat reytingi">
                    <Table className="world-ratings-table">
                      <TableHead>
                        <TableRow>
                          <TableCell scope="col" className="rating-rank">
                            O‘rin
                          </TableCell>
                          <TableCell scope="col">Shaxmatchi</TableCell>
                          <TableCell scope="col">Davlat</TableCell>
                          <TableCell scope="col">
                            {expected ? "Kutilayotgan" : "FIDE"}
                          </TableCell>
                          {expected && (
                            <>
                              <TableCell scope="col">O‘zgarish</TableCell>
                              <TableCell scope="col">Oylik</TableCell>
                            </>
                          )}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {visibleRows.map((row) => {
                          const profile = data.profiles[row.fide_id];
                          const difference =
                            row.expected_rating == null
                              ? null
                              : Math.round(
                                  (row.expected_rating - row.rating) * 100,
                                ) / 100;
                          return (
                            <TableRow
                              key={row.fide_id}
                              className={
                                row.federation === "UZB"
                                  ? "uzbek-rating-row"
                                  : ""
                              }
                            >
                              <TableCell className="rating-rank">
                                {expected
                                  ? (row.expected_rank ?? "—")
                                  : row.rank}
                              </TableCell>
                              <TableCell>
                                <div className="rating-player-name">
                                  {profile?.photo && (
                                    <PlayerPhoto
                                      name={profile.name}
                                      photo={profile.photo}
                                    />
                                  )}
                                  <div>
                                    {profile ? (
                                      <Link
                                        to={`/uzbekistan/players/${profile.slug}`}
                                      >
                                        {profile.name}
                                      </Link>
                                    ) : (
                                      <a
                                        href={`https://ratings.fide.com/profile/${row.fide_id}`}
                                        target="_blank"
                                        rel="noreferrer"
                                      >
                                        {row.name.replace(
                                          /^([^,]+), (.+)$/,
                                          "$2 $1",
                                        )}
                                        <Icon name="ArrowUpRight" size={12} />
                                      </a>
                                    )}
                                    <small>
                                      <span className="rating-mobile-federation">
                                        {row.federation} ·{" "}
                                      </span>
                                      FIDE {row.fide_id}
                                    </small>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <span className="federation-code">
                                  {row.federation}
                                </span>
                              </TableCell>
                              <TableCell className="rating-value">
                                {ratingNumber(
                                  expected ? row.expected_rating : row.rating,
                                )}
                                {expected &&
                                  difference != null &&
                                  difference !== 0 && (
                                    <small
                                      className={
                                        "rating-mobile-change " +
                                        (difference > 0
                                          ? "positive"
                                          : difference < 0
                                            ? "negative"
                                            : "muted")
                                      }
                                      aria-label={`O‘zgarish: ${difference}`}
                                    >
                                      {difference > 0 ? "+" : ""}
                                      {ratingNumber(difference)}
                                    </small>
                                  )}
                                {expected && (
                                  <small className="rating-mobile-baseline">
                                    Oylik {row.rating}
                                  </small>
                                )}
                              </TableCell>
                              {expected && (
                                <>
                                  <TableCell
                                    className={
                                      difference == null || difference === 0
                                        ? "rating-change"
                                        : difference > 0
                                          ? "rating-change positive"
                                          : "rating-change negative"
                                    }
                                  >
                                    {difference == null
                                      ? "—"
                                      : (difference > 0 ? "+" : "") +
                                        ratingNumber(difference)}
                                  </TableCell>
                                  <TableCell className="rating-baseline">
                                    {row.rating}
                                  </TableCell>
                                </>
                              )}
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </DataTable>
                  {pageCount > 1 && (
                    <div className="rating-pagination">
                      <span>Har sahifada 25 ta</span>
                      <Pagination
                        count={pageCount}
                        page={currentPage}
                        onChange={(_, value) => {
                          update("page", String(value));
                          document
                            .querySelector(".world-rating-panel")
                            ?.scrollIntoView({ block: "start" });
                        }}
                        size="small"
                        getItemAriaLabel={(type, page) =>
                          type === "page"
                            ? `${page}-sahifa`
                            : type === "next"
                              ? "Keyingi sahifa"
                              : "Oldingi sahifa"
                        }
                      />
                    </div>
                  )}
                </>
              ) : (
                <Empty
                  title="Bu ro‘yxatda shaxmatchi topilmadi"
                  text="Qidiruv yoki federatsiya filtrini o‘zgartiring."
                  action="Filtrlarni tozalash"
                  onAction={() => {
                    setParams((current) => {
                      const next = new URLSearchParams(current);
                      next.delete("q");
                      next.delete("federation");
                      next.delete("page");
                      return next;
                    });
                  }}
                />
              )}
            </>
          )
        )}
      </Paper>
      <div className="rating-method-note">
        <Disclosure title="Kutilayotgan reyting haqida">
          <p>
            FIDE’ning “Show expected” qiymati yakuniy oylik reytingdan farq qilishi
            mumkin. Ro‘yxat 15 daqiqada tekshiriladi; yangi partiyalar manbaga
            kechikib tushishi mumkin.
          </p>
          <a
            href="https://2700chess.com/"
            target="_blank"
            rel="noreferrer"
            className="text-link"
          >
            2700chess’da jonli reyting{" "}
            <Icon name="ExternalLink" size={13} />
          </a>
        </Disclosure>
      </div>
    </>
  );
}
