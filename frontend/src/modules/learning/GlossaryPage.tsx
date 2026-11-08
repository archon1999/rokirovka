import { useQueuedSearchParams } from "../../shared/useQueuedSearchParams";
import { pageIntros } from "../../shared/pageIntros";
import { TermsSkeleton, LetterSkeleton } from "./LearningSkeletons";
import { Link } from "react-router";
import { Button, Paper } from "@mui/material";
import { SearchField } from "../../shared/SearchField";
import { searchText } from "../../shared/text";
import { useResource } from "../../shared/useResource";
import { PageIntro, ErrorMessage, Empty } from "../../shared/ui";
import { Icon } from "../../shared/Icon";

interface Term {
  term: string;
  english: string;
  russian: string;
  description: string;
  guide: string | null;
}
export default function GlossaryPage() {
  const { data, loading, error, reload } = useResource<Term[]>("/glossary/");
  const [params, setParams] = useQueuedSearchParams();
  const query = params.get("q") || "";
  const letters = [
    ...new Set(data?.map((term) => term.term.charAt(0).toLocaleUpperCase())),
  ].sort();
  const letter = letters.includes(params.get("letter") || "")
    ? params.get("letter")!
    : "all";
  const setLetter = (value: string) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value === "all") next.delete("letter");
      else next.set("letter", value);
      return next;
    });
  };
  const terms = data?.filter(
    (t) =>
      (letter === "all" || t.term.charAt(0).toLocaleUpperCase() === letter) &&
      searchText(
        `${t.term} ${t.english} ${t.russian} ${t.description}`,
      ).includes(searchText(query)),
  );
  return (
    <>
      <PageIntro eyebrow="SHAXMAT TILI" {...pageIntros["/glossary"]} />
      <div className="glossary-toolbar">
        <SearchField
          fullWidth
          label="Atamani qidiring"
          value={query}
          onChange={(value) => {
            setParams((current) => {
              const next = new URLSearchParams(current);
              if (value) next.set("q", value);
              else next.delete("q");
              return next;
            }, { replace: true });
          }}
        />
        <span role="status">{loading ? "…" : terms?.length || 0} ta atama</span>
      </div>
      <div
        className="glossary-letters"
        role="group"
        aria-label="Atamalar bosh harfi"
      >
        <Button
          variant={letter === "all" ? "contained" : "text"}
          aria-pressed={letter === "all"}
          onClick={() => setLetter("all")}
        >
          Barchasi
        </Button>
        {loading && <LetterSkeleton />}
        {letters.map((value) => (
          <Button
            key={value}
            aria-pressed={value === letter}
            variant={value === letter ? "contained" : "text"}
            onClick={() => setLetter(value)}
          >
            {value}
          </Button>
        ))}
      </div>
      <ErrorMessage message={error} onRetry={reload} />
      {loading && <TermsSkeleton />}
      <div className="terms-grid">
        {terms?.map((t) => (
          <Paper component="article" className="term-card" key={t.term}>
            <h3>{t.term}</h3>
            <span>
              {t.english} · {t.russian}
            </span>
            <p>{t.description}</p>
            {t.guide && (
              <Link className="term-guide-link" to={"/guides/" + t.guide}>
                Misolda o‘rganish
                <Icon name="ArrowUpRight" size={14} />
              </Link>
            )}
          </Paper>
        ))}
      </div>
      {terms?.length === 0 && (
        <Empty
          title="Atama topilmadi"
          text="Boshqa tildagi nomi bilan ham qidirib ko‘ring."
          onAction={() => setParams({})}
        />
      )}
    </>
  );
}
