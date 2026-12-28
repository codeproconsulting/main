import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useLocation, useOutletContext } from 'react-router';

// The authenticated layout remounts on identity, role and team changes. Keep this
// marker in memory, so browser Back can restore a control without storing any rows.
export type TaskPlace = { key: string; control: string; top: number };
export type TaskNavigation = {
  taskPlace?: TaskPlace;
  rememberTask: (value?: TaskPlace) => void;
};
const marker = /^follow-up-(?:detail|enquiry|row)-[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
const renewed = 'Your time window expired. Showing the first page with a new cutoff.';
const moved = 'That follow-up is no longer on this page. Your filters are still applied.';

export function useTaskPlace(changedId?: string, refreshed = false) {
  const location = useLocation();
  const context = useOutletContext<TaskNavigation>();
  const [notice, setNotice] = useState<{ key: string; message: string }>();
  const saved = useRef(context?.taskPlace);
  const restored = useRef('');
  const entry = location.key;
  const hash = location.hash.slice(1);
  const leaving = context?.rememberTask;
  useEffect(() => {
    if (restored.current === entry) return;
    const prior = saved.current?.key === entry ? saved.current : undefined;
    const selected = changedId
      ? 'follow-up-row-' + changedId
      : (prior?.control ?? (marker.test(hash) ? hash : undefined));
    const restarted = refreshed || (!selected && hash === 'follow-up-renewed');
    if (!selected && !restarted) return;
    const frame = requestAnimationFrame(() => {
      restored.current = entry;
      leaving?.(undefined);
      const element = selected && marker.test(selected) ? document.getElementById(selected) : null;
      const valid = element?.closest('.crm-followup');
      if (restarted || !valid || !element) {
        setNotice({ key: entry, message: restarted ? renewed : moved });
        return;
      }
      element.focus({ preventScroll: true });
      if (prior && prior.control === selected) {
        const top = Math.max(60, Math.min(prior.top, window.innerHeight - 60));
        window.scrollBy(0, element.getBoundingClientRect().top - top);
      } else element.scrollIntoView({ block: changedId ? 'start' : 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [entry, hash, changedId, refreshed, leaving]);
  useEffect(() => {
    if (notice?.key !== entry) return;
    const node = document.getElementById('follow-up-return-status');
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: 'center' });
  }, [notice, entry]);
  function rememberTask(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.metaKey ||
      event.shiftKey ||
      event.ctrlKey
    )
      return;
    const el = event.currentTarget;
    if (marker.test(el.id)) leaving?.({ key: entry, control: el.id, top: el.getBoundingClientRect().top });
  }
  return {
    rememberTask,
    returnNotice:
      notice?.key === entry ? (
        <p className="crm-alert" tabIndex={-1} id="follow-up-return-status" role="status">
          {notice.message}
        </p>
      ) : null,
  };
}
