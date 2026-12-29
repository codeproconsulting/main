import { createHash, randomUUID } from "node:crypto";
import { useEffect, useRef, useState } from "react";
import { Link, data, redirect, useFetcher, useLoaderData } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { requireStaff, sameOrigin } from "./auth.server";
import {
  checkConsultation,
  consultationPage,
  consultationPageSize,
  leadConsultations,
  recordConsultation,
} from "./consultations.server";
import { ActionError, Back, Empty, PageHeading } from "./ui";
import { enquiryUrl, historyOrigin, historyUrl, reportUrl } from "./consultation-navigation";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true);
  const query = new URL(request.url).searchParams;
  const page = consultationPage(query);
  const origin = historyOrigin(query, staff.role, staff.managerScope === "team");
  const result = await leadConsultations(staff, params.id!, page, origin?.selected);
  return {
    ...result,
    origin,
    history: {
      total: result.history.total,
      documents: result.history.documents.map(({ $id, destination, counselorName, heldOn }) => ({
        $id,
        destination,
        counselorName,
        heldOn,
      })),
    },
    page,
    pageSize: consultationPageSize,
    submissionId: randomUUID(),
    counselor: staff.$id,
    attemptKey:
      "consultation." +
      createHash("sha256")
        .update(JSON.stringify([staff.$id, result.lead.id]))
        .digest("hex"),
    today: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10),
  };
}

type Receipt = { id: string; destination: string; counselorName: string; heldOn: string };
type Outcome = { submissionId: string; record?: Receipt; error?: string; invalid?: boolean; unconfirmed?: boolean };

export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  if (request.method !== "POST") throw new Response("Method not allowed", { status: 405 });
  const form = await request.formData();
  const submissionId = String(form.get("submissionId") ?? "")
    .trim()
    .slice(0, 36);
  const intent = form.get("intent");
  const reply = (outcome: Omit<Outcome, "submissionId">, status = 200) =>
    data<Outcome>({ ...outcome, submissionId }, { status, headers: { "Cache-Control": "private, no-store" } });
  try {
    if (intent === "check") {
      const result = await checkConsultation(staff, params.id!, String(form.get("submissionId") ?? ""));
      return result.status === "recorded" ? reply({ record: result.record }) : reply({ unconfirmed: true });
    }
    if (intent !== "record" && intent !== null)
      return reply({ error: "Unknown consultation action.", invalid: true }, 400);
    await recordConsultation(staff, params.id!, form);
    if (intent === null) {
      const origin = historyOrigin(new URL(request.url).searchParams, staff.role, staff.managerScope === "team");
      return redirect(historyUrl(params.id!, origin));
    }
    const result = await checkConsultation(staff, params.id!, submissionId);
    return result.status === "recorded" ? reply({ record: result.record }) : reply({ unconfirmed: true });
  } catch (error) {
    if (error instanceof Response) {
      if (![400, 409].includes(error.status)) throw error;
      return reply({ error: await error.text(), invalid: error.status === 400 && intent === "record" }, error.status);
    }
    return reply({ error: "We could not verify this consultation. Check its status before retrying." }, 503);
  }
}

type Details = { destination: string; heldOn: string; counselor: string };
type Attempt = { submissionId: string; digest: string };
const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readAttempt(key: string): Attempt | null {
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  const value = JSON.parse(raw);
  if (!value || !validId.test(value.submissionId) || !/^[a-f0-9]{64}$/.test(value.digest)) throw new Error();
  return { submissionId: value.submissionId, digest: value.digest };
}

