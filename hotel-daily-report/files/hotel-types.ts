/**
 * The hotel family's shared vocabulary (VOCAB_VERSION 1): the declarations this member uses, word for word. Every
 * member of the family carries its own copy, so each installs and works alone. Figures appear only in the live types,
 * read from the hotel's own systems; a hotel's facts hold none.
 */
export const VOCAB_VERSION = 1;
export type LanguageTag = string; // BCP 47, canonical form: 'en', 'de', 'pt-BR', 'zh-Hant'
export type Localized = Record<LanguageTag, string>;
export type HotelKind = 'hotel' | 'guesthouse' | 'bed-and-breakfast' | 'hostel' | 'resort' | 'apartment-hotel' | 'holiday-let';
export type MealPlan = 'room-only' | 'breakfast' | 'half-board' | 'full-board' | 'all-inclusive';
export type BedType = 'single' | 'double' | 'queen' | 'king' | 'twin' | 'sofa-bed' | 'bunk' | 'cot';
export type ChannelKind = 'whatsapp' | 'web' | 'email' | 'phone';
export type SystemKind = 'pms' | 'channel-manager' | 'booking-engine' | 'payment' | 'pos' | 'messaging' | 'website' | 'reviews';
export type DateFormat = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'DD.MM.YYYY';
export type Room = {
  id: string; name: Localized; summary: Localized; description: Localized; count?: number;
  size?: { value: number; unit: 'm2' | 'ft2' }; occupancy: { adults: number; children?: number; max: number };
  beds: { type: BedType; count: number }[]; amenities: Localized[]; accessible: boolean;
  accessibility?: Localized[]; view?: Localized;
};
export type Policies = {
  checkIn: { from: string; until?: string }; checkOut: { until: string };
  cancellation: Localized; children: Localized; pets: Localized; smoking: Localized;
  payment?: Localized; deposit?: Localized; mealPlans: MealPlan[];
  more?: { id: string; title: Localized; text: Localized }[];
};
export type Facility = { id: string; name: Localized; description?: Localized; hours?: Localized; accessible?: boolean };
export type FaqEntry = { id: string; question: Localized; answer: Localized; keywords: Record<LanguageTag, string[]> };
export type StaySearchMapping = {
  action: string; fields: { arrival: string; departure: string; adults: string; children?: string; room?: string };
  dateFormat: DateFormat; hidden?: Record<string, string>;
};
export type BookingEngine = { url: string; roomUrl?: string; roomCodes?: Record<string, string>; search?: StaySearchMapping };
export type Tone = { address: 'formal' | 'informal' | 'first-name'; style: Localized; never: Record<LanguageTag, string[]> };
export type Channel = { kind: ChannelKind; servedBy: 'agent' | 'person' | 'both' };
export type HotelSystem = { kind: SystemKind; name: string; api: boolean; adapter: string | null; fiscalDevice?: boolean };
export type Handover = { name: string; channel: ChannelKind | 'dashboard'; hours: Localized };
export type HotelContext = {
  version: 1;
  languages: { default: LanguageTag; list: LanguageTag[] };
  hotel: {
    name: string; kind: HotelKind; stars?: 1 | 2 | 3 | 4 | 5;
    registration?: { label: Localized; number: string }; roomsTotal: number;
    address: { street: string; postalCode: string; city: string; region?: string; country: string };
    geo?: { latitude: number; longitude: number }; timezone: string; currency: string;
    contact: { email: string; phone?: string; whatsapp?: string }; website?: string;
  };
  rooms: Room[]; policies: Policies; facilities: Facility[]; faq: FaqEntry[];
  booking: { engine?: BookingEngine };
  tone?: Tone; channels?: Channel[]; systems?: HotelSystem[]; handover?: Handover;
};
export type IsoDate = string; // 'YYYY-MM-DD', a calendar day in the hotel's time zone
export type Money = { amount: number; currency: string }; // ISO 4217; read live from a hotel system, never from the facts
export type ArrivalRow = { reservation: string; roomId: string; guests: number; channel: string };
export type DepartureRow = { reservation: string; roomId: string; guests: number; balanceDue: Money | null };
export type Occupancy = { date: IsoDate; occupied: number; total: number };
export type HandoverReason = 'payment' | 'no-live-source' | 'no-match' | 'answer-refused';
export type ReviewFlag = 'safety' | 'health' | 'discrimination' | 'unscreened-language';
export type Review = {
  id: string; source: string; date: IsoDate; lang: LanguageTag; rating: number | null; scale: number;
  author: string | null; title: string | null; text: string;
};
