import type { Source } from './admin-types';
import { sampleSource } from './sample-source';

/** The moment the sample world stands at. */
export const SAMPLE_NOW = '2026-06-15T10:30:00Z';

/** One row, the id "shop": the settings of the invented shop. Pass it as `source` to `settings()`, or leave it out. */
export function sampleSettings(): Source {
  return sampleSource(
    [{
      id: 'shop',
      storeName: 'Samplework',
      contactEmail: 'hello@samplework.example.com',
      supportPhone: '+49 30 5550 0142',
      currency: 'EUR',
      language: 'en',
      freeShippingFrom: 7500,
      holdUnpaidDays: 14,
      allowBackorders: false,
      notifyNewOrder: true,
      notifyLowStock: true,
      digest: 'weekly',
      notifyEmail: 'team@samplework.example.com',
    }],
    { searchKeys: ['storeName'], idPrefix: 'set-' },
  );
}
