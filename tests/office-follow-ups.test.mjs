import test from 'node:test';
import assert from 'node:assert/strict';
import { officeDateTimeInput, officeDateTimeValue, normalizeOfficeTime } from '../app/admin/office-date.ts';
import {
  stages,
  stageLabel,
  stageChoices,
  stageFilterValues,
  editStageChoices,
} from '../app/admin/domain.ts';

test('one Converted option searches both historic spellings while unrelated edits keep raw status', () => {
  assert.equal(stages.length, stageChoices.length + 1);
  assert.deepEqual(stageFilterValues('converted'), stageFilterValues('Converted'));
  assert.deepEqual(stageFilterValues('Lost'), ['Lost']);
  for (const value of stages) {
    const choices = editStageChoices(value);
    assert.ok(choices.includes(value));
    assert.equal(new Set(choices.map(stageLabel)).size, choices.length);
    assert.equal(choices.filter((item) => stageLabel(item) === 'Converted').length, 1);
  }
});
test('browser calendar uses Pakistan time without dependence on browser or process timezone', () => {
  const examples = ['2027-01-31T23:15:00.000Z', '2028-02-29T18:59:03.123Z', '2031-12-31T19:00:00.000Z'];
  for (const iso of examples) {
    const form = new FormData();
    form.set('dueAt', officeDateTimeInput(iso));
    normalizeOfficeTime(form, 'dueAt');
    assert.equal(new Date(form.get('dueAt')).toISOString(), iso);
    assert.equal(officeDateTimeValue(iso), iso);
  }
  assert.equal(officeDateTimeInput(examples[0]), '2027-02-01T04:15');
  assert.equal(officeDateTimeValue('2028-02-29T09:15'), '2028-02-29T09:15+05:00');
  assert.equal(officeDateTimeValue(''), '');
  for (const bad of [
    '2027-02-29T09:00',
    '2030-04-31T10:20',
    '2026-01-01T24:00',
    '2026-01-01T00:60',
    '2030-02-',
    '2027-02-01',
  ]) {
    assert.throws(
      () => officeDateTimeValue(bad),
      (err) => err.status === 400,
    );
  }
});
