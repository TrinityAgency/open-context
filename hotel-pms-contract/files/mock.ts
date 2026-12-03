import type {
  ArrivalRow,
  AvailabilityRow,
  DepartureRow,
  Hold,
  HoldRequest,
  InvoiceFormat,
  IsoDate,
  Occupancy,
  Reservation,
} from './hotel-types';
import type { PmsAdapter } from './operations';
import { nextDay, type PmsFixture } from './schema';

/**
 * A PMS in memory, answering from a fixture by the contract's counting rules, and the reference those rules are
 * measured against (runConformance compares an adapter with it):
 * - a reservation counts unless it is cancelled or a no-show;
 * - a counted reservation occupies night `d` when `arrival <= d < departure`, so its departure day is no night;
 * - it is an arrival on its arrival day and a departure on its departure day;
 * - availability over a stay is the night with the fewest free rooms.
 * It has no balances, so a departure's `balanceDue` is null. Holds are kept in `holds`, in the order made.
 */
export class MockPms implements Required<PmsAdapter> {
  readonly holds: (HoldRequest & { id: string })[] = [];
  private readonly fixture: PmsFixture;

  constructor(fixture: PmsFixture) {
    this.fixture = fixture;
  }

  async availability(q: { arrival: IsoDate; departure: IsoDate; roomId?: string }): Promise<AvailabilityRow[]> {
    if (!(q.departure > q.arrival)) throw new Error('availability: the departure must be after the arrival');
    const nights: IsoDate[] = [];
    for (let night = q.arrival; night < q.departure; night = nextDay(night)) nights.push(night);
    return this.fixture.rooms
      .filter((room) => q.roomId === undefined || room.roomId === q.roomId)
      .map((room) => {
        const free = nights.map((night) => room.count - this.occupying(night, room.roomId).length);
        return { roomId: room.roomId, total: room.count, free: Math.min(...free), lowestRate: this.rate(room.roomId) };
      });
  }

  async arrivals(q: { date: IsoDate }): Promise<ArrivalRow[]> {
    return this.counted()
      .filter((r) => r.arrival === q.date)
      .map((r) => ({ reservation: r.id, roomId: r.roomId, guests: r.guests, channel: r.channel }));
  }

  async departures(q: { date: IsoDate }): Promise<DepartureRow[]> {
    return this.counted()
      .filter((r) => r.departure === q.date)
      .map((r) => ({ reservation: r.id, roomId: r.roomId, guests: r.guests, balanceDue: null }));
  }

  async occupancy(q: { date: IsoDate }): Promise<Occupancy> {
    const total = this.fixture.rooms.reduce((sum, room) => sum + room.count, 0);
    return { date: q.date, occupied: this.occupying(q.date).length, total };
  }

  async reservation(q: { id: string }): Promise<Reservation | null> {
    const r = this.fixture.reservations.find((x) => x.id === q.id);
    if (!r) return null;
    // exactly the contract's keys: whatever else a row carries (payment data above all) stays behind
    const { id, arrival, departure, roomId, guests, channel, status } = r;
    return { id, arrival, departure, roomId, guests, channel, status };
  }

  async invoiceFormat(): Promise<InvoiceFormat> {
    return { format: 'pdf', standard: null };
  }

  async holdOption(q: HoldRequest): Promise<Hold> {
    if (!q.approvalId) throw new Error('holdOption needs approvalId: a person\'s recorded approval');
    if (!q.expires) throw new Error('holdOption needs expires: the day the hold lapses');
    const id = `hold-${this.holds.length + 1}`;
    this.holds.push({ ...q, id });
    return { id, expires: q.expires };
  }

  private counted(): Reservation[] {
    return this.fixture.reservations.filter((r) => r.status !== 'cancelled' && r.status !== 'no-show');
  }

  private occupying(night: IsoDate, roomId?: string): Reservation[] {
    return this.counted().filter(
      (r) => r.arrival <= night && night < r.departure && (roomId === undefined || r.roomId === roomId),
    );
  }

  private rate(roomId: string): AvailabilityRow['lowestRate'] {
    const rate = this.fixture.rates?.[roomId];
    return rate ? { amount: rate.amount, currency: rate.currency } : null;
  }
}
