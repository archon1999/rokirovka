import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  Dialog,
  DialogContent,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import { SkeletonLayout, SkBlock, SkText } from "../../shared/LoadingSkeleton";
import { Icon } from "../../shared/Icon";
import { ErrorMessage } from "../../shared/ui";
import { useResource } from "../../shared/useResource";
import { searchText } from "../../shared/text";
import { exploreNavigation, primaryNavigation, worldNavigation } from "../navigation";

export function GlobalSearch({
  open,
  close,
}: {
  open: boolean;
  close: () => void;
}) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pending = q.trim() !== debounced;
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(q.trim()), 220);
    return () => clearTimeout(timer);
  }, [q]);
  const results = useResource<{ title: string; kind: string; url: string }[]>(
    open && debounced.length >= 2
      ? "/search/?q=" + encodeURIComponent(debounced)
      : null,
  );
  const icons: Record<string, string> = {
    "Interaktiv dars": "GraduationCap",
    "Bo‘lim": "Grid2X2",
    Dars: "GraduationCap",
    "Qo‘llanma": "Compass",
    Kutubxona: "BookOpen",
    Shaxmatchi: "UserRound",
    Turnir: "Trophy",
    Partiya: "Crown",
  };
  const pages = [
    ...primaryNavigation, ...worldNavigation, ...exploreNavigation,
    { label: "Debyutlar", to: "/analysis?tab=openings", description: "debyutlar arxivi opening" },
  ];
  const pageMatches =
    debounced.length >= 2
      ? pages
          .filter((item) =>
            searchText(
              `${item.label} ${"description" in item ? item.description : ""} ${item.to === "/ratings" ? "fide jahon rating elo" : ""}`,
            ).includes(searchText(debounced)),
          )
          .map((item) => ({ title: item.label, kind: "Bo‘lim", url: item.to }))
      : [];
  const matches = [...pageMatches, ...(results.data || [])];
  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="sm"
      aria-labelledby="search-title"
      className="global-search-dialog"
    >
      <div className="search-dialog-heading">
        <h2 id="search-title">Qidiruv</h2>
        <IconButton onClick={close} aria-label="Qidiruvni yopish">
          <Icon name="X" size={19} />
        </IconButton>
      </div>
      <DialogContent
        ref={content}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || pending) return;
          if (!["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
          const links = [
            ...(content.current?.querySelectorAll<HTMLAnchorElement>(
              ".search-results a[href]",
            ) || []),
          ];
          if (!links.length) return;
          if (event.key === "Enter") {
            if (event.target === input.current) {
              event.preventDefault();
              links[0].click();
            }
            return;
          }
          event.preventDefault();
          const index = links.indexOf(
            document.activeElement as HTMLAnchorElement,
          );
          const next =
            index === -1
              ? event.key === "ArrowDown"
                ? 0
                : links.length - 1
              : event.key === "ArrowDown"
                ? index + 1
                : index - 1;
          if (index === 0 && event.key === "ArrowUp") input.current?.focus();
          else links[(next + links.length) % links.length]?.focus();
        }}
      >
        <TextField
          autoFocus
          inputRef={input}
          fullWidth
          placeholder="Dars, kitob, shaxmatchi…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          inputProps={{ "aria-label": "Qidiruv", maxLength: 100 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Icon name="Search" size={20} />
                </InputAdornment>
              ),
              endAdornment: q ? (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="Qidiruvni tozalash"
                    className="search-clear"
                    onClick={() => {
                      setQ("");
                      setDebounced("");
                      input.current?.focus();
                    }}
                  >
                    <Icon name="X" size={17} />
                  </IconButton>
                </InputAdornment>
              ) : undefined,
            },
          }}
        />
        <div className="search-results">
          {q.trim().length < 2 ? (
            <>
              <span className="nav-section-label">Tezkor o‘tish</span>
              {[
                ...primaryNavigation.slice(0, 3),
                ...worldNavigation,
              ].map((item) => (
                <Link key={item.to} to={item.to} onClick={close}>
                  <span className="search-result-icon">
                    <Icon name={item.icon} size={19} />
                  </span>
                  <span>{item.label}</span>
                  <Icon name="ArrowUpRight" size={16} />
                </Link>
              ))}
            </>
          ) : pending || (results.loading && !pageMatches.length) ? (
            <SkeletonLayout>
              {[0, 1, 2, 3, 4].map((i) => (
                <a tabIndex={-1} key={i}>
                  <span className="search-result-icon">
                    <SkBlock width={19} height={19} />
                  </span>
                  <span className="sk-fill">
                    <small>
                      <SkText width="25%" />
                    </small>
                    <SkText width="75%" />
                  </span>
                  <SkBlock width={16} height={16} />
                </a>
              ))}
            </SkeletonLayout>
          ) : matches.length ? (
            matches.map((r) => (
              <Link key={r.url + r.title} to={r.url} onClick={close}>
                <span className="search-result-icon">
                  <Icon name={icons[r.kind] || "Search"} size={19} />
                </span>
                <span>
                  <small>{r.kind}</small>
                  {r.title}
                </span>
                <Icon name="ArrowUpRight" size={16} />
              </Link>
            ))
          ) : !results.error ? (
            <div className="search-empty">
              <Icon name="Search" size={28} />
              <strong>Natija topilmadi</strong>
              <p>Boshqa nom yoki atama bilan qidiring.</p>
            </div>
          ) : null}
          <ErrorMessage
            message={!pending ? results.error : ""}
            onRetry={results.reload}
          />
        </div>
        <div className="search-dialog-foot">
          <span>
            <kbd>↑ ↓</kbd> tanlash
          </span>
          <span>
            <kbd>Enter</kbd> ochish
          </span>
          <span>
            <kbd>Esc</kbd> yopish
          </span>
          <span>Rokirovka bo‘ylab qidirish</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
