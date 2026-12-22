import { useEffect, useRef, useState } from "react";
import { Form, useNavigation } from "react-router";
import { X } from "lucide-react";
import { bulkLeadLimit, closureStages, type Lead } from "./domain";
import { officeDateTimeValue } from "./office-date";

type Selected = Pick<Lead, "$id" | "name" | "version" | "owner" | "stage">;
type ScheduleProps = {
  rows: Selected[];
  filters: Record<string, string>;
  batchId: string;
  reminders: boolean;
  ownerName: (id: string) => string;
  onDismiss: () => void;
};
const reminderLabels = {
  "0": "At due time",
  "0,60": "1 hour before and at due time",
  "0,1440": "1 day before and at due time",
  "0,60,1440": "1 day, 1 hour before and at due time",
};

function explanation(row: Selected) {
  if (closureStages.some((stage) => row.stage === stage))
    return "Closed enquiry";
  if (!row.owner) return "Needs a counselor";
  return "";
}

export default function LeadSchedule({
  rows,
  filters,
  batchId,
  reminders,
  ownerName,
  onDismiss,
}: ScheduleProps) {
  const modal = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const submitting = useRef(false);
  const busy = useNavigation().state !== "idle";
  const [review, setReview] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [reminder, setReminder] = useState<keyof typeof reminderLabels>("0");
  const entries = rows.filter((item) => !explanation(item));
  const ready =
    entries.length > 0 &&
    entries.length <= bulkLeadLimit &&
    title.trim().length > 0 &&
    !!date;
  useEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (discarding || review) heading.current?.focus();
    else
      modal.current
        ?.querySelector<HTMLInputElement>('input[name="draftTitle"]')
        ?.focus({ preventScroll: true });
    modal.current?.scrollTo(0, 0);
  }, [review, discarding]);
  const dismiss = () => {
    if (busy || submitting.current) return;
    modal.current?.close();
    onDismiss();
  };
  const close = () => {
    if (busy || submitting.current) return;
    if (discarding) setDiscarding(false);
    else if (title.trim() || date || reminder !== "0") setDiscarding(true);
    else dismiss();
  };
  return (
    <dialog
      ref={modal}
      aria-labelledby="schedule-heading"
      className="lead-batch-dialog"
      onKeyDown={(event) => {
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          event.nativeEvent.isComposing
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="lead-bar">
        <h2 id="schedule-heading" ref={heading} tabIndex={-1}>
          {discarding
            ? "Discard follow-up draft?"
            : review
              ? "Review follow-ups"
              : "Schedule follow-ups"}
        </h2>
        <button
          type="button"
          disabled={busy}
          onClick={close}
          aria-label={discarding ? "Return to scheduler" : "Close scheduler"}
          className="crm-button secondary"
        >
          <X size={18} />
        </button>
      </div>
      {discarding ? (
        <>
          <p>
            Your selection will stay in place. The title, time and reminder
            choices will be lost.
          </p>
          <div className="lead-controls">
            <button type="button" className="crm-button" onClick={close}>
              Keep editing
            </button>
            <button
              type="button"
              className="crm-button secondary"
              onClick={dismiss}
            >
              Discard draft
            </button>
          </div>
        </>
      ) : (
        <Form
          method="post"
          className="crm-form"
          onSubmit={(event) => {
            if (!review || !ready || busy || submitting.current) {
              event.preventDefault();
              if (!review && ready) setReview(true);
              return;
            }
            submitting.current = true;
          }}
        >
          <p role="status">
            {entries.length} of {rows.length} selected will get a task. Each
            task goes to the current counselor.
          </p>
          {review ? (
            <>
              <input type="hidden" name="intent" value="schedule-selected" />
              <input type="hidden" name="batchId" value={batchId} />
              <input type="hidden" name="title" value={title.trim()} />
              <input type="hidden" name="dueAt" value={date} />
              {reminders && (
                <input type="hidden" name="reminderOffsets" value={reminder} />
              )}
              {Object.entries(filters).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <div className="crm-success">
                <strong>{title.trim()}</strong>
                <p>
                  {new Date(officeDateTimeValue(date)).toLocaleString("en-GB", {
                    timeZone: "Asia/Karachi",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}{" "}
                  PKT
                </p>
                <p>Reminder · {reminderLabels[reminder]}</p>
              </div>
            </>
          ) : (
            <>
              {entries.length > 0 && (
                <>
                  <label>
                    Follow-up title
                    <input
                      name="draftTitle"
                      required
                      maxLength={300}
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      autoComplete="off"
                      placeholder="Confirm the application deadline"
                    />
                  </label>
                  <label>
                    Due in Pakistan time (PKT)
                    <input
                      name="draftDate"
                      type="datetime-local"
                      required
                      value={date}
                      max="9999-12-31T23:59"
                      onChange={(event) => setDate(event.target.value)}
                    />
                  </label>
                  {reminders && (
                    <label>
                      Reminder times
                      <select
                        value={reminder}
                        onChange={(event) =>
                          setReminder(
                            event.target.value as keyof typeof reminderLabels,
                          )
                        }
                      >
                        {Object.entries(reminderLabels).map(
                          ([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                  )}
                </>
              )}
            </>
          )}
          {date && Date.parse(date + "+05:00") <= Date.now() && (
            <p role="alert" className="crm-alert">
              This time has passed. These tasks will be overdue immediately.
            </p>
          )}
          <ul className="lead-batch-review">
            {rows.map((row) => {
              const reason = explanation(row);
              return (
                <li key={row.$id}>
                  <strong>{row.name}</strong> <small>{row.$id}</small>
                  <p>
                    {reason ? "Excluded · " + reason : ownerName(row.owner)}
                  </p>
                  {!reason && review && (
                    <input
                      type="hidden"
                      name="scheduled"
                      value={row.$id + ":" + row.version}
                    />
                  )}
                </li>
              );
            })}
          </ul>
          <p className="crm-muted">
            Existing tasks and enquiry reminders stay in place. This creates
            internal tasks only.
          </p>
          <div className="lead-controls">
            <button
              type="button"
              className="crm-button secondary"
              disabled={busy}
              onClick={review ? () => setReview(false) : close}
            >
              {review ? "Back to edit" : "Cancel"}
            </button>
            <button
              key={review ? "apply" : "review"}
              className="crm-button"
              type="submit"
              disabled={!ready || busy}
            >
              {review
                ? busy
                  ? "Scheduling…"
                  : "Schedule " +
                    entries.length +
                    (entries.length === 1 ? " task" : " tasks")
                : "Review follow-ups"}
            </button>
          </div>
        </Form>
      )}
    </dialog>
  );
}
