import { useRef, useState } from "react";
import { Form, Link, useNavigation } from "react-router";
import { ArrowUpRight, Check, X } from "lucide-react";
import {
  bulkLeadLimit,
  priorities,
  requiresClosureReason,
  stageChoices,
  stageLabel,
  type Lead,
  type Staff,
} from "./domain";
import { useStaffDate } from "./display-timezone";
import { Badge } from "./ui";
import LeadSchedule from "./lead-schedule";
import type { ResponseCoverage } from "./response-coverage.server";
import type { TaskDate } from "./lead-task-dates.server";
import type { useLeadList } from "./lead-continuity";

type Row = Pick<
  Lead,
  | "$id"
  | "name"
  | "email"
  | "owner"
  | "stage"
  | "priority"
  | "version"
  | "service"
  | "country"
  | "nextFollowUp"
> &
  TaskDate & ResponseCoverage;

function undated(row: Row) {
  return Boolean(row.responses && "current" in row.responses && row.responses.undated);
}

function responseLabel(data: NonNullable<Row["responses"]>) {
  if ("unavailable" in data) return "Check history";
  if (!data.current) return "Espo · " + data.earlier + " earlier";
  return "Espo · " + data.current + (data.current === 1 ? " response" : " responses");
}

type Change = { stage: string; priority: string; owner: string; reason: string };
const emptyChange: Change = { stage: "", priority: "", owner: "", reason: "" };
const routing = "@round-robin";

export function PageFields({ filters }: { filters: Record<string, string> }) {
  return (
    <>
      {Object.entries(filters).map(([key, value]) => (
        <input type="hidden" name={key} value={value} key={key} />
      ))}
    </>
  );
}

