import { useEffect } from "react";

const revealTargets = ".home-section, .home-uzbek-section, .setup-topics, .guide-card, .educational-game, .player-entry, .event-card, .study-catalog-row";

export function usePageMotion(pathname: string, focused: boolean) {
  useEffect(() => {
    const root = document.getElementById("main");
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!root || focused || preference.matches || !window.IntersectionObserver) return;
    const tracked = new Set<HTMLElement>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.scrollReveal = "visible";
        observer.unobserve(entry.target);
      }
    }, { threshold: 0, rootMargin: "0px 0px -20px 0px" });
    const register = (element: HTMLElement) => {
      if (tracked.has(element) || element.closest(".skeleton-layout") || element.parentElement?.closest("[data-scroll-reveal]")) return;
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      tracked.add(element);
      element.dataset.scrollReveal = "pending";
      observer.observe(element);
    };
    const scan = (node: Element) => {
      if (node instanceof HTMLElement && node.matches(revealTargets)) register(node);
      node.querySelectorAll<HTMLElement>(revealTargets).forEach(register);
    };
    scan(root);
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) scan(node);
        }
        for (const node of record.removedNodes) {
          if (!(node instanceof Element)) continue;
          for (const element of tracked) {
            if (node === element || node.contains(element)) {
              observer.unobserve(element);
              tracked.delete(element);
            }
          }
        }
      }
    });
    mutations.observe(root, { childList: true, subtree: true });
    const showAll = () => {
      if (preference.matches) {
        observer.disconnect();
        mutations.disconnect();
        tracked.forEach((element) => delete element.dataset.scrollReveal);
      }
    };
    preference.addEventListener("change", showAll);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      preference.removeEventListener("change", showAll);
      tracked.forEach((element) => delete element.dataset.scrollReveal);
    };
  }, [pathname, focused]);
}
