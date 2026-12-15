import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import type { DocumentMailResponse } from "./document-email";
import type { DocumentEmailStatus } from "../../scripts/document-email.mjs";
import { useStaffDate } from "./display-timezone";

const explanations: Record<DocumentEmailStatus["status"], string> = {
  none: "No email request is visible for this item.",
  queued: "Queued for delivery. Resend has not confirmed acceptance.",
  cancelled: "Cancelled before delivery started.",
  suppressed: "Stopped because eligibility, access or contact settings changed.",
  failed: "Resend rejected the request. Check the recipient and contact settings.",
  review: "Delivery is uncertain. Ask an administrator to reconcile this request before trying again.",
  accepted: "Resend accepted this request. Delivery is still unconfirmed.",
  delivered: "Resend reported delivery. This does not confirm the email was read.",
  bounced: "The email bounced. Review the address and contact preferences.",
  complained: "The recipient reported this email. Further requests to this address are blocked.",
};

export function DocumentEmailPanel({
  id,
  caseVersion,
  version,
  checklist,
  disabled,
}: {
  id: string;
  caseVersion: number;
  version: number;
  checklist: { category: string; status: string }[];
  disabled: boolean;
}) {
  const fetcher = useFetcher<DocumentMailResponse>();
  const [category, setCategory] = useState("");
  const [approved, setApproved] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [visible, setVisible] = useState(false);
  const [expired, setExpired] = useState(false);
  const pending = useRef(false);
  const displayDate = useStaffDate();
  const busy = disabled || fetcher.state !== "idle";
  const selected = checklist.find((item) => item.category === category);
  const result =
    visible && fetcher.state === "idle" && fetcher.data?.result?.category === category
      ? fetcher.data.result
      : undefined;
  const draft = result?.kind === "preview" ? result : undefined;
  const outcome = result?.kind === "status" ? result : undefined;
  const mayPreview =
    selected && ["Not uploaded", "Needs attention"].includes(selected.status) && (!outcome || outcome.canRequest);
  useEffect(() => {
    if (fetcher.state === "idle") pending.current = false;
  }, [fetcher.state]);
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState !== "visible") {
        setVisible(false);
        setApproved(false);
        setCancel(false);
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  useEffect(() => {
    if (!draft) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, draft.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [draft]);
  function run(intent: "preview" | "status" | "queue" | "cancel") {
    if (busy || pending.current || !selected) return;
    if (intent === "queue" && (!draft || !approved || expired || draft.expiresAt <= Date.now())) return;
    if (intent === "cancel" && (!outcome?.requestId || !outcome.canCancel || !cancel)) return;
    pending.current = true;
    setVisible(true);
    setExpired(false);
    setCancel(false);
    setApproved(false);
    const body = {
      category,
      intent,
      ...(intent === "preview" || intent === "queue" ? { caseVersion, version } : {}),
      ...(intent === "queue" && draft
        ? { previous: draft.previous, approval: draft.approval, expiresAt: draft.expiresAt, confirm: true }
        : {}),
      ...(intent === "cancel" && outcome?.requestId ? { requestId: outcome.requestId } : {}),
    };
    void fetcher.submit(body, {
      action: `/admin/applications/${encodeURIComponent(id)}/checklist/email`,
      method: "post",
      encType: "application/json",
    });
  }
  return (
    <section className="crm-panel crm-padded" aria-busy={busy}>
      <h2>Request a document by email</h2>
      <p>
        Review a customer email or check the last request. This is separate from an internal follow-up. No files are
        attached.
      </p>
      <div className="crm-form">
        <label>
          Checklist item
          <select
            value={category}
            disabled={busy}
            onChange={(event) => {
              setCategory(event.target.value);
              setApproved(false);
              setCancel(false);
              setVisible(false);
            }}
          >
            <option value="">Choose a document</option>
            {checklist.map((row) => (
              <option key={row.category} value={row.category}>
                {row.category} · {row.status}
              </option>
            ))}
          </select>
        </label>
        {selected && (
          <div className="crm-pagination">
            <button type="button" className="crm-button secondary" disabled={busy} onClick={() => run("status")}>
              Check email status
            </button>
            {mayPreview && (
              <button type="button" className="crm-button secondary" disabled={busy} onClick={() => run("preview")}>
                Preview email
              </button>
            )}
          </div>
        )}
        {busy && pending.current && <p role="status">Checking email request…</p>}
        {visible && !busy && fetcher.data?.error && (
          <p role="alert" className="crm-alert">
            {fetcher.data.error}
          </p>
        )}
        {draft && (
          <section>
            <h3>Review before sending</h3>
            <p>
              To <strong>{draft.to}</strong>
            </p>
            <p>Subject · {draft.subject}</p>
            <p style={{ whiteSpace: "pre-wrap" }}>{draft.text}</p>
            <p>
              Sending window is 09:00–18:00 in {draft.zone}. Earliest attempt {displayDate(draft.scheduledAt)} in your
              display time zone.
            </p>
            {expired ? (
              <p role="status">This preview expired. Check the current recipient and preview again.</p>
            ) : (
              <>
                <label>
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={approved}
                    onChange={(e) => setApproved(e.target.checked)}
                  />
                  I verified this address and email permission. Send this document request to the customer.
                </label>
                <button className="crm-button" type="button" disabled={busy || !approved} onClick={() => run("queue")}>
                  Queue customer email
                </button>
              </>
            )}
            <button
              type="button"
              className="crm-button secondary"
              disabled={busy}
              onClick={() => {
                setVisible(false);
                setApproved(false);
              }}
            >
              Close preview
            </button>
          </section>
        )}
        {outcome && (
          <section>
            <p role="status">{explanations[outcome.status]}</p>
            {outcome.requestedAt && <p>Requested {displayDate(outcome.requestedAt)}</p>}
            {outcome.nextAt && (
              <p>
                Next check {displayDate(outcome.nextAt)}. {outcome.started ? "Delivery processing has begun." : ""}
              </p>
            )}
            {outcome.canCancel &&
              (!cancel ? (
                <button type="button" className="crm-button secondary" disabled={busy} onClick={() => setCancel(true)}>
                  Cancel queued email
                </button>
              ) : (
                <>
                  <p>This stops the email if delivery has not started.</p>
                  <button type="button" className="crm-button" disabled={busy} onClick={() => run("cancel")}>
                    Confirm cancellation
                  </button>
                  <button
                    type="button"
                    className="crm-button secondary"
                    disabled={busy}
                    onClick={() => setCancel(false)}
                  >
                    Keep queued
                  </button>
                </>
              ))}
          </section>
        )}
      </div>
    </section>
  );
}
