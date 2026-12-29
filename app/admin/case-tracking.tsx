import { useEffect, useRef, useState } from 'react';
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useBlocker,
  useLoaderData,
  useNavigation,
} from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { field } from './crm.server';
import { isRestrictedManager } from './domain';
import { loadCaseTracking, saveCaseTracking, type CaseTracking } from './case-tracking.server';
import { ActionError, PageHeading } from './ui';
import { workOrigin } from './work-navigation';
import { caseOrigin } from './case-navigation';

function inboxOrigin(request: Request) {
  const url = new URL(request.url);
  return url.searchParams.get('from') === 'reminders' ? workOrigin(url.search, false) : null;
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true);
  return {
    ...(await loadCaseTracking(staff, params.id || '')),
    id: params.id || '',
    teamMode: isRestrictedManager(staff),
    inbox: inboxOrigin(request)?.url,
    origin: caseOrigin(new URL(request.url).search)?.detailSearch,
  };
}
export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  try {
    const form = await request.formData();
    await saveCaseTracking(
      staff,
      params.id || '',
      Number(form.get('caseVersion')),
      Number(form.get('version')),
      {
        reference: field(form, 'reference', 200),
        conditions: field(form, 'conditions', 4000),
        decision: field(form, 'decision', 2000),
        nextAction: field(form, 'nextAction', 2000),
      },
    );
    const inbox = caseOrigin(new URL(request.url).search);
    return redirect(`/admin/applications/${params.id}/tracking${inbox?.detailSearch || ''}`);
  } catch (error) {
    if (error instanceof Response && [400, 409, 503].includes(error.status))
      return data({ error: await error.text(), uncertain: error.status !== 400 }, { status: error.status });
    if (error instanceof Response) throw error;
    return data(
      { error: 'The save could not be confirmed. Reload before retrying.', uncertain: true },
      { status: 503 },
    );
  }
}
function TrackingEditor({
  id,
  caseVersion,
  version,
  value,
  teamMode,
  inbox,
  origin: originSearch,
  application,
}: {
  origin?: string;
  application?: { institution: string; course: string; intake: string; stage: string };
  inbox?: string;
  id: string;
  caseVersion: number;
  version: number;
  value: CaseTracking;
  teamMode: boolean;
}) {
  const result = useActionData<typeof action>(),
    navigation = useNavigation(),
    [draft, setDraft] = useState(value),
    submitting = useRef(false),
    pending = useRef<CaseTracking | null>(null),
    [acknowledged, setAcknowledged] = useState<number>(),
    origin = useRef({ caseVersion, version, value });
  const keys = Object.keys(value) as (keyof CaseTracking)[],
    dirty = keys.some((key) => draft[key] !== origin.current.value[key]),
    matchesCurrent = keys.every((key) => draft[key].replace(/\r\n?/g, '\n').trim() === value[key]),
    changed = origin.current.caseVersion !== caseVersion || origin.current.version !== version;
  const saving = navigation.state !== 'idle' && navigation.formMethod?.toLowerCase() === 'post',
    frozen = Boolean(result?.uncertain) || (dirty && changed && !matchesCurrent),
    readOnly = saving || frozen || (changed && !dirty);
  useEffect(() => {
    if (result?.error) pending.current = null;
    if (changed && (!dirty || matchesCurrent)) {
      if (
        pending.current &&
        origin.current.caseVersion === caseVersion &&
        version === origin.current.version + 1 &&
        keys.every((key) => pending.current![key] === value[key])
      )
        setAcknowledged(version);
      pending.current = null;
      origin.current = { caseVersion, version, value };
      setDraft({ ...value });
    }
  }, [dirty, matchesCurrent, changed, caseVersion, version, value, result, keys]);
  const blocker = useBlocker(() => dirty && !submitting.current);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const update = (key: keyof CaseTracking, text: string) =>
    setDraft((previous) => ({ ...previous, [key]: text }));
  return (
    <>
      <PageHeading
        eyebrow="APPLICATION TRACKING"
        title="Application details"
        description={[
          application?.institution,
          application?.course,
          application?.intake,
          application?.stage,
          id,
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        <Link
          className="crm-button secondary"
          to={
            inbox ||
            (teamMode && !originSearch
              ? '/admin/applications'
              : '/admin/applications/' + id + (originSearch || ''))
          }
        >
          {inbox
            ? 'Back to reminders'
            : teamMode && !originSearch
              ? 'Back to team applications'
              : 'Back to application'}
        </Link>
      </PageHeading>
      <ActionError error={result?.error} />
      {acknowledged === version && !result?.error && !dirty && !saving && (
        <p role="status">Tracking details saved.</p>
      )}
      {dirty && (
        <p className="crm-muted" role="status">
          Unsaved changes
        </p>
      )}
      {saving && <p role="status">Saving tracking details…</p>}
      {frozen && (
        <p className="crm-alert">
          The application changed or the save could not be confirmed. Copy any unsaved text, then reload
          before retrying; an administrator may need to reconcile its audit.
        </p>
      )}
      {blocker.state === 'blocked' && (
        <section className="crm-alert" role="alert">
          <p>Leave and discard unsaved tracking details?</p>
          <button type="button" onClick={() => blocker.reset()}>
            Keep editing
          </button>{' '}
          <button type="button" onClick={() => blocker.proceed()}>
            Discard and leave
          </button>
        </section>
      )}
      <Form
        method="post"
        className="crm-panel crm-padded crm-form"
        onSubmit={(event) => {
          if (readOnly || !dirty || submitting.current) {
            event.preventDefault();
            return;
          }
          pending.current = Object.fromEntries(
            keys.map((key) => [key, draft[key].replace(/\r\n?/g, '\n').trim()]),
          ) as CaseTracking;
          setAcknowledged(undefined);
          submitting.current = true;
          queueMicrotask(() => {
            submitting.current = false;
          });
        }}
      >
        <input type="hidden" name="caseVersion" value={caseVersion} />
        <input type="hidden" name="version" value={version} />
        <label>
          Application reference
          <input
            name="reference"
            maxLength={200}
            value={draft.reference}
            readOnly={readOnly}
            onChange={(event) => update('reference', event.target.value)}
          />
        </label>
        <label>
          Conditions
          <textarea
            name="conditions"
            maxLength={4000}
            rows={4}
            value={draft.conditions}
            readOnly={readOnly}
            onChange={(event) => update('conditions', event.target.value)}
          />
        </label>
        <label>
          Decision
          <textarea
            name="decision"
            maxLength={2000}
            rows={3}
            value={draft.decision}
            readOnly={readOnly}
            onChange={(event) => update('decision', event.target.value)}
          />
        </label>
        <label>
          Next action
          <textarea
            name="nextAction"
            maxLength={2000}
            rows={3}
            value={draft.nextAction}
            readOnly={readOnly}
            onChange={(event) => update('nextAction', event.target.value)}
          />
        </label>
        <p className="crm-muted">
          The next action is a note; create a follow-up separately if you need a reminder.
        </p>
        {!frozen && (
          <button className="crm-button" type="submit" disabled={readOnly || !dirty}>
            {saving ? 'Saving…' : 'Save tracking details'}
          </button>
        )}
      </Form>
    </>
  );
}
export default function CaseTrackingPage() {
  const data = useLoaderData<typeof loader>();
  return <TrackingEditor key={data.id} {...data} />;
}
