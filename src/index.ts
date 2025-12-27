/**
 * OPDS Conformance - Validate events against the Open Pet Data Standard
 */

export { loadSchemas, getValidatorForType, type SchemaRegistry } from './loadSchemas';

import { loadSchemas, getValidatorForType } from './loadSchemas';

export interface ValidationResult {
  valid: boolean;
  errors: Array<{
    path: string;
    message: string;
    keyword: string;
  }>;
}

/**
 * Validate an OPDS event against the appropriate schema
 */
export async function validateEvent(
  event: unknown,
  schemaDir: string
): Promise<ValidationResult> {
  const registry = await loadSchemas(schemaDir);

  // First check if it has an event_type
  if (typeof event !== 'object' || event === null || !('event_type' in event)) {
    return {
      valid: false,
      errors: [{ path: '', message: 'Missing event_type', keyword: 'required' }],
    };
  }

  const eventType = (event as { event_type: string }).event_type;
  const validator = getValidatorForType(registry, eventType);
  const valid = validator(event);

  if (valid) {
    return { valid: true, errors: [] };
  }

  const errors = (validator.errors || []).map((e) => ({
    path: e.instancePath || '',
    message: e.message || 'Unknown error',
    keyword: e.keyword,
  }));

  return { valid: false, errors };
}
