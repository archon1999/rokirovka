import { pageIntros } from "../../shared/pageIntros";
import { SkText } from "../../shared/LoadingSkeleton";
import { LibrarySkeleton } from "./LibrarySkeleton";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { Button } from "@mui/material";
import { useResource } from "../../shared/useResource";
import { useSession } from "../../app/Session";
import { useToast } from "../../app/providers/Toast";
import { PageIntro, ErrorMessage, Empty, SectionTitle } from "../../shared/ui";
import { Icon } from "../../shared/Icon";
import { post } from "../../shared/api";
import type { Resource } from "../../shared/types";
import type { GuideSummary } from "../guides/types";
import { GuideCard } from "../guides/GuideCard";
import { searchText } from "../../shared/text";
import { SearchField } from "../../shared/SearchField";
import { ResourceEntry } from "./ResourceEntry";

const tabs = [
  { key: "all", title: "Barchasi", icon: "Grid2X2" },
  { key: "guide", title: "Qo‘llanmalar", icon: "Compass" },
  { key: "book", title: "Kitoblar", icon: "BookOpen" },
  { key: "video", title: "Videodarslar", icon: "Play" },
  { key: "course", title: "Interaktiv", icon: "Focus" },
  { key: "saved", title: "Saqlanganlar", icon: "Bookmark" },
];
const resourceKinds: Record<string, string> = {
  book: "Kitoblar",
  course: "Interaktiv mashqlar",
  video: "Videodarslar",
};
export default function LibraryPage() {
  const { ensureUser } = useSession();
  const notify = useToast();
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const { data, loading, error, reload } =
    useResource<Resource[]>("/resources/");
  const guides = useResource<GuideSummary[]>("/guides/");
  const [params, setParams] = useSearchParams();
  const requestedTab = params.get("tab") || "all";
  const filter = tabs.some((tab) => tab.key === requestedTab)
    ? requestedTab
    : "all";
  const query = params.get("q") || "";
  const [saving, setSaving] = useState<string | null>(null);
  const match = (text: string) => searchText(text).includes(searchText(query));
  const matchResource = (resource: Resource) =>
    match(
      resource.title + " " + resource.author + " " + resource.topics.join(" "),
    );
  const matchGuide = (guide: GuideSummary) =>
    match(guide.title + " " + guide.summary + " " + guide.category);
  const allResources = data?.map((item) => ({
    ...item,
    saved: saved[`resource:${item.slug}`] ?? item.saved,
  }));
  const allGuides = guides.data?.map((item) => ({
    ...item,
    saved: saved[`guide:${item.slug}`] ?? item.saved,
  }));
  const resources = allResources?.filter(
    (resource) =>
      (filter === "all" ||
        (filter === "saved" && resource.saved) ||
        filter === resource.kind) &&
      matchResource(resource),
  );
  const readings = allGuides?.filter(
    (guide) =>
      (filter === "all" ||
        filter === "guide" ||
        (filter === "saved" && guide.saved)) &&
      matchGuide(guide),
  );
  const setFilter = (tab: string) => {
    const next = new URLSearchParams(params);
    if (tab === "all") next.delete("tab");
    else next.set("tab", tab);
    setParams(next);
  };
  const save = async (resource: Resource) => {
    if (saving) return;
    setSaving(resource.slug);
    try {
      await ensureUser();
      const result = await post<{ saved: boolean }>("/bookmarks/", {
        kind: "resource",
        slug: resource.slug,
      });
      setSaved((current) => ({
        ...current,
        [`resource:${resource.slug}`]: result.saved,
      }));
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setSaving(null);
    }
  };
  const total = (resources?.length || 0) + (readings?.length || 0);
  const groups = [
    ...new Set([
      "book",
      "course",
      "video",
      ...(resources?.map((resource) => resource.kind) || []),
    ]),
  ]
    .map((kind) => ({
      kind,
      items: resources?.filter((resource) => resource.kind === kind) || [],
    }))
    .filter((group) => group.items.length > 0);
  const introductoryGuides = [
    "birinchi-hafta",
    "maxsus-yurishlar",
    "notatsiya-va-yozuv",
  ]
    .map((slug) => readings?.find((guide) => guide.slug === slug))
    .filter((guide): guide is GuideSummary => !!guide);
  return (
    <>
      <PageIntro
        eyebrow="KUTUBXONA"
        {...pageIntros["/library"]}
        action={
          <span className="library-total">
            <Icon name="Layers" size={18} />
            {loading || guides.loading
              ? "…"
              : (data?.length || 0) + (guides.data?.length || 0)}{" "}
            material
          </span>
        }
      />
      <div className="library-toolbar">
        <div className="filter-row library-tabs">
          {tabs.map((tab) => (
            <Button
              key={tab.key}
              variant={filter === tab.key ? "contained" : "text"}
              aria-pressed={filter === tab.key}
              onClick={() => setFilter(tab.key)}
            >
              <Icon name={tab.icon} size={15} />
              {tab.title}
              {loading || guides.loading ? (
                <span className="filter-count">
                  <SkText width={18} />
                </span>
              ) : (
                <span className="filter-count">
                  {(allResources?.filter(
                    (item) =>
                      (tab.key === "all" ||
                        tab.key === item.kind ||
                        (tab.key === "saved" && item.saved)) &&
                      matchResource(item),
                  ).length || 0) +
                    (allGuides?.filter(
                      (item) =>
                        (tab.key === "all" ||
                          tab.key === "guide" ||
                          (tab.key === "saved" && item.saved)) &&
                        matchGuide(item),
                    ).length || 0)}
                </span>
              )}
            </Button>
          ))}
        </div>
        <SearchField
          label="Manba yoki muallif"
          value={query}
          onChange={(value) => {
            const next = new URLSearchParams(params);
            if (value) next.set("q", value);
            else next.delete("q");
            setParams(next, { replace: true });
          }}
        />
      </div>
      {query && !loading && !guides.loading && (
        <p className="catalog-result-count" role="status">
          {total} ta material topildi
        </p>
      )}
      <ErrorMessage
        message={error || guides.error}
        onRetry={
          error || guides.error
            ? () => {
                reload();
                guides.reload();
              }
            : undefined
        }
      />
      {loading || guides.loading ? (
        <LibrarySkeleton tab={filter} />
      ) : (
        <>
          {!!readings?.length && (
            <section className="library-section">
              <SectionTitle
                title={
                  filter === "saved"
                    ? "Saqlangan qo‘llanmalar"
                    : "O‘zbekcha qo‘llanmalar"
                }
                to={filter === "all" ? "/guides" : undefined}
                label={`${guides.data?.length || 0} ta qo‘llanma`}
              />
              <div
                className={
                  "library-guide-list" +
                  (filter === "all" && !query
                    ? " library-featured-guide-list"
                    : "")
                }
              >
                {(filter === "all" && !query
                  ? introductoryGuides
                  : readings
                ).map((guide) => (
                  <GuideCard
                    guide={guide}
                    key={guide.slug}
                    onSaved={(value) =>
                      setSaved((current) => ({
                        ...current,
                        [`guide:${guide.slug}`]: value,
                      }))
                    }
                  />
                ))}
              </div>
            </section>
          )}
          {groups.map((group) => (
            <section className="library-section" key={group.kind}>
              <div className="library-group-heading">
                <h2>{resourceKinds[group.kind] || "Boshqa manbalar"}</h2>
                <span>{group.items.length} ta manba</span>
              </div>
              <div className="resource-list">
                {group.items.map((resource, index) => (
                  <ResourceEntry
                    key={resource.slug}
                    resource={resource}
                    index={index}
                    saving={saving !== null}
                    onSave={() => save(resource)}
                  />
                ))}
              </div>
            </section>
          ))}
          {total === 0 && !error && !guides.error && (
            <Empty
              title={
                filter === "saved"
                  ? "Shaxsiy javoningiz hali bo‘sh"
                  : "Material topilmadi"
              }
              text={
                filter === "saved"
                  ? "Yoqtirgan kitob yoki qo‘llanma yonidagi belgini bosib saqlang."
                  : "Boshqa nom yoki muallif bilan qidiring."
              }
              onAction={() => setParams({})}
              action={
                filter === "saved" && !query
                  ? "Materiallarni ko‘rish"
                  : "Filtrlarni tozalash"
              }
            />
          )}
        </>
      )}
      <div className="library-source-note">
        <Icon name="CircleHelp" size={16} />
        <p>
          Kitoblar va videolar rasmiy manbalarda ochiladi. Qo‘llanmalar
          Rokirovka tahririyati tomonidan o‘zbekcha yozilgan.
        </p>
      </div>
    </>
  );
}
