/** Manual templates use these fields only. Values are plain text, never a second template. */
export const enquiryFields = [
  { key: 'name', label: 'Enquiry name', example: 'Example name' },
  { key: 'country', label: 'Destination', example: 'Example destination' },
  { key: 'service', label: 'Service', example: 'Example service' },
] as const;

type Key = (typeof enquiryFields)[number]['key'];
type Values = Partial<Record<Key, string>>;

export function fieldToken(key: Key) {
  return '{{' + key + '}}';
}

export function messagePreview(body: string, values?: Values) {
  const fields = new Set<Key>();
  const missing = new Set<string>();
  const plain = body.trim();
  // Only exact tokens are accepted. Do not parse expressions or recursively interpret a value.
  const unsupported =
    /\{\{|\}\}/.test(plain.replace(/\{\{(?:name|country|service)\}\}/g, '')) || /\{\{\{|\}\}\}/.test(plain);
  const text = plain.replace(/\{\{(name|country|service)\}\}/g, (_, key: Key) => {
    fields.add(key);
    const field = enquiryFields.find((row) => row.key === key)!;
    const value = values === undefined ? field.example : values[key]?.trim();
    if (!value || /[\u0000-\u001f\u007f]/.test(value)) {
      missing.add(field.label);
      return fieldToken(key);
    }
    return value;
  });
  let issue = '';
  if (unsupported) issue = 'Unsupported field. Use only {{name}}, {{country}} or {{service}}.';
  else if (!fields.size) issue = 'Insert an enquiry field or choose plain text.';
  else if (missing.size) issue = 'Missing or invalid fields · ' + [...missing].join(', ');
  else if (text.length > 4000) issue = 'The preview exceeds 4,000 characters. Shorten the message.';
  return { text, issue };
}
