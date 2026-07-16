/**
 * Registry integrity guard.
 *
 * EVENT_REGISTRY.md is the declared source of truth ("SDK, conformance suite,
 * and schemas MUST align"). This test enforces that invariant mechanically, so
 * the class of bug found on 2026-07-17 — `opds.vitals.weight.v1` marked
 * "Stable, schema ✅" while no schema file existed — cannot recur silently.
 *
 * Two directions:
 *  1. Every registry row marked ✅ has a schema file on disk.
 *  2. Every schema file on disk has a ✅ row in the registry.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const SPEC_ROOT = path.resolve(process.cwd(), '..', 'opds-spec');
const REGISTRY = path.join(SPEC_ROOT, 'EVENT_REGISTRY.md');
const SCHEMA_DIR = path.join(SPEC_ROOT, 'schemas');

// opds.vitals.weight.v1 -> opds-vitals-weight-v1.schema.json
const eventTypeToSchemaFile = (t: string) => `${t.replace(/\./g, '-')}.schema.json`;

/** Event types the registry marks with a ✅ schema. */
function schemaBackedEventTypes(): string[] {
  const md = fs.readFileSync(REGISTRY, 'utf8');
  const types: string[] = [];
  for (const line of md.split('\n')) {
    // Table rows: | `opds.x.y.v1` | Status | ✅ | ... |
    const m = line.match(/^\|\s*`(opds\.[a-z0-9._]+)`\s*\|[^|]*\|\s*✅/u);
    if (m) types.push(m[1]);
  }
  return types;
}

/** Non-envelope schema files, mapped back to their event type. */
function schemaFileEventTypes(): { file: string; eventType: string }[] {
  return fs
    .readdirSync(SCHEMA_DIR)
    .filter((f) => f.endsWith('.schema.json') && !f.startsWith('opds-envelope'))
    .map((file) => {
      const schema = JSON.parse(fs.readFileSync(path.join(SCHEMA_DIR, file), 'utf8'));
      const eventType = schema?.allOf?.[1]?.properties?.event_type?.const ?? '';
      return { file, eventType };
    });
}

describe('EVENT_REGISTRY integrity', () => {
  it('found registry rows marked ✅ (guard against a silently-empty parse)', () => {
    expect(schemaBackedEventTypes().length).toBeGreaterThan(0);
  });

  it('every ✅ registry row has a schema file on disk', () => {
    const missing = schemaBackedEventTypes().filter(
      (t) => !fs.existsSync(path.join(SCHEMA_DIR, eventTypeToSchemaFile(t)))
    );
    expect(missing, `Registry marks these ✅ but no schema file exists: ${missing.join(', ')}`).toEqual([]);
  });

  it('every schema file is declared ✅ in the registry', () => {
    const backed = new Set(schemaBackedEventTypes());
    const undeclared = schemaFileEventTypes()
      .filter(({ eventType }) => !backed.has(eventType))
      .map(({ file }) => file);
    expect(undeclared, `Schema files with no ✅ registry row: ${undeclared.join(', ')}`).toEqual([]);
  });

  it('each schema file matches the filename its event_type implies', () => {
    const mismatched = schemaFileEventTypes()
      .filter(({ file, eventType }) => eventType && eventTypeToSchemaFile(eventType) !== file)
      .map(({ file, eventType }) => `${file} declares ${eventType}`);
    expect(mismatched, `Filename/event_type mismatch: ${mismatched.join('; ')}`).toEqual([]);
  });
});
