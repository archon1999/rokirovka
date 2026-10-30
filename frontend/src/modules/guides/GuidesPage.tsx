import { pageIntros } from "../../shared/pageIntros";
import { GuideCardsSkeleton, GuideReaderSkeleton } from "./GuideSkeletons";
import { LetterSkeleton } from "../learning/LearningSkeletons";
import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Button, IconButton, Tooltip } from "@mui/material";
import { useResource } from "../../shared/useResource";
import { Empty, ErrorMessage, PageIntro, SectionTitle } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { useSession } from "../../app/Session";
import { GuideCard } from "./GuideCard";
import type { Guide, GuideSummary } from "./types";
import { post } from "../../shared/api";
import { SearchField } from "../../shared/SearchField";
import { searchText } from "../../shared/text";
import { StudyExample } from "./StudyExample";
import { KnowledgeCheck } from "./KnowledgeCheck";
import { useToast } from "../../app/providers/Toast";

function GuideCatalog() {
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const { data, loading, error, reload } =
    useResource<GuideSummary[]>("/guides/");
  const [params, setParams] = useSearchParams();
  const categories = [...new Set(data?.map((guide) => guide.category))];
  const category = categories.includes(params.get("category") || "")
    ? params.get("category")!
    : "all";
  const query = params.get("q") || "";
  const selectCategory = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === "all") next.delete("category");
    else next.set("category", value);
    setParams(next);
  };
  const guides = data
    ?.map((guide) => ({ ...guide, saved: saved[guide.slug] ?? guide.saved }))
    .filter(
      (guide) =>
        (category === "all" || guide.category === category) &&
        searchText(
          guide.title + " " + guide.summary + " " + guide.category,
        ).includes(searchText(query)),
    );
  return (
    <>
      <PageIntro
        eyebrow="QO‘LLANMALAR"
        {...pageIntros["/guides"]}
        action={
          <Button component={Link} to="/learn" variant="outlined">
            <Icon name="GraduationCap" size={18} />
            Darslar
          </Button>
        }
      />
      <div className="guide-catalog-toolbar">
        <SearchField
          label="Qo‘llanmani qidiring"
          value={query}
          onChange={(value) => {
            const next = new URLSearchParams(params);
            if (value) next.set("q", value);
            else next.delete("q");
            setParams(next, { replace: true });
          }}
        />
        <span role="status">
          {loading ? "…" : guides?.length || 0} ta qo‘llanma
        </span>
      </div>
      <div
        className="filter-row guide-filters"
        role="group"
        aria-label="Qo‘llanma mavzusi"
      >
        <Button
          variant={category === "all" ? "contained" : "text"}
          aria-pressed={category === "all"}
          onClick={() => selectCategory("all")}
        >
          <Icon name="Grid2X2" size={15} />
          Barchasi
        </Button>
        {loading && <LetterSkeleton count={9} width={80} />}
        {categories.map((item) => (
          <Button
            key={item}
            variant={category === item ? "contained" : "text"}
            aria-pressed={category === item}
            onClick={() => selectCategory(item)}
          >
            {item}
          </Button>
        ))}
      </div>
      <ErrorMessage message={error} onRetry={reload} />
      {loading ? (
        <GuideCardsSkeleton />
      ) : (
        <div className="guides-grid">
          {guides?.map((guide) => (
            <GuideCard
              key={guide.slug}
              guide={guide}
              onSaved={(value) =>
                setSaved((current) => ({ ...current, [guide.slug]: value }))
              }
            />
          ))}
        </div>
      )}
      {guides?.length === 0 && (
        <Empty
          title="Qo‘llanma topilmadi"
          text="Boshqa so‘z bilan qidiring yoki mavzu filtrini tozalang."
          onAction={() => setParams({})}
        />
      )}
      <div className="reading-bridge">
        <span>
          <Icon name="Target" size={23} />
        </span>
        <div>
          <h3>Mavzu bo‘yicha puzzle yeching</h3>
          <p>Sanchqi, bog‘lash yoki endshpil mavzusini tanlab mashq qiling.</p>
        </div>
        <Button component={Link} to="/puzzles" variant="outlined">
          Mashqlarga o‘tish
          <Icon name="ArrowRight" size={17} />
        </Button>
      </div>
    </>
  );
}

