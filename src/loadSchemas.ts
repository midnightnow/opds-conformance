import fs from 'node:fs';
import path from 'node:path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import addFormats from 'ajv-formats';

export interface SchemaRegistry {
  ajv: Ajv2020;
  envelope: ValidateFunction;
  activitySummary: ValidateFunction;
  temperature: ValidateFunction;
  correction: ValidateFunction;
  consentGrant: ValidateFunction;
  consentRevoke: ValidateFunction;
  sleep: ValidateFunction;
  weight: ValidateFunction;
  glucose: ValidateFunction;
}

/**
 * Load and compile all OPDS schemas
 */
export async function loadSchemas(schemaDir: string): Promise<SchemaRegistry> {
  const ajv = new Ajv2020({
    strict: true,
    allErrors: true,
  });
  addFormats(ajv);

  // Load schemas
  const envelopeSchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-envelope-0.1.0.schema.json'), 'utf8')
  );
  const activitySchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-activity-summary-v1.schema.json'), 'utf8')
  );
  const temperatureSchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-vitals-temperature-v1.schema.json'), 'utf8')
  );
  const correctionSchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-system-correction-v1.schema.json'), 'utf8')
  );
  const consentGrantSchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-consent-grant-v1.schema.json'), 'utf8')
  );
  const consentRevokeSchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-consent-revoke-v1.schema.json'), 'utf8')
  );
  const sleepSchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-behavior-sleep-v1.schema.json'), 'utf8')
  );
  const weightSchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-vitals-weight-v1.schema.json'), 'utf8')
  );
  const glucoseSchema = JSON.parse(
    fs.readFileSync(path.join(schemaDir, 'opds-vitals-glucose-v1.schema.json'), 'utf8')
  );

  // Add schemas to registry for cross-references
  ajv.addSchema(envelopeSchema, 'envelope');
  ajv.addSchema(activitySchema, 'activity');
  ajv.addSchema(temperatureSchema, 'temperature');
  ajv.addSchema(correctionSchema, 'correction');
  ajv.addSchema(consentGrantSchema, 'consent-grant');
  ajv.addSchema(consentRevokeSchema, 'consent-revoke');
  ajv.addSchema(sleepSchema, 'sleep');
  ajv.addSchema(weightSchema, 'weight');
  ajv.addSchema(glucoseSchema, 'glucose');

  // Compile validators (sync since all schemas are local)
  const envelope = ajv.compile(envelopeSchema);
  const activitySummary = ajv.compile(activitySchema);
  const temperature = ajv.compile(temperatureSchema);
  const correction = ajv.compile(correctionSchema);
  const consentGrant = ajv.compile(consentGrantSchema);
  const consentRevoke = ajv.compile(consentRevokeSchema);
  const sleep = ajv.compile(sleepSchema);
  const weight = ajv.compile(weightSchema);
  const glucose = ajv.compile(glucoseSchema);

  return { ajv, envelope, activitySummary, temperature, correction, consentGrant, consentRevoke, sleep, weight, glucose };
}

/**
 * Get the appropriate validator for an event type
 */
export function getValidatorForType(
  registry: SchemaRegistry,
  eventType: string
): ValidateFunction {
  switch (eventType) {
    case 'opds.activity.summary.v1':
      return registry.activitySummary;
    case 'opds.vitals.temperature.v1':
      return registry.temperature;
    case 'opds.system.correction.v1':
      return registry.correction;
    case 'opds.consent.grant.v1':
      return registry.consentGrant;
    case 'opds.consent.revoke.v1':
      return registry.consentRevoke;
    case 'opds.behavior.sleep.v1':
      return registry.sleep;
    case 'opds.vitals.weight.v1':
      return registry.weight;
    case 'opds.vitals.glucose.v1':
      return registry.glucose;
    default:
      // Fall back to envelope validation for unknown types
      return registry.envelope;
  }
}
