import test from 'node:test';
import assert from 'node:assert/strict';
import {
  consultationView,
  reportUrl,
  groupView,
  allGroups,
  historyUrl,
  historyOrigin,
  enquiryUrl,
} from '../app/admin/consultation-navigation.ts';

const search = (path) => new URL(path, 'https://crm.example.invalid').searchParams;
for (const role of ['owner', 'manager', 'counselor']) {
  test(role + ' consultation filters, group, dated session and original page round-trip', () => {
    const kind = role === 'counselor' ? 'personal' : 'tracking';
    const params = new URLSearchParams(
      'destination=Germany&from=2026-02-01&through=2026-03-04&summary=1&page=3&after=cc&months=6',
    );
    const list = consultationView(params, kind, role === 'manager');
    const group = groupView(list, 'Germany', kind === 'personal' ? '' : 'teacher');
    const view = { ...group, selected: 'session-08' };
    const history = historyUrl('training', view, 5);
    assert.equal(search(history).get('page'), '5');
    const restored = historyOrigin(search(history), role, role === 'manager');
    assert.deepEqual(restored, view);
    assert.deepEqual(historyOrigin(search(enquiryUrl('training', view)), role, role === 'manager'), view);
    assert.equal(reportUrl(allGroups(restored)), reportUrl(list));
    assert.equal(list.page, role === 'owner' ? 3 : 1);
    assert.equal(list.after, role === 'owner' ? '' : 'cc');
    assert.match(reportUrl(restored, true), /consultations\.csv\?/);
    const csv = search(reportUrl(restored, true));
    assert.deepEqual(
      [...csv.keys()],
      ['destination', ...(role === 'counselor' ? [] : ['counselor']), 'from', 'through'],
    );
    assert.equal(csv.get('destination'), 'Germany');
  });
}
test('no customer details, downloads, foreign scopes or arbitrary redirects can enter return links', () => {
  const view = consultationView(
    new URLSearchParams(
      'destination=Italy&selected=event&name=Sample&export=1&return=https://example.invalid',
    ),
    'tracking',
  );
  const query = search(historyUrl('training', view));
  assert.doesNotMatch(query.toString(), /Sample|example|export|name=/);
  for (const role of ['counselor', 'publisher', 'editor'])
    assert.equal(historyOrigin(query, role, false), undefined);
  for (const suffix of [
    '&export=1',
    '&page=-5',
    '&selected=event',
    '&after=foreign',
    '&from=2025-02-30',
    '&counselor=../admin',
  ]) {
    const altered = new URLSearchParams(query);
    altered.set('view', altered.get('view') + suffix);
    assert.equal(historyOrigin(altered, 'admin', false), undefined);
  }
  assert.equal(historyUrl('training'), '/admin/leads/training/consultations');
  assert.equal(historyUrl('training', undefined, 3), '/admin/leads/training/consultations?page=3');
});
