import test from 'node:test';
import assert from 'node:assert/strict';
import { renderReport } from './helpers/report-render.mjs';
const report = {
  teamScoped: false,
  period: 3,
  asOf: '2020-01-01',
  scanned: 2,
  truncated: false,
  markedDuplicates: 0,
  invalidDuplicateMarkers: 0,
  invalidDates: 0,
  futureDates: 0,
  months: [
    {
      month: '2020-01',
      total: 2,
      converted: 1,
      sources: [{ source: 'Synthetic', total: 2, converted: 1 }],
      remainder: { total: 0, converted: 0 },
      campaigns: [
        { campaign: 'Autumn', total: 1, converted: 1 },
        { campaign: '', total: 1, converted: 0 },
      ],
      campaignRemainder: { total: 0, converted: 0 },
    },
  ],
  snapshot: 'a'.repeat(64),
  included: 2,
  earlier: 0,
  compare: true,
};
const render = (props = {}) => renderReport('cohort-conversion', { ...report, ...props });
test('conversion measures the current stage by creation month and retains the period on comparison', () => {
  const html = render();
  assert.match(html, /Moving a lead to another stage changes this count/);
  assert.match(html, /50%/);
  assert.match(html, /Autumn/);
  assert.match(html, /conversion\.csv\?months=3&amp;snapshot=a{64}/);
  assert.match(html, /application-cohorts\?months=3/);
  const partial = render({ truncated: true, compare: false });
  assert.match(partial, /incomplete/);
  assert.doesNotMatch(partial, /50%|conversion\.csv|Compare applications/);
});
