const supported = new Set([
  '$schema', '$id', 'title', 'description', '$defs', '$ref',
  'type', 'const', 'enum', 'anyOf', 'properties', 'required',
  'additionalProperties', 'propertyNames', 'items', 'minItems',
  'maxItems', 'uniqueItems', 'minLength', 'pattern', 'format',
  'minimum', 'maximum',
]);

function isCalendarDate(year, month, day) {
  if (month < 1 || month > 12) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return day >= 1 && day <= daysInMonth;
}

function isIsoDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return Boolean(m && isCalendarDate(Number(m[1]), Number(m[2]), Number(m[3])));
}

// RFC 3339 date-time (JSON Schema `format: date-time`). Date.parse alone accepts
// loose strings such as "1", "2024" or "March 7 2024".
const RFC3339 = /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:[Zz]|[+-](\d{2}):(\d{2}))$/;
export function isRfc3339DateTime(value) {
  const m = RFC3339.exec(value);
  if (!m) return false;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number);
  if (!isCalendarDate(year, month, day)) return false;
  // Every field is range-checked here; Date.parse would also reject a leap second (:60).
  if (hour > 23 || minute > 59 || second > 60) return false;
  if (m[7] !== undefined && (Number(m[7]) > 23 || Number(m[8]) > 59)) return false;
  if (second === 60) {
    const offsetMinutes = m[7] === undefined ? 0 : (Number(m[7]) * 60 + Number(m[8])) * (value.includes('+') ? 1 : -1);
    const utc = new Date(0);
    utc.setUTCFullYear(year, month - 1, day);
    utc.setUTCHours(hour, minute - offsetMinutes, 59, 0);
    if (utc.getUTCHours() !== 23 || utc.getUTCMinutes() !== 59) return false;
    utc.setUTCDate(utc.getUTCDate() + 1);
    if (utc.getUTCDate() !== 1) return false;
  }
  return true;
}

function canonicalKey(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalKey).join(',')}]`;
  const keys = Object.keys(value).filter(k => value[k] !== undefined).sort();
  return `{${keys.map(k => `${JSON.stringify(k)}:${canonicalKey(value[k])}`).join(',')}}`;
}

export function checkSchema(value, schema, path = '$', errors = [], rootSchema = schema) {
  for (const key of Object.keys(schema)) if (!supported.has(key)) throw Error(`Unsupported schema keyword: ${key}`);
  const fail = message => errors.push(`${path}: ${message}`);
  if (schema.$ref !== undefined) {
    if (!String(schema.$ref).startsWith('#/$defs/')) throw Error(`Unsupported $ref: ${schema.$ref}`);
    const target = rootSchema?.$defs?.[schema.$ref.slice('#/$defs/'.length)];
    if (!target) throw Error(`Unknown $ref: ${schema.$ref}`);
    checkSchema(value, target, path, errors, rootSchema);
  }
  if (schema.anyOf && !schema.anyOf.some(branch => checkSchema(value, branch, path, [], rootSchema).length === 0)) {
    fail('does not match any allowed shape');
    return errors;
  }
  if ('const' in schema && value !== schema.const) fail(`must equal ${schema.const}`);
  if (schema.enum && !schema.enum.includes(value)) fail('not an allowed value');
  if (schema.type) {
    const matches = type => type === 'null' ? value === null : type === 'array' ? Array.isArray(value) : type === 'object' ? value !== null && typeof value === 'object' && !Array.isArray(value) : type === 'integer' ? Number.isInteger(value) : typeof value === type;
    if (!(Array.isArray(schema.type) ? schema.type : [schema.type]).some(matches)) { fail(`expected ${schema.type}`); return errors; }
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && [...value].length < schema.minLength) fail('string too short');
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) fail('pattern mismatch');
    if (schema.format === 'date' && !isIsoDate(value)) fail('invalid date');
    if (schema.format === 'date-time' && !isRfc3339DateTime(value)) fail('invalid date-time');
    if (schema.format === 'uri') {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') fail('URI must use http or https');
      } catch {
        fail('invalid absolute URI');
      }
    }
    if (schema.format && !['date', 'date-time', 'uri'].includes(schema.format)) throw Error(`Unsupported format: ${schema.format}`);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) fail('number must be finite');
    if (schema.minimum !== undefined && value < schema.minimum) fail('below minimum');
    if (schema.maximum !== undefined && value > schema.maximum) fail('above maximum');
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) fail('too few items');
    if (schema.maxItems !== undefined && value.length > schema.maxItems) fail('too many items');
    if (schema.uniqueItems === true) {
      const seen = new Set();
      for (const item of value) {
        const key = canonicalKey(item);
        if (seen.has(key)) { fail('duplicate items'); break; }
        seen.add(key);
      }
    }
    if (schema.items) value.forEach((item, i) => checkSchema(item, schema.items, `${path}[${i}]`, errors, rootSchema));
  } else if (value && typeof value === 'object') {
    for (const key of schema.required ?? []) if (!Object.hasOwn(value, key)) fail(`missing ${key}`);
    for (const [key, child] of Object.entries(value)) {
      if (schema.propertyNames) checkSchema(key, schema.propertyNames, `${path} key`, errors, rootSchema);
      if (schema.properties && Object.hasOwn(schema.properties, key)) checkSchema(child, schema.properties[key], `${path}.${key}`, errors, rootSchema);
      else if (schema.additionalProperties === false) fail(`unexpected property ${key}`);
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') checkSchema(child, schema.additionalProperties, `${path}.${key}`, errors, rootSchema);
    }
  }
  return errors;
}