function GuideReader({ slug }: { slug: string }) {
  const { ensureUser } = useSession();
  const notify = useToast();
  const { data, loading, error, reload } = useResource<Guide>(
    "/guides/" + slug + "/",
  );
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(0);
  const article = useRef<HTMLElement>(null);
  const mobileToc = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!data?.slug || !/^#chapter-\d+$/.test(window.location.hash)) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView(),
    );
    return () => cancelAnimationFrame(frame);
  }, [data?.slug]);
  useEffect(() => {
    if (data) {
      setSaved(data.saved);
      document.title = data.title + " — Rokirovka";
    }
  }, [data]);
  useEffect(() => {
    if (!data) return;
    const update = () => {
      if (!article.current) return;
      const rect = article.current.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight + 24);
      setProgress(
        Math.max(
          0,
          Math.min(100, Math.round(((24 - rect.top) / distance) * 100)),
        ),
      );
      const sections = [
        ...article.current.querySelectorAll<HTMLElement>("section[id]"),
      ];
      const current = sections.reduce(
        (current, section, index) =>
          section.getBoundingClientRect().top < 50 ? index : current,
        -1,
      );
      setActive(Math.max(0, current));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [data]);
  const save = async () => {
    setBusy(true);
    try {
      await ensureUser();
      const result = await post<{ saved: boolean }>("/bookmarks/", {
        kind: "guide",
        slug,
      });
      setSaved(result.saved);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (loading) return <GuideReaderSkeleton />;
  if (error || !data)
    return (
      <>
        <Link className="back-link" to="/guides">
          <Icon name="ArrowLeft" size={15} />
          Qo‘llanmalar
        </Link>
        <ErrorMessage
          message={error || "Qo‘llanma topilmadi."}
          onRetry={reload}
        />
      </>
    );
  return (
    <>
      <Link to="/guides" className="back-link">
        <Icon name="ArrowLeft" size={15} />
        Qo‘llanmalar
      </Link>
      <div className="guide-reader-grid">
        <article className="guide-article" ref={article}>
          <div className="reader-kicker">
            <span
              className="guide-reader-icon"
              style={{ background: data.color }}
            >
              <Icon name={data.icon} size={23} />
            </span>
            <span>{data.category}</span>
            <span className="reader-dot">·</span>
            <span>
              <Icon name="Clock3" size={14} />
              {data.minutes} daqiqa
            </span>
          </div>
          <h1>{data.title}</h1>
          <p className="guide-lead">{data.summary}</p>
          <div className="reader-author">
            <span className="reader-author-mark">
              <Icon name="BookOpen" size={17} />
            </span>
            <div>
              <strong>Rokirovka tahririyati</strong>
              <span>Original o‘zbekcha qo‘llanma</span>
            </div>
            <div className="reader-actions">
              <Tooltip title={saved ? "Saqlanganlardan olish" : "Saqlash"}>
                <IconButton
                  disabled={busy}
                  aria-pressed={saved}
                  aria-label={
                    saved ? "Qo‘llanmani olib tashlash" : "Qo‘llanmani saqlash"
                  }
                  onClick={save}
                >
                  <Icon name={saved ? "Check" : "Bookmark"} size={19} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Havolani nusxalash">
                <IconButton
                  aria-label="Havolani nusxalash"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(window.location.href);
                      notify("Qo‘llanma havolasi nusxalandi.", "success");
                    } catch {
                      notify(
                        "Havolani brauzer manzil satridan nusxalang.",
                        "info",
                      );
                    }
                  }}
                >
                  <Icon name="Copy" size={18} />
                </IconButton>
              </Tooltip>
            </div>
          </div>
          <details className="reader-mobile-toc" ref={mobileToc}>
            <summary>
              <Icon name="Layers" size={17} />
              Qo‘llanma mazmuni
              <Icon name="ChevronDown" size={16} />
            </summary>
            <nav>
              {data.sections.map((section, i) => (
                <a
                  key={section.title}
                  href={"#chapter-" + i}
                  aria-current={active === i ? "location" : undefined}
                  onClick={() => {
                    if (mobileToc.current) mobileToc.current.open = false;
                  }}
                >
                  {section.title}
                </a>
              ))}
            </nav>
          </details>
          {data.sections.map((section, i) => (
            <section
              id={"chapter-" + i}
              key={section.title}
              tabIndex={-1}
              aria-labelledby={"chapter-title-" + i}
            >
              <span className="chapter-number">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 id={"chapter-title-" + i}>{section.title}</h2>
              {section.text.split("\n\n").map((text) => (
                <p key={text}>{text}</p>
              ))}
              {section.items.length > 0 && (
                <ul className="reader-checklist">
                  {section.items.map((item) => (
                    <li key={item}>
                      <Icon name="Check" size={17} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
              {section.examples?.map((example) => (
                <StudyExample key={example.title} example={example} />
              ))}
              {section.check && <KnowledgeCheck question={section.check} />}
              {section.source && (
                <a
                  className="reader-source"
                  href={section.source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {section.source.title}
                  <Icon name="ExternalLink" size={14} />
                </a>
              )}
            </section>
          ))}
          <section className="reader-takeaways">
            <h2>Esda tuting</h2>
            <ol>
              {data.takeaways.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>
          <div className="reader-next-actions">
            {data.links.map((link) => (
              <Link key={link.to} to={link.to}>
                <span>
                  <Icon name={link.icon} size={21} />
                </span>
                <strong>{link.title}</strong>
                <Icon name="ArrowUpRight" size={18} />
              </Link>
            ))}
          </div>
        </article>
        <aside className="reader-sidebar">
          <div className="reader-toc">
            <span className="overline">Ushbu qo‘llanmada</span>
            <nav>
              {data.sections.map((section, i) => (
                <a
                  className={active === i ? "active" : ""}
                  aria-current={active === i ? "location" : undefined}
                  key={section.title}
                  href={"#chapter-" + i}
                >
                  <span>{i + 1}</span>
                  {section.title}
                </a>
              ))}
            </nav>
            <div className="reading-progress">
              <span>
                O‘qish jarayoni<strong>{progress}%</strong>
              </span>
              <div
                role="progressbar"
                aria-label="Qo‘llanmani o‘qish"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <i style={{ width: progress + "%" }} />
              </div>
            </div>
          </div>
          <div className="reader-practice">
            <Icon name="Target" size={27} />
            <h3>Mavzuni mashq qilish</h3>
            <p>Qo‘llanmadagi keyingi qadamni amalda bajaring.</p>
            <Link to={data.links[0]?.to || "/puzzles"}>
              {data.links[0]?.title || "Puzzle ishlash"}
              <Icon name="ArrowRight" size={15} />
            </Link>
          </div>
        </aside>
      </div>
      <section className="home-section">
        <SectionTitle
          title="Keyingi o‘qish"
          to="/guides"
          label="Barcha qo‘llanmalar"
        />
        <div className="guides-related">
          {data.related.map((guide) => (
            <GuideCard key={guide.slug} guide={guide} />
          ))}
        </div>
      </section>
    </>
  );
}
export default function GuidesPage() {
  const { slug } = useParams();
  return slug ? <GuideReader key={slug} slug={slug} /> : <GuideCatalog />;
}
