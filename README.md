# OPDS Conformance

Validation test suite for the [Open Pet Data Standard (OPDS)](https://github.com/petsorcery/opds-spec).

## Installation

```bash
npm install @petsorcery/opds-conformance
```

## Usage

### Programmatic

```typescript
import { validateEvent } from '@petsorcery/opds-conformance';

const event = {
  event_id: '7b2c3d4e-5f6a-7b8c-9d0e-1f2a3b4c5d6e',
  event_type: 'opds.activity.summary.v1',
  opds_version: '0.1.0',
  subject: 'pet_55a_barni',
  event_time: '2025-12-27T14:30:00Z',
  source: { connector: 'fitbark', device_id: 'fb_12345' },
  data: { step_count: 4500, active_minutes: 45 }
};

const result = await validateEvent(event, './path/to/schemas');

if (result.valid) {
  console.log('Event is valid!');
} else {
  console.log('Validation errors:', result.errors);
}
```

### Running the Test Suite

Clone both repos:
```bash
git clone https://github.com/petsorcery/opds-spec
git clone https://github.com/petsorcery/opds-conformance
cd opds-conformance
npm install
npm test
```

## What It Validates

- **Envelope structure**: Required fields, formats, types
- **Event-type schemas**: Activity, temperature, correction
- **Timestamp format**: RFC3339 datetime
- **UUID format**: Valid UUID strings
- **Constraints**: Min/max values, enums

## Contributing

1. Add test cases to `src/validateExample.test.ts`
2. Add invalid examples to `../opds-spec/examples/invalid/`
3. Run `npm test` to verify

## License

MIT