async function digest(key: string, id: string, details: Details) {
  const input = JSON.stringify([key, id, details.destination.toLowerCase(), details.heldOn, details.counselor]);
  const result = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(result), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function LogConsultation({ context }: { context: ReturnType<typeof useLoaderData<typeof loader>> }) {
  const { lead, people, manager, teamScoped, counselor, today, attemptKey, submissionId } = context;
  const choose = manager || teamScoped;
  const initial: Details = { destination: lead.country || "", heldOn: today, counselor: choose ? "" : counselor };
  const [details, setDetails] = useState(initial);
  const [mode, setMode] = useState<"opening" | "edit" | "review" | "recover" | "done">("opening");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [record, setRecord] = useState<Receipt>();
  const [error, setError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const active = useRef<{ id: string; first: boolean } | null>(null);
  const inFlight = useRef(false);
  const fetcher = useFetcher<typeof action>();
  const busy = preparing || fetcher.state !== "idle";
  const person = people.find((option) => option.id === details.counselor);
  const freshId = useRef(submissionId);
  useEffect(() => {
    try {
      const saved = readAttempt(attemptKey);
      setAttempt(saved);
      setMode(saved ? "recover" : "edit");
    } catch {
      setError(
        "This tab cannot read the previous save. Enable browser storage and refresh before recording a consultation.",
      );
    }
  }, [attemptKey]);
  useEffect(() => {
    if (fetcher.state !== "idle" || !active.current || !fetcher.data) return;
    const response = fetcher.data;
    const current = active.current;
    active.current = null;
    inFlight.current = false;
    setMode("recover");
    if (response.submissionId !== current.id) {
      setError("The response did not match this save. Check the original consultation.");
      return;
    }
    if (response.record || (current.first && response.invalid)) {
      try {
        const saved = readAttempt(attemptKey);
        if (saved && saved.submissionId !== current.id) throw new Error();
        sessionStorage.removeItem(attemptKey);
      } catch {
        setError("The local save reference could not be cleared. Check its status again.");
        return;
      }
      setAttempt(null);
      if (response.record) {
        setRecord(response.record);
        setMode("done");
        setError("");
        return;
      }
      setMode("edit");
    }
    setError(
      response.unconfirmed
        ? "No matching record is visible yet. A save may still be in progress. Check again or retry with exactly the same details."
        : response.error || "Check this consultation again.",
    );
  }, [attemptKey, fetcher.data, fetcher.state]);

  async function submit(intent: "record" | "check") {
    if (busy || inFlight.current || (intent === "check" && !attempt)) return;
    inFlight.current = true;
    setPreparing(true);
    setError("");
    try {
      const id = attempt?.submissionId ?? freshId.current;
      const hash = intent === "record" ? await digest(attemptKey, id, details) : attempt!.digest;
      const previous = readAttempt(attemptKey);
      if (previous?.submissionId !== attempt?.submissionId || previous?.digest !== attempt?.digest) {
        setError("The previous save changed. Refresh this page to review it.");
        inFlight.current = false;
        return;
      }
      if (previous && previous.digest !== hash) {
        setError(
          "The date, destination or counsellor differs from the original save. Check the record or re-enter the same details.",
        );
        setMode("edit");
        inFlight.current = false;
        return;
      }
      if (!previous) {
        const marker = { submissionId: id, digest: hash };
        sessionStorage.setItem(attemptKey, JSON.stringify(marker));
        setAttempt(marker);
      }
      active.current = { id, first: !previous };
      void fetcher.submit({ intent, submissionId: id, ...(intent === "record" ? details : {}) }, { method: "post" });
    } catch {
      inFlight.current = false;
      active.current = null;
      setError("Check that this page uses HTTPS and browser storage is available, then refresh before retrying.");
    } finally {
      setPreparing(false);
    }
  }
  return (
    <section className="crm-panel crm-padded">
      <h2>
        {mode === "done"
          ? "Consultation recorded"
          : attempt
            ? "Verify the previous save"
            : mode === "review"
              ? "Review consultation"
              : "Log a completed consultation"}
      </h2>
      <ActionError error={error} />
      {mode === "opening" && !error && <p role="status">Checking for an unfinished save…</p>}
      {mode === "done" && record && (
        <>
          <p role="status">
            <strong>{record.destination}</strong> · {record.counselorName} · {record.heldOn}
          </p>
          <button
            className="crm-button secondary"
            type="button"
            onClick={() => {
              freshId.current = crypto.randomUUID();
              setDetails(initial);
              setRecord(undefined);
              setMode("edit");
            }}
          >
            Log a different consultation
          </button>
        </>
      )}
      {attempt && (
        <>
          <p>A status check only reads this save. Keep this tab open until the original entry is confirmed.</p>
          <button type="button" className="crm-button secondary" disabled={busy} onClick={() => void submit("check")}>
            Check save status
          </button>
        </>
      )}
      {mode === "recover" && (
        <button
          type="button"
          className="crm-button secondary"
          disabled={busy}
          onClick={() => {
            setMode("edit");
            setError("");
          }}
        >
          Review original details
        </button>
      )}
      {mode === "edit" &&
        (choose && !people.length ? (
          <p>No eligible counsellors are available.</p>
        ) : (
          <form
            className="crm-form"
            onSubmit={(event) => {
              event.preventDefault();
              const destination = details.destination.normalize("NFKC").replace(/\s+/gu, " ").trim();
              if (!destination || destination.length > 100 || !person) {
                setError("Enter a destination and choose an active counsellor.");
                return;
              }
              setDetails({ ...details, destination });
              setError("");
              setMode("review");
            }}
          >
            <p>Credit belongs to the person who held the session. Logging it leaves the enquiry owner unchanged.</p>
            <div className="crm-two-col">
              <label>
                Destination
                <input
                  maxLength={100}
                  value={details.destination}
                  onChange={(e) => setDetails({ ...details, destination: e.target.value })}
                  placeholder="Germany or Italy"
                  required
                />
              </label>
              <label>
                Consultation date
                <input
                  type="date"
                  value={details.heldOn}
                  onChange={(e) => setDetails({ ...details, heldOn: e.target.value })}
                  max={today}
                  required
                />
              </label>
              {choose ? (
                <label>
                  Counsellor who held it
                  <select
                    value={details.counselor}
                    onChange={(e) => setDetails({ ...details, counselor: e.target.value })}
                    required
                  >
                    <option value="" disabled>
                      Select a counsellor
                    </option>
                    {people.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p>Recorded under {person?.name ?? "your staff account"}.</p>
              )}
            </div>
            <button className="crm-button" type="submit" disabled={busy}>
              Review consultation
            </button>
          </form>
        ))}
      {mode === "review" && (
        <div className="crm-form">
          <p>
            For <strong>{lead.name}</strong> · {details.destination} · {details.heldOn}
          </p>
          <p>
            Credit to <strong>{person?.name || "Unavailable"}</strong>. This records a completed session and leaves
            appointments unchanged.
          </p>
          <div className="crm-pagination">
            <button type="button" className="crm-button secondary" disabled={busy} onClick={() => setMode("edit")}>
              Edit details
            </button>
            <button
              type="button"
              className="crm-button"
              disabled={busy || !person}
              onClick={() => void submit("record")}
            >
              {attempt ? "Retry original consultation" : "Record consultation"}
            </button>
          </div>
        </div>
      )}
      {busy && <p role="status">Verifying consultation…</p>}
    </section>
  );
}

export default function Consultations() {
  const context = useLoaderData<typeof loader>();
  const { lead, history, page, pageSize, attemptKey, origin, pinned } = context;
  return (
    <>
      {origin ? <Back to={reportUrl(origin)}>{origin.kind === "personal" ? "Back to my consultations" : "Back to consultation report"}</Back>
        : <Back to={`/admin/leads/${lead.id}`}>Back to {lead.name}</Back>}
      <PageHeading
        eyebrow="ENQUIRY HISTORY"
        title="Consultations"
        description={`Completed consultations for ${lead.name}.`}
      />
      {origin && <section className="crm-panel crm-padded crm-case-context" aria-label="Selected consultation">
        <h2>Selected consultation</h2>
        {pinned ? <p>{pinned.destination} · {pinned.heldOn} · {pinned.counselorName}</p>
          : <p role="status">This session is no longer available for this enquiry. Return to the report for current results.</p>}
        <Link to={enquiryUrl(lead.id, origin)}>View enquiry</Link>
      </section>}
      <LogConsultation key={attemptKey} context={context} />
      <section className="crm-panel crm-padded">
        <h2>Consultation history</h2>
        {!history.documents.length && (
          <Empty title="No consultations on this page">Completed sessions appear here when logged.</Empty>
        )}
        {history.documents.map((row) => (
          <div className={row.$id === pinned?.id ? "crm-list-row crm-case-current" : "crm-list-row"} key={row.$id}>
            <strong className="flex-1">{row.destination}</strong>
            <span>
              {row.counselorName} · {row.heldOn}
            </span>
          </div>
        ))}
        <div className="crm-pagination">
          <span>
            {history.total} consultations · Page {page}
          </span>
          <div>
            {page > 1 && <Link to={historyUrl(lead.id, origin, page - 1)}>Previous</Link>}{" "}
            {page < 10_000 && page * pageSize < history.total && <Link to={historyUrl(lead.id, origin, page + 1)}>Next</Link>}
          </div>
        </div>
      </section>
    </>
  );
}
