/** Coerce legacy/import picklist values for controlled inputs. */
export function normalizePicklistValue(value) {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value[0] != null ? String(value[0]) : '';
  return String(value);
}

export function isFieldRequired(schema, formName, fieldKey) {
  const list = schema?.required_fields?.[formName];
  return Array.isArray(list) && list.includes(fieldKey);
}

export function validateRequiredFields(form, fieldKeys) {
  const missing = fieldKeys.filter((key) => !String(form[key] ?? '').trim());
  if (!missing.length) return null;
  return `Required: ${missing.join(', ')}`;
}