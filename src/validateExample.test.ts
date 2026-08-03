import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeAll } from 'vitest';
import { loadSchemas, getValidatorForType, type SchemaRegistry } from './loadSchemas';

// Paths relative to the conformance directory
const SPEC_ROOT = path.resolve(process.cwd(), '..', 'opds-spec');
const SCHEMA_DIR = path.join(SPEC_ROOT, 'schemas');
const EXAMPLES_DIR = path.join(SPEC_ROOT, 'examples');

function readJson(p: string): unknown {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

describe('OPDS Conformance Suite', () => {
  let registry: SchemaRegistry;

  beforeAll(async () => {
    registry = await loadSchemas(SCHEMA_DIR);
  });

  describe('Valid examples', () => {
    it('should validate activity-summary.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'valid', 'activity-summary.json')) as { event_type: string };
      const validate = getValidatorForType(registry, ex.event_type);
      const ok = validate(ex);
      expect(ok, `Errors: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    it('should validate temperature.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'valid', 'temperature.json')) as { event_type: string };
      const validate = getValidatorForType(registry, ex.event_type);
      const ok = validate(ex);
      expect(ok, `Errors: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    it('should validate correction.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'valid', 'correction.json')) as { event_type: string };
      const validate = getValidatorForType(registry, ex.event_type);
      const ok = validate(ex);
      expect(ok, `Errors: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    it('should validate consent-grant.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'valid', 'consent-grant.json')) as { event_type: string };
      const validate = getValidatorForType(registry, ex.event_type);
      const ok = validate(ex);
      expect(ok, `Errors: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    it('should validate consent-revoke.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'valid', 'consent-revoke.json')) as { event_type: string };
      const validate = getValidatorForType(registry, ex.event_type);
      const ok = validate(ex);
      expect(ok, `Errors: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    it('should validate sleep.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'valid', 'sleep.json')) as { event_type: string };
      const validate = getValidatorForType(registry, ex.event_type);
      const ok = validate(ex);
      expect(ok, `Errors: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    it('should validate glucose.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'valid', 'glucose.json')) as { event_type: string };
      const validate = getValidatorForType(registry, ex.event_type);
      const ok = validate(ex);
      expect(ok, `Errors: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    it('should validate weight.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'valid', 'weight.json')) as { event_type: string };
      const validate = getValidatorForType(registry, ex.event_type);
      const ok = validate(ex);
      expect(ok, `Errors: ${JSON.stringify(validate.errors)}`).toBe(true);
    });
  });

  describe('Invalid examples', () => {
    it('should reject missing-required.json (no event_id)', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'missing-required.json'));
      const ok = registry.envelope(ex);
      expect(ok).toBe(false);
      expect(registry.envelope.errors).toBeDefined();
      expect(registry.envelope.errors!.some(e => e.message?.includes('event_id'))).toBe(true);
    });

    it('should reject wrong-event-type.json (v2 not defined)', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'wrong-event-type.json'));
      const ok = registry.envelope(ex);
      // The envelope allows any event_type pattern, but activity-summary v2 schema doesn't exist
      // This should pass envelope but fail if we tried to use activity-summary validator
      expect(ok).toBe(true); // Envelope allows it
      // But if we use activity-summary validator, it should fail (const mismatch)
      const activityOk = registry.activitySummary(ex);
      expect(activityOk).toBe(false);
    });

    it('should reject bad-timestamp.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'bad-timestamp.json'));
      const ok = registry.envelope(ex);
      expect(ok).toBe(false);
      expect(registry.envelope.errors!.some(e => e.keyword === 'format')).toBe(true);
    });

    it('should reject negative-steps.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'negative-steps.json'));
      const ok = registry.activitySummary(ex);
      expect(ok).toBe(false);
      expect(registry.activitySummary.errors!.some(e => e.keyword === 'minimum')).toBe(true);
    });

    it('should reject missing-device-id.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'missing-device-id.json'));
      const ok = registry.envelope(ex);
      expect(ok).toBe(false);
      expect(registry.envelope.errors!.some(e =>
        e.message?.includes('device_id') || e.params?.missingProperty === 'device_id'
      )).toBe(true);
    });

    it('should reject consent-invalid-scope.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'consent-invalid-scope.json'));
      const ok = registry.consentGrant(ex);
      expect(ok).toBe(false);
      // Should fail on invalid scope enum values
      expect(registry.consentGrant.errors!.some(e => e.keyword === 'enum')).toBe(true);
    });

    it('should reject consent-missing-consent-id.json', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'consent-missing-consent-id.json'));
      const ok = registry.consentRevoke(ex);
      expect(ok).toBe(false);
      expect(registry.consentRevoke.errors!.some(e =>
        e.params?.missingProperty === 'consent_id'
      )).toBe(true);
    });

    it('should reject sleep-bad-quality.json (quality_score > 100)', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'sleep-bad-quality.json'));
      const ok = registry.sleep(ex);
      expect(ok).toBe(false);
      expect(registry.sleep.errors!.some(e => e.keyword === 'maximum')).toBe(true);
    });

    it('should reject glucose-bad-range.json (HI clamp above maximum, missing sample_type)', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'glucose-bad-range.json'));
      const ok = registry.glucose(ex);
      expect(ok).toBe(false);
      // 77.7 mmol/L exceeds the 55.5 schema ceiling (sentinel clamp encoded as data)
      expect(registry.glucose.errors!.some(e => e.keyword === 'maximum')).toBe(true);
      // and sample_type is required
      expect(registry.glucose.errors!.some(e =>
        e.params?.missingProperty === 'sample_type'
      )).toBe(true);
    });

    it('should reject weight-bad-unit.json (unit not in kg/lb/g)', () => {
      const ex = readJson(path.join(EXAMPLES_DIR, 'invalid', 'weight-bad-unit.json'));
      const ok = registry.weight(ex);
      expect(ok).toBe(false);
      expect(registry.weight.errors!.some(e => e.keyword === 'enum')).toBe(true);
    });
  });

  describe('Schema properties', () => {
    it('envelope schema should require all core fields', () => {
      const required = ['event_id', 'event_type', 'opds_version', 'subject', 'event_time', 'source', 'data'];
      const emptyObj = {};
      registry.envelope(emptyObj);
      const missingProps = registry.envelope.errors
        ?.filter(e => e.keyword === 'required')
        .map(e => e.params?.missingProperty) || [];

      for (const field of required) {
        expect(missingProps).toContain(field);
      }
    });

    it('activity-summary should require step_count and active_minutes', () => {
      const validEnvelope = {
        event_id: '7b2c3d4e-5f6a-7b8c-9d0e-1f2a3b4c5d6e',
        event_type: 'opds.activity.summary.v1',
        opds_version: '0.1.0',
        subject: 'pet_test',
        event_time: '2025-12-27T14:30:00Z',
        source: { connector: 'test', device_id: 'test_001' },
        data: {} // Empty data
      };
      const ok = registry.activitySummary(validEnvelope);
      expect(ok).toBe(false);
      // Should require step_count and active_minutes
      const missingProps = registry.activitySummary.errors
        ?.filter(e => e.keyword === 'required')
        .map(e => e.params?.missingProperty) || [];
      expect(missingProps).toContain('step_count');
      expect(missingProps).toContain('active_minutes');
    });
  });
});
