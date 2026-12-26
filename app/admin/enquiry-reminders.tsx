import { useEffect, useRef, useState } from "react";
import { AlarmClock, ArrowRight, CalendarDays, Clock3, RefreshCw } from "lucide-react";
import {
  data,
  Form,
  Link,
  useActionData,
  useBlocker,
  useLoaderData,
  useLocation,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import { boundedBody } from "~/lib/request-body.server";
import { requireStaff, sameOrigin } from "./auth.server";
import { changeReminder, readReminder, reminderQueue } from "./enquiry-reminders.server";
import {
  reminderWindows,
  reminderLabels,
  reminderScopes,
  reminderReturn,
  type ReminderScope,
  type ReminderWindow,
} from "./enquiry-reminder";
import { officeDateTimeValue } from "./office-date";
import { useStaffDate, useStaffTimezone } from "./display-timezone";
import { Back, Empty, PageHeading } from "./ui";

const root = "/admin/enquiry-reminders";
const privateHeaders = { "Cache-Control": "private, no-store" };
type Queue = Awaited<ReturnType<typeof reminderQueue>>;
type Item = Awaited<ReturnType<typeof readReminder>>;

export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  try {
    if (params.id)
      return data(
        { kind: "editor" as const, item: await readReminder(staff, params.id) },
        { headers: privateHeaders },
      );
    return data(
      { kind: "queue" as const, queue: await reminderQueue(staff, new URL(request.url).searchParams) },
      { headers: privateHeaders },
    );
  } catch (error) {
    if (error instanceof Response && [401, 403].includes(error.status)) throw error;
    const errorStatus = error instanceof Response ? error.status : 503;
    const message =
      errorStatus === 400
        ? "This reminder filter expired or is invalid. Refresh to see current dates."
        : [404, 409].includes(errorStatus)
          ? "This enquiry is no longer available for reminder changes."
          : "Could not load enquiry reminders. No dates have been changed.";
    return data({ kind: "error" as const, message }, { status: errorStatus, headers: privateHeaders });
  }
}

function inputInstant(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return "";
  try {
    return new Date(officeDateTimeValue(value)).toISOString();
  } catch {
    return "";
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request);
  sameOrigin(request);
  if (request.method !== "POST" || !params.id) throw new Response("Method not allowed.", { status: 405 });
  if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get("content-type") || ""))
    throw new Response("Expected a form.", { status: 415 });
  try {
    const fields = new URLSearchParams(await (await boundedBody(request, 8192, "Reminder")).text());
    const keys = ["version", "previous", "operation", "dueAt", "reason"];
    if (fields.size !== keys.length || keys.some((name) => fields.getAll(name).length !== 1))
      throw new Response("Check the reminder fields.", { status: 400 });
    const raw = fields.get("dueAt") || "";
    const dueAt = inputInstant(raw);
    if (!/^[1-9]\d*$/.test(fields.get("version") || ""))
      throw new Response("Reload this enquiry.", { status: 409 });
    if (raw && !dueAt) throw new Response("Select a date and time in Pakistan time.", { status: 400 });
    const result = await changeReminder(staff, params.id, {
      ...Object.fromEntries(fields),
      version: Number(fields.get("version")),
      dueAt,
    });
    return data({ ok: true as const, result }, { headers: privateHeaders });
  } catch (error) {
    if (error instanceof Response && [401, 403].includes(error.status)) throw error;
    const status = error instanceof Response ? error.status : 503;
    const errorText =
      error instanceof Response && [400, 409, 413].includes(status)
        ? await error.text()
        : "Save could not be confirmed. Reload and compare the date before trying again.";
    return data(
      { ok: false as const, error: errorText, reload: ![400, 413].includes(status) },
      { status, headers: privateHeaders },
    );
  }
}

function listQuery(q: Queue, window: ReminderWindow = q.window, scope: ReminderScope = q.scope, page = 1) {
  return "?" + new URLSearchParams({ window, scope, page: String(page), asOf: q.asOf });
}

