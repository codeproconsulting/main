import { useEffect, useRef, useState } from "react";
import { Form, useFetcher, useNavigation, useRevalidator } from "react-router";
import { Bookmark, Check } from "lucide-react";
import { stageLabel, noFirstContactStage } from "./domain";
import { communicationReviewLabels } from "./communication-review-domain";
import { PageFields } from "./lead-batch";
import type { SavedFilters } from "./lead-view-filters";
import type { action } from "./leads";

type Criteria = {
  stage: string;
  priority: string;
  filters: SavedFilters;
  ownerLabel?: string;
  teamLabel?: string;
};
type Saved = Criteria & {
  $id: string;
  name: string;
  revision: string;
  blocked?: string;
};
type Props = {
  views: Saved[];
  current: Criteria;
  applied: Record<string, string>;
  namesAvailable: boolean;
  expanded: boolean;
  permissionViews: boolean;
  people: { $id: string; name: string }[];
  teams: { id: string; name: string; branch: string }[];
};
const labels = {
  owner: "Counselor",
  team: "Team",
  service: "Service",
  destination: "Destination",
  source: "Source",
  receivedFrom: "Received from",
  receivedThrough: "Received through",
  tag: "Tag",
  intake: "Intake",
  permission: "Communication",
};
function criteria(item: Criteria) {
  const list: [string, string][] = [];
  if (item.stage)
    list.push(["Stage", item.stage === noFirstContactStage ? "No first contact" : stageLabel(item.stage)]);
  if (item.priority) list.push(["Priority", item.priority]);
  for (const key of Object.keys(labels) as (keyof SavedFilters)[]) {
    const raw = item.filters[key];
    if (!raw) continue;
    const text =
      key === "owner"
        ? raw === "-"
          ? "Unassigned"
          : item.ownerLabel || "Unavailable counselor"
        : key === "team"
          ? item.teamLabel || "Unavailable team"
          : key === "permission"
            ? communicationReviewLabels[raw as keyof typeof communicationReviewLabels]
            : raw;
    list.push([labels[key], text || "Unavailable"]);
  }
  return list;
}
function title(item: Saved) {
  const values = criteria(item);
  return (
    item.name ||
    values
      .slice(0, 2)
      .map(([, value]) => value)
      .join(" · ") + (values.length > 2 ? " +" + (values.length - 2) : "")
  );
}
function CriteriaList({ item }: { item: Criteria }) {
  return (
    <dl className="view-filters">
      {criteria(item).map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function ViewFields({ item }: { item: Criteria }) {
  const { owner, receivedFrom, receivedThrough, ...other } = item.filters;
  return (
    <PageFields
      filters={{
        stage: item.stage,
        priority: item.priority,
        ...other,
        ...(owner ? { assigned: owner } : {}),
        ...(receivedFrom ? { from: receivedFrom } : {}),
        ...(receivedThrough ? { through: receivedThrough } : {}),
      }}
    />
  );
}

export function LeadViews({
  views,
  current,
  applied,
  namesAvailable,
  expanded,
  permissionViews,
  people,
  teams,
}: Props) {
  const mutation = useFetcher<typeof action>(),
    nav = useNavigation(),
    refresh = useRevalidator();
  const [edit, setEdit] = useState<{
    mode: "rename" | "remove";
    view: Saved;
  }>();
  const [name, setName] = useState(""),
    [newName, setNewName] = useState(""),
    [find, setFind] = useState("");
  const [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const busy = mutation.state !== "idle" || nav.state !== "idle" || refresh.state !== "idle";
  const submitted = useRef(false),
    notice = useRef<HTMLParagraphElement>(null);
  const currentItem = {
    ...current,
    ownerLabel: people.find((p) => p.$id === current.filters.owner)?.name,
    teamLabel: teams.find((t) => t.id === current.filters.team)?.name,
  };
  const saved = views.find(
    (view) =>
      stageLabel(view.stage) === stageLabel(current.stage) &&
      view.priority === current.priority &&
      JSON.stringify(view.filters) === JSON.stringify(current.filters),
  );
  const available = !!(current.stage || current.priority || Object.keys(current.filters).length);
  const unsupported =
    (current.filters.owner && current.filters.owner !== "-" && !currentItem.ownerLabel) ||
    (current.filters.team && !currentItem.teamLabel)
      ? "Review the counselor or team filter before saving."
      : current.filters.permission && !permissionViews
        ? "Clear the communication filter before saving a view. It cannot be saved here."
        : !expanded && Object.keys(current.filters).length
          ? "This CRM only saves stage and priority. Clear the other filters first."
          : "";
  const needle = find.trim().toLowerCase();
  const shown = needle
    ? views.filter((item) => [title(item), ...criteria(item).flat()].join(" ").toLowerCase().includes(needle))
    : views;
  const begin = (mode: "rename" | "remove", view: Saved) => {
    setName(view.name);
    setMessage("");
    setError("");
    setEdit({ mode, view });
  };
  function before(event: React.FormEvent<HTMLFormElement>) {
    if (busy || submitted.current) {
      event.preventDefault();
      return;
    }
    submitted.current = true;
    setMessage("");
    setError("");
  }
  useEffect(() => {
    if (mutation.state !== "idle" || !submitted.current || !mutation.data) return;
    submitted.current = false;
    const reply = mutation.data;
    if (reply.kind === "view") {
      setEdit(undefined);
      setNewName("");
      setFind("");
      setError("");
      setMessage(
        reply.operation === "rename"
          ? "View renamed."
          : reply.operation === "remove"
            ? "View removed. Your enquiries are unchanged."
            : "View saved for your account.",
      );
    } else
      setError(
        reply.kind === "error" ? reply.error : "Save unconfirmed. Check your saved views before retrying.",
      );
    requestAnimationFrame(() => notice.current?.focus({ preventScroll: true }));
  }, [mutation.state, mutation.data]);
  return (
    <details className="lead-saved">
      <summary>Saved views ({views.length})</summary>
      <div className="view-body">
        <section className="view-current">
          <h2>
            <Bookmark size={17} aria-hidden="true" /> Current filters
          </h2>
          {available ? <CriteriaList item={currentItem} /> : <p>Apply a filter to save your first view.</p>}
          {applied.q && <p>Free-text search is not saved. Opening a view clears that search.</p>}
          {unsupported ? (
            <p role="status">{unsupported}</p>
          ) : saved ? (
            <p className="view-match">
              Saved as <strong>{title(saved)}</strong>
            </p>
          ) : (
            available && (
              <mutation.Form method="post" onSubmit={before} className="view-line" preventScrollReset>
                <input type="hidden" name="intent" value="save-view" />
                <ViewFields item={current} />
                {namesAvailable && (
                  <label>
                    Private view name
                    <input
                      name="viewName"
                      type="text"
                      value={newName}
                      required
                      maxLength={64}
                      onChange={(event) => setNewName(event.target.value)}
                      autoComplete="off"
                      placeholder="Italy · New enquiries"
                      disabled={!!edit || busy}
                    />
                  </label>
                )}
                <button
                  className="crm-button"
                  disabled={!!edit || busy || (namesAvailable && !newName.trim())}
                >
                  Save current filters
                </button>
              </mutation.Form>
            )
          )}
          {namesAvailable && available && !saved && !unsupported && (
            <small>Use a description of the filters. Leave out contact details.</small>
          )}
        </section>
        {error || message ? (
          <div className="view-line">
            <p
              className={error ? "crm-alert" : "crm-success"}
              ref={notice}
              tabIndex={-1}
              role={error ? "alert" : "status"}
            >
              {error || message}
            </p>
            {error && (
              <button
                type="button"
                disabled={busy}
                className="crm-button secondary"
                onClick={() => {
                  setEdit(undefined);
                  setError("");
                  setMessage("");
                  void refresh.revalidate();
                }}
              >
                Refresh saved views
              </button>
            )}
          </div>
        ) : null}
        {views.length > 0 && (
          <div className="view-line">
            <h2>My saved views</h2>
            {views.length > 4 && (
              <label>
                Find a view
                <input
                  type="search"
                  disabled={!!edit || busy}
                  value={find}
                  onChange={(e) => setFind(e.target.value)}
                  maxLength={100}
                />
              </label>
            )}
          </div>
        )}
        {views.length > 0 && !shown.length && <p role="status">No saved views match that search.</p>}
        <ul className="view-list">
          {shown.map((view) => {
            const active = !!(saved?.$id === view.$id && !applied.q);
            const chosen = edit?.view.$id === view.$id;
            const changed = chosen && edit.view.revision !== view.revision;
            return (
              <li key={view.$id} className={active ? "is-current" : ""}>
                <div className="view-description">
                  <h3>
                    {title(view)}{" "}
                    {active && (
                      <span>
                        <Check size={14} aria-hidden="true" /> Active
                      </span>
                    )}
                  </h3>
                  <CriteriaList item={view} />
                  {view.blocked && <p role="status">{view.blocked}</p>}
                </div>
                {chosen ? (
                  <mutation.Form method="post" onSubmit={before} className="view-confirm" preventScrollReset>
                    <ViewFields item={edit.view} />
                    <input type="hidden" name="viewRevision" value={edit.view.revision} />
                    <input type="hidden" name="intent" value={edit.mode + "-view"} />
                    {changed ? (
                      <p role="alert">The view changed. Cancel and check the latest details.</p>
                    ) : edit.mode === "rename" ? (
                      <label>
                        New view name
                        <input
                          name="viewName"
                          autoComplete="off"
                          autoFocus
                          required
                          maxLength={64}
                          disabled={busy}
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                        />
                      </label>
                    ) : (
                      <p>Remove this private view? Enquiries and active filters will stay in place.</p>
                    )}
                    <div className="view-actions">
                      <button
                        type="button"
                        className="crm-button secondary"
                        disabled={busy}
                        onClick={() => {
                          setEdit(undefined);
                          setError("");
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        className="crm-button"
                        disabled={
                          busy ||
                          changed ||
                          (edit.mode === "rename" && (!name.trim() || name.trim() === view.name))
                        }
                      >
                        {edit.mode === "rename" ? "Save name" : "Confirm removal"}
                      </button>
                    </div>
                  </mutation.Form>
                ) : (
                  <div className="view-actions">
                    <Form method="post" action="/admin/leads">
                      <input type="hidden" name="intent" value="apply-view" />
                      <input type="hidden" name="viewRevision" value={view.revision} />
                      <PageFields filters={applied} />
                      <button
                        className="crm-button secondary"
                        aria-label={"Open " + title(view)}
                        disabled={!!edit || busy || !!view.blocked}
                      >
                        Open view
                      </button>
                    </Form>
                    {namesAvailable && (
                      <button
                        type="button"
                        className="view-button"
                        aria-label={"Rename " + title(view)}
                        disabled={busy || !!edit}
                        onClick={() => begin("rename", view)}
                      >
                        Rename
                      </button>
                    )}
                    <button
                      type="button"
                      className="view-button"
                      aria-label={"Remove " + title(view)}
                      disabled={busy || !!edit}
                      onClick={() => begin("remove", view)}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
