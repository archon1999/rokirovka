import { useEffect } from "react";
import { useLocation } from "react-router";
import { api } from "./api";

interface SeoData {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  image: string;
  status: number;
  structured: object;
}

export function SeoManager() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    const controller = new AbortController();
    api<SeoData>(`/seo/?path=${encodeURIComponent(pathname + search)}`, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        const meta = (attribute: "name" | "property", key: string, content: string) => {
          let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
          if (!element) {
            element = document.createElement("meta");
            element.setAttribute(attribute, key);
            document.head.append(element);
          }
          element.content = content;
        };
        if (data.robots.startsWith("index") || data.status === 404) document.title = data.title;
        meta("name", "description", data.description);
        meta("name", "robots", data.robots);
        meta("name", "twitter:card", "summary_large_image");
        for (const [key, value] of Object.entries({ title: data.title, description: data.description, image: data.image })) {
          meta("property", `og:${key}`, value);
          meta("name", `twitter:${key}`, value);
        }
        meta("property", "og:url", data.canonical);
        meta("property", "og:type", "website");
        meta("property", "og:site_name", "Rokirovka");
        let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        if (!canonical) {
          canonical = document.createElement("link");
          canonical.rel = "canonical";
          document.head.append(canonical);
        }
        canonical.href = data.canonical;
        let script = document.getElementById("seo-structured") as HTMLScriptElement | null;
        if (!script) {
          script = document.createElement("script");
          script.id = "seo-structured";
          script.type = "application/ld+json";
          document.head.append(script);
        }
        script.textContent = JSON.stringify(data.structured);
      })
      .catch(() => { /* Keep the server metadata when navigation is interrupted or offline. */ });
    return () => controller.abort();
  }, [pathname, search]);
  return null;
}
