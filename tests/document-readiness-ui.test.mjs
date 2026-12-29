import test from 'node:test';
import assert from 'node:assert/strict';
import { renderReport } from './helpers/report-render.mjs';
const report = {
  after: '',
  teamScoped: false,
  asOf: '2020-01-01',
  next: 'case-2',
  incomplete: false,
  rows: [
    {
      id: 'case-1',
      institution: 'Synthetic university',
      kind: 'Education',
      stage: 'Submitted',
      state: 'no-checklist',
      ready: 0,
      required: 0,
      missing: 0,
      review: 0,
      attention: 0,
    },
    {
      id: 'case-2',
      institution: 'Other university',
      kind: 'Education',
      stage: 'Submitted',
      state: 'incomplete',
      ready: 1,
      required: 2,
      missing: 1,
      review: 0,
      attention: 0,
    },
  ],
  snapshot: 'a'.repeat(64),
  view: { after: '', history: [], selected: '' },
};
const render = (props = {}) => renderReport('document-readiness', { ...report, ...props });
test('readiness separates missing checklists from gaps and restores the selected application', () => {
  const html = render();
  assert.match(html, /No applied checklist/);
  assert.match(html, /1\/2 categories ready/);
  assert.match(html, /applications\/case-1\?from=readiness&amp;readyRow=case-1/);
  assert.match(html, /\?after=case-2/);
  assert.match(html, /document-readiness\.csv\?after=&amp;snapshot=a{64}/);
  const page = render({ view: { after: 'b', history: ['a'], selected: 'case-1' } });
  assert.match(page, /href="\/admin\/reports\/document-readiness\?after=a">Previous/);
  assert.match(page, /aria-current="true"/);
  assert.match(page, /readyAfter=b&amp;readyTrail=a&amp;readyRow=case-1/);
});
test('empty, limited and incomplete readiness pages cannot be exported', () => {
  for (const props of [
    { rows: [] },
    { incomplete: true },
    { rows: [{ ...report.rows[0], state: 'document-limit' }] },
  ]) {
    assert.doesNotMatch(render(props), /document-readiness\.csv/);
  }
});