function TaskContext({ item }: { item: Item }) {
  const date = useStaffDate();
  return (
    <>
      {item.taskAt && <p className="reminder-task">Open task · {date(item.taskAt)}</p>}
      {item.checkTasks && <p className="crm-muted">Check the full task history.</p>}
    </>
  );
}

const icons = { overdue: AlarmClock, today: Clock3, later: CalendarDays };
function ReminderQueue({ queue: q }: { queue: Queue }) {
  const date = useStaffDate(),
    timezone = useStaffTimezone(),
    navigation = useNavigation();
  const params = listQuery(q, q.window, q.scope, q.page);
  const total = q.counts[q.window];
  const first = (q.page - 1) * q.pageSize + 1;
  return (
    <>
      <Back to="/admin/tasks">Follow-ups</Back>
      <PageHeading
        eyebrow="FOLLOW-UPS"
        title="Enquiry reminders"
        description="Dates set directly on enquiries. Scheduled tasks keep their own deadlines."
      >
        <Link
          className="crm-button secondary"
          to={root + "?" + new URLSearchParams({ window: q.window, scope: q.scope })}
        >
          <RefreshCw size={16} aria-hidden />
          Refresh
        </Link>
      </PageHeading>
      <section
        className="crm-panel reminder-list"
        aria-label="Enquiry reminder queue"
        aria-busy={navigation.state !== "idle"}
      >
        {q.manager && (
          <nav className="reminder-scopes" aria-label="Reminder ownership">
            {(["all", "mine", "unassigned"] as const).map((scope) => (
              <Link
                key={scope}
                aria-current={scope === q.scope ? "page" : undefined}
                to={root + listQuery(q, q.window, scope)}
              >
                {reminderScopes[scope]}
              </Link>
            ))}
          </nav>
        )}
        <nav className="reminder-windows" aria-label="Reminder dates">
          {reminderWindows.map((window) => {
            const Icon = icons[window];
            return (
              <Link
                key={window}
                data-window={window}
                aria-current={window === q.window ? "page" : undefined}
                to={root + listQuery(q, window)}
              >
                <span>
                  <Icon size={16} aria-hidden />
                  {reminderLabels[window]}
                </span>
                <strong>{q.counts[window].toLocaleString("en-GB")}</strong>
              </Link>
            );
          })}
        </nav>
        <div className="reminder-subtitle">
          <h2>{q.window === "today" ? "Remaining today" : reminderLabels[q.window]}</h2>
          <p className="crm-muted">
            As of {date(q.asOf)} · {timezone}. The office day ends at midnight in Pakistan.
          </p>
        </div>
        {!q.rows.length && (
          <Empty
            title={
              q.page > 1
                ? "This page has changed"
                : q.window === "overdue"
                  ? "No overdue reminders"
                  : "No reminders in this period"
            }
          >
            {q.page > 1 ? (
              <Link className="crm-button secondary" to={root + listQuery(q)}>
                First page
              </Link>
            ) : (
              <>
                Open an enquiry and choose <strong>Set reminder</strong> to add a date.
              </>
            )}
          </Empty>
        )}
        <ul className="reminder-items">
          {q.rows.map((item) => (
            <li key={item.id}>
              <div className="reminder-when">
                <time dateTime={item.dueAt}>{date(item.dueAt)}</time>
                <TaskContext item={item} />
              </div>
              <div className="reminder-who">
                <Link state={{ reminders: params }} to={"/admin/leads/" + item.id}>
                  {item.name}
                </Link>
                <p>
                  {[
                    item.country,
                    item.service,
                    item.stage,
                    q.manager &&
                      (item.assignment === "mine"
                        ? "Mine"
                        : item.assignment === "unassigned"
                          ? "Unassigned"
                          : "Assigned"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <Link
                className="crm-button secondary"
                state={{ reminders: params }}
                aria-label={"Edit reminder for " + item.name}
                to={root + "/" + item.id}
              >
                Edit date <ArrowRight size={15} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        {(q.page > 1 || q.hasMore) && (
          <nav className="reminder-pages" aria-label="Reminder pages">
            {q.page > 1 && (
              <Link className="crm-button secondary" to={root + listQuery(q, q.window, q.scope, q.page - 1)}>
                Previous
              </Link>
            )}
            <span>
              {q.rows.length ? first + "–" + (first + q.rows.length - 1) + " of " + total : "Page " + q.page}
            </span>
            {q.hasMore && (
              <Link className="crm-button secondary" to={root + listQuery(q, q.window, q.scope, q.page + 1)}>
                Next
              </Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}

function Editor({ item }: { item: Item }) {
  const result = useActionData<typeof action>(),
    navigation = useNavigation(),
    location = useLocation(),
    date = useStaffDate(),
    zone = useStaffTimezone();
  const returnTo = reminderReturn(location.state?.reminders);
  const back = returnTo || "/admin/leads/" + item.id;
  const [base] = useState(item),
    [when, setWhen] = useState(""),
    [reason, setReason] = useState(""),
    [clear, setClear] = useState(false),
    [review, setReview] = useState(false);
  const sending = useRef(false);
  const busy = navigation.state !== "idle";
  const success =
    result?.ok &&
    result.result.id === item.id &&
    result.result.version === item.version &&
    result.result.dueAt === item.dueAt;
  const stale = base.version !== item.version || base.dueAt !== item.dueAt;
  const dirty = Boolean(!success && (when || reason || clear));
  const blocker = useBlocker(() => dirty && !sending.current);
  const confirm = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!busy) sending.current = false;
  }, [busy]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (review) confirm.current?.focus();
  }, [review]);
  const reload = Boolean(!success && (stale || result?.ok || result?.reload));
  const proposed = clear ? "" : inputInstant(when);
  const keyToList = returnTo ? "Back to reminders" : "Back to enquiry";
  return (
    <>
      <Back to={back}>{keyToList}</Back>
      <PageHeading
        eyebrow="ENQUIRY REMINDER"
        title={item.name}
        description={[item.country, item.service, item.stage].filter(Boolean).join(" · ")}
      />
      <section className="crm-panel crm-padded reminder-editor">
        <h2>{success ? (item.dueAt ? "Reminder saved" : "Reminder cleared") : "Enquiry reminder"}</h2>
        <p role="status">
          {item.dueAt ? "Current reminder · " + date(item.dueAt) + " · " + zone : "No reminder set"}
        </p>
        <TaskContext item={item} />
        <p className="crm-muted">
          This date is for staff reference. It never sends a message or changes a scheduled task.
        </p>
        {success ? (
          <div className="crm-actions">
            <Link className="crm-button" to={back}>
              {keyToList}
            </Link>
            <Link className="crm-button secondary" to={root}>
              All reminders
            </Link>
          </div>
        ) : (
          <>
            {result && !result.ok && (
              <p role="alert" className="crm-alert">
                {result.error}
              </p>
            )}
            {reload ? (
              <div className="crm-form">
                <p role="alert">
                  Review the current reminder before making another change. Your last request will not be
                  repeated.
                </p>
                <p>Requested · {clear ? "Clear reminder" : proposed ? date(proposed) : "No date chosen"}</p>
                {!!reason && <p>{reason}</p>}
                <Link
                  className="crm-button secondary"
                  state={{ reminders: location.state?.reminders, refresh: location.key }}
                  replace
                  to={location.pathname}
                >
                  Reload enquiry
                </Link>
              </div>
            ) : (
              <Form
                method="post"
                className="crm-form"
                replace
                state={location.state}
                onSubmit={(event) => {
                  if (busy || sending.current) {
                    event.preventDefault();
                    return;
                  }
                  if (!review) {
                    event.preventDefault();
                    const input = event.currentTarget.querySelector<HTMLInputElement>('[name="dueAt"]');
                    if (
                      input &&
                      !clear &&
                      (!proposed ||
                        Date.parse(proposed) <= Date.now() ||
                        Date.parse(proposed) === Date.parse(item.dueAt))
                    ) {
                      input.setCustomValidity("Choose a different time in the future.");
                      input.reportValidity();
                      return;
                    }
                    setReview(true);
                    return;
                  }
                  sending.current = true;
                }}
              >
                <input type="hidden" name="version" value={base.version} />
                <input type="hidden" name="previous" value={base.dueAt} />
                <input type="hidden" name="operation" value={clear ? "clear" : "set"} />
                {review ? (
                  <div className="reminder-review">
                    <h3 ref={confirm} tabIndex={-1}>
                      {clear ? "Clear this reminder?" : "Confirm the new reminder"}
                    </h3>
                    <p>{clear ? "There will be no manual reminder." : date(proposed) + " · " + zone}</p>
                    <p>{reason}</p>
                    <input type="hidden" name="dueAt" value={clear ? "" : when} />
                    <input type="hidden" name="reason" value={reason} />
                  </div>
                ) : (
                  <>
                    {item.dueAt && (
                      <div className="crm-actions">
                        {([false, true] as const).map((value) => (
                          <button
                            type="button"
                            key={String(value)}
                            className={"crm-button" + (clear === value ? "" : " secondary")}
                            aria-pressed={clear === value}
                            onClick={() => setClear(value)}
                          >
                            {value ? "Clear date" : "Reschedule"}
                          </button>
                        ))}
                      </div>
                    )}
                    {!clear && (
                      <label>
                        New date and time (PKT)
                        <input
                          type="datetime-local"
                          name="dueAt"
                          required
                          value={when}
                          onChange={(e) => {
                            e.currentTarget.setCustomValidity("");
                            setWhen(e.currentTarget.value);
                          }}
                        />
                      </label>
                    )}
                    <label>
                      Reason for the change
                      <textarea
                        name="reason"
                        maxLength={500}
                        rows={3}
                        required
                        value={reason}
                        onChange={(e) => setReason(e.currentTarget.value)}
                      />
                    </label>
                  </>
                )}
                <div className="crm-actions">
                  <button
                    type="submit"
                    disabled={busy || !reason.trim() || (!clear && !when)}
                    className="crm-button"
                  >
                    {busy
                      ? "Saving…"
                      : review
                        ? clear
                          ? "Confirm clear"
                          : "Save reminder"
                        : "Review change"}
                  </button>
                  {review && (
                    <button
                      type="button"
                      className="crm-button secondary"
                      disabled={busy}
                      onClick={() => setReview(false)}
                    >
                      Back to edit
                    </button>
                  )}
                  {!review && dirty && (
                    <button
                      type="button"
                      className="crm-button secondary"
                      onClick={() => {
                        setWhen("");
                        setClear(false);
                        setReason("");
                      }}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </Form>
            )}
          </>
        )}
        {blocker.state === "blocked" && (
          <div role="alert" className="crm-alert">
            <p>Leave without saving this reminder?</p>
            <div className="crm-actions">
              <button type="button" className="crm-button secondary" onClick={() => blocker.reset()}>
                Keep editing
              </button>
              <button type="button" className="crm-button" onClick={() => blocker.proceed()}>
                Discard changes
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

export default function EnquiryReminders() {
  const result = useLoaderData<typeof loader>(),
    location = useLocation();
  if (result.kind === "error")
    return (
      <section className="crm-panel crm-padded">
        <p className="crm-alert" role="alert">
          {result.message}
        </p>
        <Link className="crm-button secondary" to={root}>
          Refresh reminders
        </Link>
      </section>
    );
  if (result.kind === "queue") return <ReminderQueue queue={result.queue} />;
  return <Editor key={JSON.stringify([result.item.id, location.state?.refresh])} item={result.item} />;
}
