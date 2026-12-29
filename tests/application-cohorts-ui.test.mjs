import test from 'node:test';
import assert from 'node:assert/strict';
import { renderReport } from './helpers/report-render.mjs';
const report = {
  teamScoped: false,
  period: 3,
  asOf: '2020-01-01',
  leadsScanned: 3,
  casesScanned: 3,
  leadsTruncated: false,
  casesTruncated: false,
  caseCountsAvailable: true,
  markedDuplicates: 0,
  invalidDuplicateMarkers: 0,
  invalidDates: 0,
  futureDates: 0,
  invalidCaseFields: 1,
  months: [
    {
      month: '2020-01',
      caseStages: [{ stage: 'Education: Submitted', count: 2 }],
      total: 3,
      withCase: 2,
      enrolled: 1,
      unknownEnrolled: 1,
      sources: [{ source: 'Synthetic', total: 3, withCase: 2, enrolled: 1, unknownEnrolled: 1 }],
      remainder: { total: 0, withCase: 0, enrolled: 0, unknownEnrolled: 0 },
    },
  ],
  snapshot: 'a'.repeat(64),
  included: 3,
  earlier: 0,
  compare: true,
};
const render = (props = {}) => renderReport('application-cohorts', { ...report, ...props });
test('application cohorts exclude unknown outcomes and hide partial case and stage figures', () => {
  const html = render();
  assert.match(html, /Records may change during the scan/);
  assert.match(html, /Education: Submitted/);
  assert.match(html, /1 enrolled out of 2 known outcomes · 50%/);
  assert.match(html, /66.7%/);
  assert.match(html, /application-cohorts\.csv\?months=3&amp;snapshot=a{64}/);
  assert.match(html, /conversion\?months=3/);
  for (const limit of [{ casesTruncated: true }, { leadsTruncated: true }, { caseCountsAvailable: false }]) {
    const partial = render(limit);
    assert.match(partial, /incomplete/);
    assert.doesNotMatch(partial, /50%|66.7%|Education: Submitted|application-cohorts\.csv/);
  }
});
