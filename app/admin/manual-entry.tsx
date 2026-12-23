import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useBlocker, useNavigate } from "react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ContactRound,
  GraduationCap,
  Search,
} from "lucide-react";
import { leadServices, phoneKey } from "~/lib/lead-contact";
import type { ManualReview } from "./manual-review.server";

const matchLabel = { both: "Email and phone", phone: "Phone", email: "Email" };
const empty = {
  name: "",
  email: "",
  phone: "",
  country: "",
  service: leadServices[0],
  intake: "",
  notes: "",
};
const study = (value: string) =>
  value === "Education" || value === "Study Abroad";

export function ManualEnquiry({
  submissionId,
  manager,
  intakeAvailable,
}: {
  submissionId: string;
  manager: boolean;
  intakeAvailable: boolean;
}) {
  const [id] = useState(submissionId);
  const [draft, setDraft] = useState(empty);
  const [review, setReview] = useState<ManualReview>();
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [message, setMessage] = useState("");
  const [separate, setSeparate] = useState(false);
  const [created, setCreated] = useState("");
  const working = useRef(false),
    summary = useRef<HTMLDivElement>(null),
    first = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const dirty =
    !created &&
    (busy ||
      uncertain ||
      Object.entries(draft).some(([key, value]) =>
        key === "service" ? value !== empty.service : !!value,
      ));
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (created) void navigate("/admin/leads/" + created, { replace: true });
  }, [created, navigate]);
  useEffect(() => {
    if (review || message) summary.current?.focus();
  }, [review, message]);
  const resetReview = () => {
    setReview(undefined);
    setSeparate(false);
    setMessage("");
  };
  const change = (key: keyof typeof draft, value: string) => {
    if (uncertain || busy) return;
    resetReview();
    setDraft((previous) => ({ ...previous, [key]: value }));
  };
  const matches = review?.matches ?? [];
  const hasMatches = matches.length > 0;
  const includeIntake = intakeAvailable && study(draft.service);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (working.current || created || (hasMatches && !separate)) return;
    if (
      !draft.name.trim() ||
      !phoneKey(draft.phone) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())
    ) {
      setMessage(
        "Check the name, email and phone. Use 7 to 15 phone digits, including the country code.",
      );
      return;
    }
    if (!includeIntake && draft.intake.trim()) {
      setMessage("Clear the study intake or choose Education or Study Abroad.");
      return;
    }
    const sending = !!review;
    const payload = {
      ...draft,
      submissionId: id,
      expectedAssignment: manager ? "unassigned" : "self",
      operation: sending ? "create" : "review",
      ...(review ? { revision: review.revision, separate } : {}),
    };
    working.current = true;
    setBusy(true);
    setMessage("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    try {
      const response = await fetch("/admin/manual-enquiry", {
        method: "POST",
        credentials: "same-origin",
        redirect: "error",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 422) {
          resetReview();
          setUncertain(false);
          setMessage(
            "Matches changed. Check the contact again before submitting.",
          );
          return;
        }
        if (sending && (uncertain || response.status >= 500)) throw Error();
        resetReview();
        setMessage(
          typeof body?.error === "string"
            ? body.error
            : "Check your access and try again.",
        );
        return;
      }
      if (sending) {
        if (
          body?.confirmed !== true ||
          typeof body.id !== "string" ||
          !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(body.id)
        )
          throw Error();
        setCreated(body.id);
        return;
      }
      if (
        !body?.review ||
        !Array.isArray(body.review.matches) ||
        !body.review.revision ||
        body.review.assignment !== payload.expectedAssignment
      )
        throw Error();
      setReview(body.review);
    } catch {
      if (sending) setUncertain(true);
      setMessage(
        sending
          ? "Creation is unconfirmed. Retry this same submission here. Check the CRM before starting another enquiry."
          : "Could not check contacts. Nothing was sent for creation. Retry here.",
      );
    } finally {
      window.clearTimeout(timeout);
      working.current = false;
      setBusy(false);
    }
  };
  const locked = busy || uncertain || !!created;
  return (
    <section className="entry-workspace">
      <Link className="entry-back" to="/admin/leads">
        <ArrowLeft size={16} aria-hidden />
        Leads &amp; enquiries
      </Link>
      <header className="entry-title">
        <h1>New enquiry</h1>
        <span>{manager ? "Starts unassigned" : "Assigned to you"}</span>
      </header>
      {blocker.state === "blocked" && (
        <section className="crm-alert entry-exit" role="alert">
          <p>
            {busy
              ? "Wait for this request to finish."
              : uncertain
                ? "The server may have saved this enquiry. Leaving closes the original retry."
                : "Leave this page and lose the draft?"}
          </p>
          <button
            type="button"
            className="crm-button"
            onClick={() => blocker.reset()}
          >
            Stay here
          </button>
          {!busy && (
            <button
              type="button"
              className="crm-button secondary"
              onClick={() => blocker.proceed()}
            >
              Leave form
            </button>
          )}
        </section>
      )}
      <form
        method="post"
        autoComplete="off"
        onSubmit={submit}
        className="entry-layout"
      >
        <div className="crm-panel entry-fields">
          <fieldset className="crm-form" disabled={locked}>
            <legend>
              <span>
                <ContactRound size={19} aria-hidden />
                Contact details
              </span>
            </legend>
            <label>
              Full name
              <input
                ref={first}
                name="name"
                value={draft.name}
                maxLength={200}
                autoComplete="off"
                required
                onChange={(e) => change("name", e.target.value)}
              />
            </label>
            <div className="entry-pair">
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  value={draft.email}
                  maxLength={254}
                  required
                  onChange={(e) => change("email", e.target.value)}
                />
              </label>
              <label>
                Phone
                <input
                  name="phone"
                  type="tel"
                  value={draft.phone}
                  maxLength={80}
                  required
                  onChange={(e) => change("phone", e.target.value)}
                  placeholder="Include country code"
                />
              </label>
            </div>
          </fieldset>
          <fieldset className="crm-form" disabled={locked}>
            <legend>
              <span>
                <GraduationCap size={21} aria-hidden />
                Enquiry details
              </span>
            </legend>
            <div className="entry-pair">
              <label>
                Service
                <select
                  name="service"
                  value={draft.service}
                  onChange={(e) => change("service", e.target.value)}
                >
                  {leadServices.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label>
                Destination (optional)
                <input
                  name="country"
                  value={draft.country}
                  maxLength={150}
                  onChange={(e) => change("country", e.target.value)}
                />
              </label>
            </div>
            {(includeIntake || !!draft.intake) && (
              <label>
                Study intake (optional)
                <input
                  name="intake"
                  value={draft.intake}
                  maxLength={200}
                  onChange={(e) => change("intake", e.target.value)}
                  placeholder="e.g. September 2027"
                />
              </label>
            )}
            <label>
              Enquiry notes (optional)
              <textarea
                name="notes"
                value={draft.notes}
                rows={3}
                maxLength={4000}
                onChange={(e) => change("notes", e.target.value)}
              />
            </label>
          </fieldset>
        </div>
        <div ref={summary} className="crm-panel entry-review" tabIndex={-1}>
          <h2>
            <Search size={18} aria-hidden />
            Contact check
          </h2>
          <div className="entry-check">
            {message && (
              <p role="alert" className="crm-alert">
                {message}
              </p>
            )}
            <div role="status">
              {!review ? (
                <p>
                  Check the email and phone against enquiries you can access
                  before creating a record.
                </p>
              ) : review.submitted ? (
                <p>
                  This submission exists. Confirm the same enquiry to finish.
                </p>
              ) : hasMatches ? (
                <>
                  <strong>
                    {review.more
                      ? "Latest " + matches.length + " possible matches"
                      : matches.length +
                        " possible " +
                        (matches.length === 1 ? "match" : "matches")}
                  </strong>
                  <p>
                    Shared contact details can belong to different people. Check
                    each record before continuing.
                  </p>
                </>
              ) : (
                <p className="entry-clear">
                  <Check size={17} aria-hidden />
                  No exact match in your enquiries.
                </p>
              )}
            </div>
            {hasMatches && (
              <>
                <ul>
                  {matches.map((row) => (
                    <li key={row.id}>
                      <a
                        href={"/admin/leads/" + row.id}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={"Open " + row.name + " in a new tab"}
                      >
                        {row.name}
                        <ArrowUpRight size={16} aria-hidden />
                      </a>
                      <span>
                        {[row.service, row.country, row.stage]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <small>
                        {matchLabel[row.match as keyof typeof matchLabel]} match
                        · {row.id.slice(-8)}
                      </small>
                    </li>
                  ))}
                </ul>
                {review?.more && (
                  <p>More matches exist. Use Leads search for the full list.</p>
                )}
                <label className="entry-separate">
                  <input
                    type="checkbox"
                    disabled={locked}
                    checked={separate}
                    onChange={(e) => setSeparate(e.target.checked)}
                  />
                  I reviewed the matches and need a separate enquiry.
                </label>
              </>
            )}
            {review && (
              <div className="entry-proposal">
                <strong>{draft.name}</strong>
                <p>
                  {[draft.service, draft.country, draft.intake]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            )}
            <button
              type="submit"
              className="crm-button"
              disabled={busy || !!created || (hasMatches && !separate)}
            >
              {busy
                ? review
                  ? "Saving…"
                  : "Checking…"
                : uncertain
                  ? "Retry same enquiry"
                  : !review
                    ? "Check contact"
                    : review.submitted
                      ? "Confirm enquiry"
                      : hasMatches
                        ? "Create separate enquiry"
                        : "Create enquiry"}
            </button>
            {review && !locked && (
              <button
                className="crm-button secondary"
                type="button"
                onClick={() => {
                  resetReview();
                  first.current?.focus();
                }}
              >
                Edit details
              </button>
            )}
            <span className="entry-hint">
              This form stays in this tab until you leave.
            </span>
          </div>
        </div>
      </form>
    </section>
  );
}
