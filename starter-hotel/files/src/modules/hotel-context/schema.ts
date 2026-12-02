import { z } from 'zod';

/**
 * The shape of hotel.context.json, and nothing more: types, required keys, enums, whole numbers. Every object is
 * strict, so an unknown key (a `price`, a `rate`, an `amount`) is refused like a typo. The rules that read across the
 * file (languages, ids, counts, formats) are in check.ts. The inferred type equals HotelContext in hotel-types.ts.
 */

const localized = z.record(z.string(), z.string());
const listsPerLanguage = z.record(z.string(), z.array(z.string()));
const wholePositive = z.number().int().positive();
// a value that is not a translated text but must not be blank (a name, an address part, an engine's parameter)
const filled = z.string().min(1);

const hotelKind = z.enum(['hotel', 'guesthouse', 'bed-and-breakfast', 'hostel', 'resort', 'apartment-hotel', 'holiday-let']);
const mealPlan = z.enum(['room-only', 'breakfast', 'half-board', 'full-board', 'all-inclusive']);
const bedType = z.enum(['single', 'double', 'queen', 'king', 'twin', 'sofa-bed', 'bunk', 'cot']);
const channelKind = z.enum(['whatsapp', 'web', 'email', 'phone']);
const systemKind = z.enum(['pms', 'channel-manager', 'booking-engine', 'payment', 'pos', 'messaging', 'website', 'reviews']);
const dateFormat = z.enum(['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'DD.MM.YYYY']);

const room = z
  .object({
    id: z.string(),
    name: localized,
    summary: localized,
    description: localized,
    count: wholePositive.optional(),
    size: z.object({ value: z.number().positive(), unit: z.enum(['m2', 'ft2']) }).strict().optional(),
    occupancy: z
      .object({ adults: wholePositive, children: z.number().int().nonnegative().optional(), max: wholePositive })
      .strict(),
    beds: z.array(z.object({ type: bedType, count: wholePositive }).strict()),
    amenities: z.array(localized),
    accessible: z.boolean(),
    accessibility: z.array(localized).optional(),
    view: localized.optional(),
  })
  .strict();

const policies = z
  .object({
    checkIn: z.object({ from: z.string(), until: z.string().optional() }).strict(),
    checkOut: z.object({ until: z.string() }).strict(),
    cancellation: localized,
    children: localized,
    pets: localized,
    smoking: localized,
    payment: localized.optional(),
    deposit: localized.optional(),
    mealPlans: z.array(mealPlan),
    more: z.array(z.object({ id: z.string(), title: localized, text: localized }).strict()).optional(),
  })
  .strict();

const facility = z
  .object({
    id: z.string(),
    name: localized,
    description: localized.optional(),
    hours: localized.optional(),
    accessible: z.boolean().optional(),
  })
  .strict();

const faqEntry = z.object({ id: z.string(), question: localized, answer: localized, keywords: listsPerLanguage }).strict();

const staySearch = z
  .object({
    action: z.string(),
    fields: z
      .object({
        arrival: filled,
        departure: filled,
        adults: filled,
        children: filled.optional(),
        room: filled.optional(),
      })
      .strict(),
    dateFormat,
    hidden: z.record(z.string(), z.string()).optional(),
  })
  .strict();

const engine = z
  .object({
    url: z.string(),
    roomUrl: z.string().optional(),
    roomCodes: z.record(z.string(), filled).optional(),
    search: staySearch.optional(),
  })
  .strict();

const hotel = z
  .object({
    name: z.string().min(1),
    kind: hotelKind,
    stars: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
    registration: z.object({ label: localized, number: z.string().min(1) }).strict().optional(),
    roomsTotal: wholePositive,
    address: z
      .object({
        street: filled,
        postalCode: filled,
        city: filled,
        region: filled.optional(),
        country: z.string(),
      })
      .strict(),
    geo: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).strict().optional(),
    timezone: z.string(),
    currency: z.string(),
    contact: z.object({ email: filled, phone: filled.optional(), whatsapp: filled.optional() }).strict(),
    website: z.string().optional(),
  })
  .strict();

export const hotelContextSchema = z
  .object({
    version: z.literal(1),
    languages: z.object({ default: z.string(), list: z.array(z.string()).min(1) }).strict(),
    hotel,
    rooms: z.array(room),
    policies,
    facilities: z.array(facility),
    faq: z.array(faqEntry),
    booking: z.object({ engine: engine.optional() }).strict(),
    tone: z
      .object({ address: z.enum(['formal', 'informal', 'first-name']), style: localized, never: listsPerLanguage })
      .strict()
      .optional(),
    channels: z.array(z.object({ kind: channelKind, servedBy: z.enum(['agent', 'person', 'both']) }).strict()).optional(),
    systems: z
      .array(
        z
          .object({
            kind: systemKind,
            name: filled,
            api: z.boolean(),
            adapter: z.string().nullable(),
            fiscalDevice: z.boolean().optional(),
          })
          .strict(),
      )
      .optional(),
    handover: z
      .object({ name: filled, channel: z.enum(['whatsapp', 'web', 'email', 'phone', 'dashboard']), hours: localized })
      .strict()
      .optional(),
  })
  .strict();
