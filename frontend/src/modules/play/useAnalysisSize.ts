import { useLayoutEffect, useRef } from "react";

/** Fit the board to the real space below the site header, including font changes. */
export function useAnalysisSize(active = true, layoutKey = "") {
  const workspace = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = workspace.current;
    if (!active || !element) return;
    let disposed = false;
    let frame = 0;
    const measure = () => {
      if (disposed) return;
      const bounds = element.getBoundingClientRect();
      const main = element.closest(".analysis-main");
      const bottom = main ? parseFloat(getComputedStyle(main).paddingBottom) : 18;
      const available = Math.floor(Math.max(200, window.innerHeight - bounds.top - window.scrollY - bottom - 4));
      const mobile = window.matchMedia("(max-width: 800px)").matches;
      const gutter = 34;
      const panel = window.innerWidth <= 1100 ? 330 : 370;
      const consolePanel = element.querySelector(".analysis-console");
      const fixed = consolePanel ? Array.from(consolePanel.children).filter((node) => !node.classList.contains("analysis-console-content")).reduce((height, node) => height + node.getBoundingClientRect().height, 0) : 0;
      const toolbar = consolePanel?.querySelector('.analysis-console-content:not([hidden]) .analysis-tree-toolbar')?.getBoundingClientRect().height || 0;
      const reserve = Math.max(240, Math.ceil(fixed + toolbar + 84 + 12));
      const mobileMinimum = Math.min(bounds.width - gutter, 320, Math.max(220, window.innerHeight * 0.5));
      const square = Math.floor(mobile
        ? Math.min(bounds.width - gutter, Math.max(mobileMinimum, available - reserve))
        : Math.min(760, available, Math.max(180, bounds.width - panel - 20 - gutter)));
      element.style.setProperty("--analysis-square", `${square}px`);
      // Explicitly expanded mobile tools may need natural page scroll; never clip notation.
      element.style.setProperty("--analysis-available-height", `${mobile ? Math.max(available, square + reserve) : available}px`);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    measure();
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    if (element.parentElement?.parentElement) observer.observe(element.parentElement.parentElement);
    const heading = element.parentElement?.querySelector(".analysis-workbench-heading");
    if (heading) observer.observe(heading);
    element.querySelectorAll(".analysis-console-position, .analysis-engine, .analysis-board-navigation, .analysis-console-tabs, .analysis-tree-toolbar, .analysis-console-footer").forEach((node) => observer.observe(node));
    window.addEventListener("resize", schedule);
    void document.fonts.ready.then(schedule);
    return () => { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("resize", schedule); };
  }, [active, layoutKey]);
  return workspace;
}