export function LeadBatch({
  rows: page,
  initialResponseFirst,
  team,
  assignees,
  manager,
  followUpBatchId,
  reminderOffsetsAvailable,
  filters,
  open,
}: {
  rows: Row[];
  initialResponseFirst?: boolean;
  team: Staff[];
  assignees: Staff[];
  manager: boolean;
  followUpBatchId?: string;
  reminderOffsetsAvailable?: boolean;
  filters: Record<string, string>;
  open: ReturnType<typeof useLeadList>["open"];
}) {
  const date = useStaffDate();
  const busy = useNavigation().state !== "idle";
  const [first, setFirst] = useState(Boolean(initialResponseFirst));
  const count = page.filter(undated).length;
  const responseFirst = first && count > 0;
  const rows = responseFirst ? [...page.filter(undated), ...page.filter(row => !undated(row))] : page;
  const [selected, setSelected] = useState<string[]>([]);
  const [change, setChange] = useState(emptyChange);
  const [scheduling, setScheduling] = useState(false);
  const [review, setReview] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const posting = useRef(false);
  const picked = rows.filter((row) => selected.includes(row.$id));
  const ownerName = (id: string) =>
    team.find((member) => member.$id === id)?.name || (id ? "Assigned counselor" : "Unassigned");
  const round = change.owner === routing;
  const reasonRequired =
    !!change.owner || picked.some((lead) => requiresClosureReason(lead.stage, change.stage));
  function changes(row: Row) {
    const lines = [];
    if (change.stage && stageLabel(row.stage) !== change.stage)
      lines.push("Stage · " + stageLabel(row.stage) + " → " + change.stage);
    if (change.priority && (row.priority || "Normal") !== change.priority)
      lines.push("Priority · " + (row.priority || "Normal") + " → " + change.priority);
    if (change.owner && change.owner !== row.owner)
      lines.push(
        "Counselor · " + ownerName(row.owner) + " → " + (round ? "Round robin" : ownerName(change.owner)),
      );
    return lines;
  }
  const changing = picked.filter((row) => changes(row).length > 0);
  const canRoute =
    picked.every(
      (row) =>
        !row.owner && !["Converted", "Lost", "Archived", "Not eligible"].includes(stageLabel(row.stage)),
    ) &&
    !change.stage &&
    !change.priority;
  const invalidRouting = round && !canRoute;
  const canReview =
    changing.length > 0 &&
    changing.length <= bulkLeadLimit &&
    !invalidRouting &&
    (!reasonRequired || !!change.reason.trim());
  function step(next: boolean) {
    setReview(next);
    requestAnimationFrame(() => {
      title.current?.focus();
      modal.current?.scrollTo(0, 0);
    });
  }
  function clear() {
    setSelected([]);
    setReview(false);
    setChange(emptyChange);
  }
  function toggle(id: string) {
    if (busy) return;
    if (selected.length === 1 && selected[0] === id) {
      clear();
      return;
    }
    setSelected((ids) =>
      ids.includes(id)
        ? ids.filter((value) => value !== id)
        : ids.length < bulkLeadLimit
          ? [...ids, id]
          : ids,
    );
  }
  return (
    <>
      {count > 0 && (
        <div className="crm-response-order">
          <span role="status">
            <strong>Espo · {count} without a date</strong>
            <small>Answered on this page, with no visible task date or reminder</small>
          </span>
          {count < rows.length && (
            <button type="button" aria-pressed={responseFirst} disabled={busy}
              className="crm-button secondary" onClick={() => setFirst(!responseFirst)}>
              {responseFirst ? "Restore order" : "No date first"}
            </button>
          )}
        </div>
      )}
      {manager && rows.length > 0 && (
        <Form
          method="post"
          id="bulk-leads"
          className="crm-lead-batch"
          onSubmit={(event) => {
            if (!review || !canReview || busy || posting.current) {
              event.preventDefault();
              if (!review && canReview) step(true);
              return;
            }
            posting.current = true;
          }}
        >
          <input type="hidden" name="intent" value="bulk-update" />
          <PageFields filters={filters} />
          <span role="status">
            {picked.length
              ? picked.length + " of " + bulkLeadLimit + " selected"
              : "Choose up to " + bulkLeadLimit + " on this page"}
          </span>
          <div className="lead-controls">
            {picked.length > 0 ? (
              <>
                <button type="button" className="crm-button secondary" onClick={clear} disabled={busy}>
                  Clear
                </button>
                {followUpBatchId && (
                  <button
                    type="button"
                    className="crm-button secondary"
                    onClick={() => setScheduling(true)}
                    disabled={busy}
                  >
                    Schedule follow-ups
                  </button>
                )}
                <button
                  type="button"
                  className="crm-button"
                  disabled={busy}
                  onClick={() => {
                    modal.current?.showModal();
                    step(false);
                  }}
                >
                  Edit selected
                </button>
              </>
            ) : (
              <button
                type="button"
                className="crm-button secondary"
                disabled={busy}
                onClick={() => setSelected(rows.slice(0, bulkLeadLimit).map((row) => row.$id))}
              >
                {rows.length > bulkLeadLimit
                  ? "Select first " + bulkLeadLimit
                  : "Select page (" + rows.length + ")"}
              </button>
            )}
          </div>
          <dialog
            ref={modal}
            aria-labelledby="lead-batch-title"
            onCancel={(event) => {
              if (busy) event.preventDefault();
            }}
            className="lead-batch-dialog"
          >
            <div className="lead-bar">
              <h2 ref={title} id="lead-batch-title" tabIndex={-1}>
                {review ? "Review changes" : "Edit selected enquiries"}
              </h2>
              <button
                type="button"
                className="crm-button secondary"
                disabled={busy}
                onClick={() => modal.current?.close()}
                aria-label="Close bulk editor"
              >
                <X size={18} />
              </button>
            </div>
            {review ? (
              <div className="crm-form">
                <p>
                  {changing.length} of {picked.length} selected will be submitted. Unchanged enquiries will be
                  left out.
                </p>
                <input type="hidden" name="bulkStage" value={change.stage} />
                <input type="hidden" name="bulkPriority" value={change.priority} />
                <input type="hidden" name="bulkOwner" value={change.owner} />
                <input type="hidden" name="reason" value={change.reason.trim()} />
                {change.reason.trim() && (
                  <p>
                    <strong>Reason</strong> · {change.reason.trim()}
                  </p>
                )}
                <ul className="lead-batch-review">
                  {picked.map((row) => {
                    const lines = changes(row);
                    return (
                      <li key={row.$id}>
                        <strong>{row.name}</strong> <small>{row.$id}</small>
                        {lines.length ? (
                          <>
                            <input type="hidden" name="selected" value={row.$id + ":" + row.version} />
                            {lines.map((line) => (
                              <p key={line}>{line}</p>
                            ))}
                          </>
                        ) : (
                          <p>No changes</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="crm-muted">
                  Each enquiry is checked again. You’ll see a separate result for each submission.
                </p>
                <div className="lead-controls">
                  <button
                    type="button"
                    className="crm-button secondary"
                    disabled={busy}
                    onClick={() => step(false)}
                  >
                    Back to edit
                  </button>
                  <button type="submit" className="crm-button" disabled={busy || !canReview}>
                    <Check size={16} />
                    {busy ? "Applying…" : "Apply to " + changing.length}
                  </button>
                </div>
              </div>
            ) : (
              <div className="crm-form">
                <p>
                  {picked.length} selected · Page {filters.page}
                </p>
                <div className="crm-two-col">
                  <label>
                    Set stage
                    <select
                      value={change.stage}
                      disabled={round}
                      onChange={(e) => setChange({ ...change, stage: e.target.value })}
                    >
                      <option value="">Keep current stage</option>
                      {stageChoices.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Set priority
                    <select
                      value={change.priority}
                      disabled={round}
                      onChange={(e) => setChange({ ...change, priority: e.target.value })}
                    >
                      <option value="">Keep current priority</option>
                      {priorities.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Assign to
                  <select
                    value={change.owner}
                    onChange={(e) => setChange({ ...change, owner: e.target.value })}
                  >
                    <option value="">Keep current assignment</option>
                    <option value={routing} disabled={!canRoute}>
                      Round robin (unassigned only)
                    </option>
                    {assignees.map((person) => (
                      <option key={person.$id} value={person.$id}>
                        {person.name}
                      </option>
                    ))}
                  </select>
                </label>
                {invalidRouting && (
                  <p role="alert">Round robin needs unassigned enquiries with no other changes.</p>
                )}
                <label>
                  Reason {reasonRequired ? "(required)" : "(optional)"}
                  <textarea
                    maxLength={2000}
                    required={reasonRequired}
                    value={change.reason}
                    onChange={(e) => setChange({ ...change, reason: e.target.value })}
                  />
                </label>
                {(change.owner || change.stage || change.priority) && !changing.length && (
                  <p role="status">These enquiries already match your choices.</p>
                )}
                <div className="lead-controls">
                  <button
                    type="button"
                    className="crm-button secondary"
                    onClick={() => {
                      setChange(emptyChange);
                      modal.current?.close();
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="crm-button"
                    disabled={!canReview || busy}
                    onClick={() => step(true)}
                  >
                    Review changes
                  </button>
                </div>
              </div>
            )}
          </dialog>
        </Form>
      )}
      {manager && scheduling && followUpBatchId && picked.length > 0 && (
        <LeadSchedule
          rows={picked}
          batchId={followUpBatchId}
          filters={filters}
          reminders={!!reminderOffsetsAvailable}
          ownerName={ownerName}
          onDismiss={() => setScheduling(false)}
        />
      )}
      {!!rows.length && (
        <div className="crm-table-wrap">
          <table role="table" aria-labelledby="lead-page-summary" className="crm-table crm-lead-table">
            <thead role="rowgroup">
              <tr role="row">
                {manager && (
                  <th role="columnheader" scope="col">
                    Select
                  </th>
                )}
                <th role="columnheader" scope="col">
                  Contact
                </th>
                <th role="columnheader" scope="col">
                  Service &amp; destination
                </th>
                <th role="columnheader" scope="col">
                  Stage
                </th>
                <th role="columnheader" scope="col">
                  Priority
                </th>
                <th role="columnheader" scope="col">
                  Assigned to
                </th>
                <th role="columnheader" scope="col">
                  Next follow-up
                </th>
                <th role="columnheader" scope="col" aria-label="Open enquiry" />
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.map((lead) => {
                const checked = selected.includes(lead.$id);
                return (
                  <tr role="row" key={lead.$id} id={"enquiry-" + lead.$id} data-selected={checked}>
                    {manager && (
                      <td role="cell" className="lead-select">
                        <label className="lead-check">
                          <input
                            type="checkbox"
                            aria-label={"Select " + lead.name}
                            checked={checked}
                            disabled={busy || (!checked && picked.length >= bulkLeadLimit)}
                            onChange={() => toggle(lead.$id)}
                          />
                        </label>
                      </td>
                    )}
                    <td role="cell" className="lead-contact">
                      <Link
                        data-contact
                        to={"/admin/leads/" + lead.$id}
                        onClick={(event) => open(event, lead.$id, false, responseFirst)}
                      >
                        <strong>{lead.name}</strong>
                        <small>{lead.email || lead.$id}</small>
                      </Link>
                    </td>
                    <td role="cell" className="lead-service">
                      {lead.service}
                      <small>{lead.country || "Destination to confirm"}</small>
                    </td>
                    <td role="cell" className="lead-stage">
                      <Badge tone={lead.stage === "New" ? "pink" : "neutral"}>{stageLabel(lead.stage)}</Badge>
                    </td>
                    <td role="cell" className="lead-priority">
                      <Badge tone={lead.priority === "Urgent" ? "pink" : "neutral"}>
                        {lead.priority || "Normal"}
                      </Badge>
                    </td>
                    <td role="cell" className="lead-owner">
                      <span aria-hidden="true">Assigned to</span>
                      {ownerName(lead.owner)}
                    </td>
                    <td role="cell" className="lead-due">
                      <span aria-hidden="true">Next follow-up</span>
                      <div>
                        {lead.openTaskDueAt && <div>Task · {date(lead.openTaskDueAt)}</div>}
                        {lead.nextFollowUp && <div>Reminder · {date(lead.nextFollowUp)}</div>}
                        {lead.checkTasks && <small>Check task list</small>}
                        {!lead.openTaskDueAt && !lead.nextFollowUp && !lead.checkTasks && "No date recorded"}
                        {lead.responses && (
                          <Link
                            data-response-link
                            data-undated={undated(lead)}
                            aria-label={responseLabel(lead.responses) + " for " + lead.name}
                            to={"/admin/leads/" + lead.$id + ("unavailable" in lead.responses ? "" : "#imported-responses")}
                            onClick={(event) => open(event, lead.$id, false, responseFirst, true)}
                          >
                            {responseLabel(lead.responses)}
                          </Link>
                        )}
                      </div>
                    </td>
                    <td role="cell" className="lead-open">
                      <Link
                        data-arrow
                        aria-label={"Open " + lead.name}
                        to={"/admin/leads/" + lead.$id}
                        onClick={(event) => open(event, lead.$id, true, responseFirst)}
                      >
                        <ArrowUpRight size={18} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
