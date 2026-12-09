const parameters = { campaignSource: 'utm_source', campaignMedium: 'utm_medium', campaignName: 'utm_campaign' } as const;

// Current-page labels only: no cookies, referrer, or cross-page tracking.
export function intakeAttribution(form: FormData, search: string): Record<string, string> {
 if (form.get('shareCampaign') !== 'yes') return {};
 const query = new URLSearchParams(search);
 const values: Record<string, string> = {};
 for (const [field, parameter] of Object.entries(parameters)) {
  const value = query.get(parameter)?.trim() || '';
  if (value && value.length <= 100 && /^[\p{L}\p{N} _.-]+$/u.test(value)) values[field] = value;
 }
 return Object.keys(values).length ? { shareCampaign: 'yes', ...values } : {};
}
