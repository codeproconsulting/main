import { useEffect, useRef, useState } from "react";
import { useLocation, useOutletContext, useSubmit } from "react-router";
import type { MouseEvent } from "react";

export type LeadPlace = {
  listKey: string;
  id: string;
  filters: Record<string, string>;
  offset: number;
  horizontal: number;
  arrow: boolean;
  responseFirst?: boolean;
  responseLink?: boolean;
};
export type LeadNavigation = {
  place?: LeadPlace;
  remember: (place?: LeadPlace) => void;
};

export function useLeadReturn(id: string) {
  const { place } = useOutletContext<LeadNavigation>();
  return place?.id === id ? place.listKey : undefined;
}

export function useLeadList(applied: Record<string, string>, error?: string) {
  const { place, remember } = useOutletContext<LeadNavigation>();
  const location = useLocation();
  const submit = useSubmit();
  const [resume] = useState(() =>
    place && (place.listKey === location.key || place.listKey === location.state?.leadPage)
      ? {
          place,
          originalKey: location.key,
          refresh: Object.keys(place.filters).some((k) => place.filters[k] !== applied[k]),
        }
      : undefined,
  );
  const submitted = useRef(false);
  const focused = useRef(false);
  const [moved, setMoved] = useState<string>();
  const waiting = Boolean(resume?.refresh && resume.originalKey === location.key && !error);
  useEffect(() => {
    // Discard the private query on a fresh visit or filter change.
    if (place && !resume && place.listKey !== location.key) remember(undefined);
  }, [location.key, place, remember, resume]);
  useEffect(() => {
    if (!resume || submitted.current) return;
    submitted.current = true;
    if (resume.refresh) {
      // Re-run only a read. Never persist searches in history, the URL or browser storage.
      void submit(
        { ...resume.place.filters, intent: "search" },
        { method: "post", action: "/admin/leads", replace: true, preventScrollReset: true },
      );
    }
  }, [resume, submit]);
  useEffect(() => {
    if (!resume || waiting || focused.current || error) return;
    const frame = requestAnimationFrame(() => {
      focused.current = true;
      const saved = resume.place;
      const row = document.getElementById("enquiry-" + saved.id);
      const link = row?.querySelector<HTMLElement>(saved.responseLink && row.querySelector("[data-response-link]") ? "[data-response-link]" : saved.arrow ? "[data-arrow]" : "[data-contact]");
      if (!link || !row) {
        setMoved(location.key);
        const title = document.getElementById("lead-page-summary");
        title?.focus({ preventScroll: true });
        title?.scrollIntoView({ block: "center" });
        return;
      }
      const wrapper = row.closest(".crm-table-wrap");
      if (wrapper) wrapper.scrollLeft = saved.horizontal;
      link.focus({ preventScroll: true });
      window.scrollBy(
        0,
        row.getBoundingClientRect().top -
          Math.min(Math.max(saved.offset, 48), window.innerHeight - row.offsetHeight - 24),
      );
      if (link.getBoundingClientRect().right > window.innerWidth || link.getBoundingClientRect().left < 0)
        link.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [resume, waiting, location.key, error]);

  function open(event: MouseEvent<HTMLAnchorElement>, id: string, arrow = false, responseFirst = false, responseLink = false) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const row = event.currentTarget.closest("tr");
    remember({
      listKey: location.key,
      id,
      filters: applied,
      arrow,
      responseFirst,
      responseLink,
      offset: row?.getBoundingClientRect().top ?? 120,
      horizontal: row?.closest(".crm-table-wrap")?.scrollLeft ?? 0,
    });
  }
  // A failed restore must never leave the default, unfiltered list looking like a match.
  const retry = resume?.refresh && error && !focused.current ? resume.place.filters : undefined;
  return { open, waiting, retry, moved: moved === location.key, pageKey: location.key, responseFirst: resume?.place.responseFirst };
}
