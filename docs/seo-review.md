# Google SEO and PageSpeed review · 2026-10-31

Chrome PageSpeed baseline (mobile, 16:41 Asia/Tashkent): performance 94, accessibility 100, best practices 100, SEO 92. FCP/LCP 1.1 s, TBT 210 ms, CLS 0, Speed Index 4.7 s. These are Lighthouse lab measurements, not real-user Core Web Vitals; PageSpeed has no field dataset for this new site. The failed SEO audit was robots.txt: the SPA fallback returned HTML and caused 19 syntax errors. The baseline DOM report is saved under ignored `output/seo-pagespeed-before.txt`. A public `site:rokirovka.uz` search returned no results during this review; that alone is not an authoritative index-coverage report.

Google Search Console domain ownership was verified through a single DNS TXT record in the existing Cloudflare zone, without granting Google access to the Cloudflare account. Keep that public verification record. Newly created Search Console reports initially show that data is processing, with an approximate one-day wait.

The implementation adds plain-text robots.txt and a database-backed XML sitemap of public canonical routes. It includes published lessons, guides, studies, listed profiles, competition results and master-game analysis URLs. Unknown or unpublished routes return HTTP 404; private sessions, saved-library filters and arbitrary FEN/game analysis have noindex metadata and are absent from the sitemap. Legacy unlisted profiles remain accessible but are not indexed. API resources are allowed to be fetched so Google can render the application. No artificial lastmod dates or promises of rankings are added.

Document requests now pass through Django for server-delivered title, description, canonical, Open Graph, Twitter preview and safe JSON-LD. The rendered application still uses client-side React: this change is **not** server rendering of the page body. Google can render that JavaScript; prerendering or SSR of the full public content remains a separate possible improvement. SPA navigation updates the same metadata and aborts obsolete requests. Structured data describes the actual website, breadcrumbs, player identity and original learning content; there are no invented reviews, ratings or credentials.

Fonts used by the initial text are preloaded with the same fingerprinted URLs as the CSS. React/MUI vendor chunks can be cached independently of application edits. Nginx compresses text/JSON/XML/JS/CSS/SVG/WASM responses. Existing skeleton styles and the site's visual hierarchy are preserved.

Credited source portraits remain unchanged. Responsive WebP derivatives at 64/160/320/640 px (without upscaling) use fingerprinted filenames and a generated manifest. PlayerPhoto supplies srcset, lazy auto sizing, intrinsic dimensions and high priority only for the main profile portrait. This addresses the desktop audit's oversized-image finding. Regenerate with `scripts/prepare_player_images.py` using Pillow when a source portrait changes; derivatives and the manifest are committed, so production needs no image-processing dependency.

Operational change: the backend image now includes the built `frontend/dist/index.html`. Build the frontend before the backend image and refresh both whenever entry hashes change; the old frontend-only symlink helpers are no longer sufficient. Keep the previous hashed assets for tabs opened before the release. Nginx sends document requests to Django while serving static assets directly. No content import or database migration is required for this pass.

References: [Google JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [web.dev LCP resource discovery](https://web.dev/articles/optimize-lcp). Validation covers canonical discovery, XML validity, publication visibility, private/unknown URLs, escaping and client navigation; subsequent production measurements belong below.

## Production verification

Release `20261031T120346Z-7862799f` is live, with revision `7862799f1f293ed4ee8847748ab0740303b62e12`. The backend passed 131 tests on PostgreSQL and Django production checks; the frontend passed 101 tests and its production build. Root metadata, profile names, game canonicals, real 404 responses, private noindex, robots, XML and API health passed the deploy checks. All 66 unrelated container IDs were preserved. Content was byte-identical to the previous release; no imports or migrations ran. Database backup: `/opt/rokirovka/backups/daily-20261031T120517Z.dump`.

PageSpeed lab results for the public homepage:

| Measurement | Before, 16:41 | After, 17:09 |
| --- | --- | --- |
| Mobile performance | 94 | 94 |
| Desktop performance | 94 | 95 |
| SEO, both devices | 92 | 100 |
| Accessibility / best practices, both devices | 100 / 100 | 100 / 100 |
| Mobile FCP / LCP | 1.1 / 1.1 s | 1.1 / 1.1 s |
| Mobile TBT | 210 ms | 70 ms |
| Mobile Speed Index | 4.7 s | 6.2 s |
| Desktop FCP / LCP | 0.3 / 0.6 s | 0.3 / 0.7 s |
| Desktop TBT | 40 ms | 50 ms |
| Desktop Speed Index | 2.4 s | 2.3 s |
| CLS, both devices | 0 | 0 |

The first post-deploy desktop run at 17:06 scored 84 with best practices 96: Google timed out fetching the Board chunk, the HomePage dynamic import failed, and the error fallback moved the footer (CLS 0.173). That report is retained in `output/seo-pagespeed-desktop-initial-error.txt`. The reported asset returned HTTP 200 when checked directly; real Chrome navigation had no console errors. One repeat was made because of that explicit failure, with no intervening code change. Both valid mobile runs scored 94. Scores are variable lab results, not proof that every performance metric improved: mobile Speed Index increased, and unused CSS/JS remains. Final [PageSpeed report](https://pagespeed.web.dev/analysis/https-rokirovka-uz/3twyhawy8r?form_factor=desktop), local screenshots and DOM reports are saved under ignored `output/seo-*`.

Search Console's sitemap detail shows **successfully processed**, last processed 31 October 2026, and **143 discovered pages**. The overview table initially retained an older “Couldn't fetch / 0” row while the detail had the successful result; no duplicate sitemap was submitted. URL Inspection separately confirms that `https://rokirovka.uz/` **is already in Google's index** and uses HTTPS. Discovered URLs are not the same as indexed URLs. A manual recrawl request was attempted once but Google reported that its reCAPTCHA service was unreachable; the request was not confirmed and is not recorded as successful. The sitemap itself was accepted independently. Fresh property reports and real-user Core Web Vitals data remain pending.

Production Chrome checks covered homepage → Uzbekistan → Sindarov profile → library and a direct Opera-game analysis document. Canonicals, descriptions and JSON-LD changed with navigation; profile titles contain the player name. Visible catalog portraits used responsive 320 px WebP sources and the priority profile portrait loaded its appropriate candidate. All 10 original portraits remain byte-identical; all 40 derivatives decode and retain aspect ratio. The 320 px set totals 148,854 bytes versus 2,456,164 bytes for the originals, a reduction of about 94% for that set, not for the entire website. The existing browser session and user data were left intact.
