import type { SheetSummary } from '../../scripts/lead-sheet.mjs';

export type Defaults = { stage: string; service: string; owner: string };
export type TargetIssue = { row: number; reason: string };
export const startingDefaults: Defaults = { stage: 'New', service: 'Education', owner: '' };

const labels: Record<string, string> = {
  name: 'missing name', source: 'missing source', country: 'missing destination', phone: 'invalid phone',
  email: 'invalid email', duplicate: 'repeated phone or email', text: 'unsupported character', size: 'field too long',
  'invalid-owner': 'counsellor unavailable', 'identity-conflict': 'prior import differs',
  'contact-conflict': 'phone or email already in CRM',
};
export function issueText(reasons: string[]) {
  return reasons.map(reason => labels[reason] || 'review required').join(', ');
}
type Props = {
  sheet: SheetSummary;
  value: Defaults;
  stages: readonly string[];
  people: { id: string; name: string }[];
  disabled: boolean;
  onChange: (value: Defaults) => void;
};

export function SheetForm({sheet, value, stages, people, disabled, onChange}: Props) {
  return <section className="crm-sheet" aria-labelledby="lead-sheet-title">
    <div className="crm-sheet-title">
      <h2 id="lead-sheet-title">7 columns matched</h2>
      <span>{sheet.cleanedPhones} phone prefixes removed</span>
    </div>
    <p>Name, phone, email and source go to the contact. Country sets the destination.
      Address and last qualification appear on the lead. Education starts with the qualification and destination for review.</p>
    {!!sheet.localPhones && <p className="crm-sheet-review">
      <strong>Check {sheet.localPhones} {sheet.localPhones===1?'number':'numbers'} without an international prefix.</strong>{' '}
      Phone digits stay as supplied. {sheet.localPhones > sheet.localRows.length ? 'First rows' : sheet.localPhones===1?'Row':'Rows'} {sheet.localRows.join(', ')}.
    </p>}
    {!!(sheet.emptyAddresses || sheet.emptyQualifications) && <p>
      Optional fields left blank · {sheet.emptyAddresses} addresses · {sheet.emptyQualifications} qualifications
    </p>}
    {!!sheet.invalidRows && <div className="crm-alert" role="alert">
      <strong>Correct {sheet.invalidRows} {sheet.invalidRows===1?'row':'rows'} and select the file again.</strong>
      <ul>{sheet.issues.map(issue => <li key={issue.row}>Row {issue.row} · {issueText(issue.reasons)}</li>)}</ul>
      {sheet.invalidRows > sheet.issues.length && <p>Showing the first {sheet.issues.length} affected rows.</p>}
    </div>}
    <fieldset disabled={disabled}>
      <legend>Apply to all new leads</legend>
      <div className="crm-sheet-fields">
        <label>Starting status<select value={value.stage} onChange={e => onChange({...value,stage:e.target.value})}>
          {stages.map(stage => <option key={stage}>{stage}</option>)}
        </select></label>
        <label>Service<select value={value.service} onChange={e => onChange({...value,service:e.target.value})}>
          {sheet.services.map(service => <option key={service}>{service}</option>)}
        </select></label>
        <label>Assign to<select value={value.owner} onChange={e => onChange({...value,owner:e.target.value})}>
          <option value="">Unassigned</option>
          {people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
        </select></label>
      </div>
    </fieldset>
  </section>;
}

export function SheetCheck({issues, existing, ready, conflicts}: {
  issues?: TargetIssue[]; existing: number; ready: number; conflicts: number;
}) {
  return <div className={conflicts ? 'crm-alert' : 'crm-sheet-review'}>
    <strong>{ready} new · {existing} already present · {conflicts} {conflicts===1?'conflict':'conflicts'}</strong>
    {!!issues?.length && <>
      <p>Resolve the conflicts before staging. Existing records stay unchanged.</p>
      <ul>{issues.map(item => <li key={item.row}>Row {item.row} · {issueText([item.reason])}</li>)}</ul>
      {conflicts > issues.length && <p>Showing the first {issues.length} conflicts.</p>}
    </>}
    {!conflicts && !ready && <p>All rows are already in the CRM. No import is needed.</p>}
  </div>;
}
