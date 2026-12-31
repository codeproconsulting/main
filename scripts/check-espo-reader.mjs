// Run outside the historical source tree, against an isolated compiled copy.
// Uses the release's own in-memory fixtures. Never accept a URL or credentials.
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, realpathSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

let child,
  stopped,
  stage = 'isolated build';
try {
  const [dir, ...extra] = process.argv.slice(2);
  assert.ok(!extra.length && isAbsolute(dir) && realpathSync(dir) === dir);
  assert.ok(existsSync(join(dir, 'build/server/index.js')));
  assert.ok(!existsSync(join(dir, '.env')) && !existsSync(join(dir, 'data')));
  child = fork(join(dir, 'tests/helpers/paired-preview.mjs'), ['--ephemeral'], {
    cwd: dir,
    env: { PATH: process.env.PATH },
    execArgv: [],
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  });
  stopped = once(child, 'exit');
  const [ready] = await Promise.race([
    once(child, 'message', { signal: AbortSignal.timeout(20000) }),
    stopped,
  ]);
  const base = ready?.origin;
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
  const signal = AbortSignal.timeout(60000);
  async function local(path, options, expected = 200) {
    const url = new URL(path, base);
    assert.equal(url.origin, base);
    const result = await fetch(url, { ...options, signal, redirect: 'manual' });
    assert.equal(result.status, expected);
    assert.match(result.headers.get('Cache-Control'), /no-store/);
    return result;
  }
  async function browser(role) {
    const response = await local(
      '/__preview/open',
      {
        method: 'POST',
        headers: { Origin: base },
        body: new URLSearchParams({ role }),
      },
      302,
    );
    const cookie = response.headers.get('Set-Cookie').split(';')[0];
    return async (path, form, expected) =>
      (
        await local(
          '/admin' + path,
          {
            method: form ? 'POST' : 'GET',
            headers: { cookie, Origin: base },
            body: form && new URLSearchParams(form),
          },
          expected,
        )
      ).text();
  }
  const mobile = await local('/__preview/mobile', {
    method: 'POST',
    body: new URLSearchParams({ role: 'counselor' }),
  });
  const { token } = await mobile.json();
  assert.ok(token);
  async function api(path, body, expected) {
    const result = await local(
      '/admin/mobile/v1/' + path,
      {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: 'Bearer ' + token,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body && JSON.stringify(body),
      },
      expected,
    );
    return result.json();
  }
  const web = await browser('counselor');
  const route = '/leads/enquiry-A';
  const current = ['Discussed programme options.', 'Requested a checklist.', 'Check the next intake.'];
  const earlier = 'Requested course information.';
  stage = 'numbered responses and corrections';
  const entry = await api('lead?id=enquiry-A');
  const profile = entry.profile;
  assert.equal(profile.espoRevision, 1);
  assert.deepEqual(
    profile.importedFollowUps.map((x) => [x.level, x.text]),
    current.map((x, i) => [i + 1, x]),
  );
  assert.deepEqual(
    profile.previousFollowUps.map((x) => [x.level, x.text]),
    [[2, earlier]],
  );
  const original = profile.enquiry.map((x) => x.value);
  assert.ok(current.every((v) => original.includes(v)) && !original.includes(earlier));
  const html = await web(route);
  assert.ok(
    current.every((v) => html.includes(v)) && html.includes('Earlier responses') && html.includes(earlier),
  );
  stage = 'status choices';
  const choices = html.match(/<select[^>]+name="stage"[^>]*>([\s\S]*?)<\/select>/)?.[1];
  const labels = [...choices.matchAll(/<option[^>]*>([^<]+)<\/option>/g)].map((m) => m[1]);
  assert.equal(labels.filter((s) => s.toLowerCase() === 'converted').length, 1);
  for (const label of [
    'Converted',
    'In Process',
    'Next Intake',
    'Spouse Case',
    'Fully Funded',
    'Not Interested',
    'PG',
    'UG',
  ])
    assert.ok(labels.includes(label));
  stage = 'access and list privacy';
  const manager = await browser('manager');
  const denied = await api('lead?id=enquiry-B', undefined, 403);
  const history = await api('follow-up-history?page=1&status=Open&leadId=enquiry-B', undefined, 403);
  const search = await api('leads', { q: '', page: 1, stage: '', priority: '' });
  assert.ok(search.leads.some((x) => x.id === 'enquiry-A'));
  for (const page of [
    denied,
    history,
    search,
    await api('workspace'),
    await web('/leads'),
    await manager(route),
  ]) {
    const text = JSON.stringify(page);
    for (const v of [...current, earlier, 'espoUpdates']) assert.ok(!text.includes(v));
  }
  stage = 'note retries';
  const note = { note: 'Sample follow-up', followUp: true, submissionId: entry.followUpNoteSubmissionId };
  assert.ok(entry.followUpNotesAvailable && note.submissionId);
  const endpoint = 'lead-note?id=enquiry-A';
  const saved = await api(endpoint, note);
  assert.ok(saved.noteId && saved.followUp);
  assert.equal((await api(endpoint, note)).noteId, saved.noteId);
  await api(endpoint, { ...note, note: 'Changed outcome' }, 409);
  const noteId = html.match(
    /value="follow-up-note"[^>]*>\s*<input[^>]*name="submissionId"[^>]*value="([^"]+)"/,
  )?.[1];
  assert.ok(noteId);
  const posted = { intent: 'follow-up-note', note: 'Synthetic web result', submissionId: noteId };
  await web(route, posted);
  await web(route, posted);
  stage = 'Pakistan calendar and Staff readback';
  assert.match(html, /type="datetime-local"[^>]*name="dueAt"/);
  const taskId = html.match(/value="task"[^>]*>\s*<input[^>]*name="submissionId"[^>]*value="([^"]+)"/)?.[1];
  assert.ok(taskId);
  const dueAt = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10) + 'T10:15';
  const task = { intent: 'task', submissionId: taskId, title: 'Sample return call', dueAt };
  await web(route, task);
  const events = (await api('lead-activity?id=enquiry-A')).activities;
  for (const text of [posted.note, note.note])
    assert.equal(events.filter((x) => x.followUp && x.note === text).length, 1);
  assert.equal(events.filter((x) => x.title === task.title).length, 1);
  assert.equal(Date.parse(events.find((x) => x.title === task.title).dueAt), Date.parse(dueAt + ':00+05:00'));
  const followUp = {
    submissionId: entry.taskSubmissionId,
    title: 'Sample reminder',
    dueAt: new Date(Date.now() + 86400000).toISOString(),
  };
  const created = await api('follow-ups?id=enquiry-A', followUp);
  assert.ok(created.id);
  assert.equal((await api('follow-ups?id=enquiry-A', followUp)).id, created.id);
  const tasks = (await api('follow-up-history?page=1&status=Open&leadId=enquiry-A')).tasks;
  assert.equal(tasks.filter((x) => x.title === task.title || x.id === created.id).length, 2);
  const reread = await web(route);
  for (const v of [earlier, ...current, note.note, posted.note, task.title, followUp.title])
    assert.ok(reread.includes(v));
  console.log(
    'Compiled CRM passed synthetic web and Staff API checks for response history, permissions, list privacy, status choices, note retries and PKT scheduling.',
  );
} catch (e) {
  // No raw assertions, responses, identifiers, access material or local paths.
  const line = String(e?.stack || '').match(/check-espo-reader\.mjs:(\d+)/)?.[1];
  console.error('Synthetic CRM check failed during', stage, 'at line', line || 'unknown');
  process.exitCode = 1;
} finally {
  if (child && child.exitCode === null) child.kill('SIGTERM');
  if (stopped) await stopped;
}
