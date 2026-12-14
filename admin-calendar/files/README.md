# Admin Calendar

Appointments with customers, at your place or at theirs. A week and a day with hours: each appointment as tall as it is long, a column per person, the present moment, and the time that is blocked around a visit (set-up, the way there, clearing) as a hatched margin, so a gap that looks free is free. A request that waits for an answer is dashed. On a phone the day is a list: time, customer, address, telephone, what was booked.

Actions: New appointment, Accept and Decline (several at once), Move (day, time, person), Change address, Mark as done, Nobody was there, Cancel. The overview gets today in order and the requests to answer, the nearest deadline first; their number stands beside the module's name.

## Install

```sh
npx @trinity369/use admin-kit admin-calendar
node components/admin/kit/conduct.mjs add calendar   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { calendar } from './modules/calendar/module';
import { sampleCalendar } from './modules/calendar/sample';
modules: [calendar({ source: sampleCalendar() }), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `calendar.read` | View appointments | the module, its pages, its panels: **names, addresses, telephone numbers and the ways in (door codes)**. Give it to those who go there or answer for them, not to everybody who may look at figures |
| `calendar.create` | Make appointments | New appointment |
| `calendar.answer` | Accept and decline requests | Accept, Decline |
| `calendar.move` | Move appointments | Move |
| `calendar.edit` | Change addresses | Change address (area, address, telephone, email) |
| `calendar.cancel` | Cancel appointments | Cancel appointment |
| `calendar.close` | Record what became of a visit | Mark as done, Nobody was there |

Grant `calendar.*` for the whole module; without `calendar.read` the module is not there for that user.

## Options

| Option | |
|---|---|
| `source` | required: where the appointments live. It may bring `people`, `services` and `areas` along, as the sample does |
| `people` | who can be booked: `{ value, label, retired? }`. They are the columns of a day and the filter of a week. Somebody who left stays in the list with `retired: true`: no longer offered, and still named where they stand |
| `services` | what can be booked: `{ value, label, minutes, before?, after?, visit?, retired? }`. One choice carries its length; `before` and `after` are the minutes blocked around it; `visit: true` means you go to the customer, so an area and an address are asked for |
| `areas` | where you go: `{ value, label }`. Leave it out when you go nowhere |
| `hours` | what a week and a day draw, `{ from: 8, to: 18 }`. What lies outside is drawn all the same |
| `labels` | single texts, or the German set `CALENDAR_LABELS_DE` from `labels.de.ts`. `labels: { fieldPerson: 'Technician' }` calls your people what you call them (`Assigned to`, if you say nothing) |

## Rows

`customer`, `customerId` (links to the customers module, or null), `phone` and `email` (one of the two may be empty), `address` (with the way in: floor, door code, parking), `area`, `service`, `person`, `start` and `end` (ISO), `before` and `after` (minutes blocked around it), `status`, `until` (while `held`: when the request must be answered, else null), `cancelledBy` (`customer`, `business` or null).

`status` is one of `held` (requested), `confirmed`, `completed`, `no_show`, `declined`, `expired` (nobody answered in time) and `cancelled`. The calendar draws the first four; the list shows all of them.

`sampleCalendar(now)` is about ninety appointments around `now` for three people who travel. With `now` its clock stands still; without, it runs, and a request that nobody answers lapses.

## The rules, and who keeps them

- **Nobody is booked twice,** the blocked time included; back to back is fine. The source decides, because only it can when two people book at the same moment. The sample does so in memory; between several servers only a database can, which is what the schema below is for.
- **A source refuses by throwing** `bookingRefused(why)` from `refusal.ts`, before it writes: `taken`, `travel` (too little time for the way), `cannot` (that person does not do this), `withdrawn` (it is no longer offered), `again` (two at the same moment) or `refused` (any other rule). The module makes a sentence of it, at the field, and names who has the time. Anything else a source throws is a fault, and then nobody can say how far it got: so a source that undoes its work, as a transaction does, should refuse.
- **A request is answered before its deadline,** then it lapses: a source reports it as `expired`.
- **Moving keeps the length.** What was booked is fixed when the appointment is made; for another length, cancel and book again. A request is answered first, then moved.
- **Done, or nobody there, only once it has begun; cancelled only before.**
- A cancellation keeps by whom, not why.

## Health does not belong here

There is no field for it, and the address says so where it is typed. A note about somebody's health needs their explicit consent, a permission of its own and a date on which it is erased, and it must not stand in a calendar, a search, an overview or an audit line, all of which more people read. `booking-schema` keeps such notes apart (`booking.booking_notes`); show them on a page of your own with its own permission.

## Connect your own data

The states and the rules are those of the template `booking-schema` (PostgreSQL 16), which refuses a double booking, too little travel time and a late answer by itself, whoever writes. One appointment has one person here; a booking that needs several people at once does not fit this module.

```ts
import { staleRecord, type Query, type Source } from './admin-types';
import { bookingRefused } from './refusal';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const BUSINESS = process.env.BOOKING_BUSINESS;   // the id of your row in booking.businesses
const iso = (moment) => sql`to_char(${moment} at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;   // dates leave as ISO strings
const minutes = sql`(extract(epoch from upper(b.during) - lower(b.during)) / 60)::int`;
const service = sql`b.service_id::text || ':' || ${minutes}`;   // one choice carries its length: "<service id>:60"
const status = sql`case when b.status = 'held' and b.hold_until <= now() then 'expired' else b.status::text end`;
const keys = sql`b.id::text as "id", coalesce(c.full_name, '') as "customer", null as "customerId", coalesce(c.phone, '') as "phone",
  coalesce(c.email, '') as "email", coalesce(c.visit_address, '') as "address", case when b.location = 'customer_site' then b.zone_id::text end as "area",
  ${service} as "service", r.resource_id::text as "person", ${iso(sql`lower(b.during)`)} as "start", ${iso(sql`upper(b.during)`)} as "end",
  b.buffer_before_minutes as "before", b.buffer_after_minutes as "after", ${status} as "status",
  case when b.status = 'held' and b.hold_until > now() then ${iso(sql`b.hold_until`)} end as "until", b.cancelled_by::text as "cancelledBy"`;
const tables = sql`booking.bookings b left join booking.booking_contacts c on c.booking_id = b.id
  left join booking.booking_resources r on r.booking_id = b.id`;
const sortable = ['customer', 'start', 'status', 'until'];
const column = { customer: sql`c.full_name`, start: sql`lower(b.during)`, status: sql`b.status`, until: sql`b.hold_until` };
const filter = ({ search = '', where = {}, between }: Query) => sql`b.business_id = ${BUSINESS}
  and (coalesce(c.full_name, '') ilike ${`%${search}%`} or coalesce(c.phone, '') ilike ${`%${search}%`} or coalesce(c.email, '') ilike ${`%${search}%`})
  and (${where.status ?? null}::text[] is null or ${status} = any(${where.status ?? []}::text[]))
  and (${where.person ?? null}::text[] is null or r.resource_id::text = any(${where.person ?? []}::text[]))
  and (${where.service ?? null}::text[] is null or ${service} = any(${where.service ?? []}::text[]))
  and (${where.area ?? null}::text[] is null or b.zone_id::text = any(${where.area ?? []}::text[]))
  and (${between?.from ?? null}::date is null
    or ((case when ${between?.key ?? 'start'}::text = 'end' then upper(b.during) else lower(b.during) end) at time zone 'utc')::date
      between ${between?.from ?? null}::date and ${between?.to ?? null}::date)`;
const one = async (q, id) => (await q`select ${keys} from ${tables} where b.id::text = ${id} and b.business_id = ${BUSINESS}`)[0] ?? null;

/** The database's refusals in the words of this module: every one of its laws undoes the whole transaction. What is no law is a fault and goes on. */
const refusing = async (work) => {
  try {
    return await work();
  } catch (error) {
    if (error.code === '23P01') throw bookingRefused('taken');
    if (error.code === '40P01') throw bookingRefused('again');   // two bookings waited for each other
    if (!/^23/.test(error.code ?? '')) throw error;
    const law = /^booking L(\d+):/.exec(error.message)?.[1];
    if (law === '19') throw bookingRefused('travel');
    if (law === '17') throw bookingRefused('cannot');
    if (law === '13' || law === '14') throw bookingRefused('withdrawn');
    console.error(error.message);   // for you, not for them: L20, say, is a way that booking.zone_travel does not know
    throw bookingRefused(law === '20' ? 'travel' : 'refused');
  }
};

const appointments: Source = {
  async list(query) {
    const { sort, page = 1, size = 25 } = query;
    const by = sort && sortable.includes(sort.key) ? column[sort.key] : column.start;
    const rows = await sql`select ${keys} from ${tables} where ${filter(query)}
      order by ${by} ${sort?.dir === 'desc' ? sql`desc` : sql`asc`} nulls last, b.id limit ${size} offset ${(page - 1) * size}`;
    const [{ count }] = await sql`select count(*)::int from ${tables} where ${filter(query)}`;
    return { rows, total: count };
  },
  get: (id) => one(sql, id),
  // The booking, whom it occupies and how to reach the customer belong in one transaction (READ COMMITTED, the default).
  create: (values) => refusing(() => sql.begin(async (tx) => {
    const [made] = await tx`insert into booking.bookings (business_id, service_id, zone_id, channel, status, during)
      values (${BUSINESS}, ${values.service.split(':')[0]}, ${values.area}, 'staff', 'confirmed', tstzrange(${values.start}, ${values.end})) returning id::text`;
    await tx`insert into booking.booking_contacts (booking_id, full_name, phone, email, visit_address)
      values (${made.id}, ${values.customer}, ${values.phone || null}, ${values.email || null}, ${values.address || null})`;
    await tx`insert into booking.booking_resources (booking_id, resource_id) values (${made.id}, ${values.person})`;
    return one(tx, made.id);
  })),
  update: (id, patch, seen) => refusing(() => sql.begin(async (tx) => {
    await tx`select 1 from booking.bookings where id::text = ${id} and business_id = ${BUSINESS} for update`;
    const now = await one(tx, id);
    if (!now || (seen && JSON.stringify(now) !== JSON.stringify(seen))) throw staleRecord(id);   // the row is another by now: change nothing
    const other = patch.person !== undefined && patch.person !== now.person;
    // Another person: the old link goes first, the new one comes last, so that only the new place is judged.
    if (other) await tx`delete from booking.booking_resources where booking_id = ${id}`;
    if (patch.start !== undefined) await tx`update booking.bookings set during = tstzrange(${patch.start}, ${patch.end}) where id = ${id}`;
    if (patch.area) await tx`update booking.bookings set zone_id = ${patch.area} where id = ${id}`;
    if (other) await tx`insert into booking.booking_resources (booking_id, resource_id) values (${id}, ${patch.person})`;
    const reach = { ...now, ...patch };
    if (['address', 'phone', 'email'].some((key) => key in patch)) {
      await tx`update booking.booking_contacts set visit_address = ${reach.address || null}, phone = ${reach.phone || null}, email = ${reach.email || null} where booking_id = ${id}`;
    }
    if (patch.status !== undefined) await tx`update booking.bookings set status = ${patch.status}, cancelled_by = ${patch.cancelledBy ?? null} where id = ${id}`;
    return one(tx, id);
  })),
};
```

`where` arrives as field → allowed values (`status`, `person`, `service`, `area`); `between` as a span of days on `start` or `end`. The database fixes the blocked minutes, the length and the state from its own service, so what the module sends for them is not asked.

The lists come from the same tables. Read them once, where you build the module. Whoever left and whatever was given up stays in them, marked `retired`: nobody can book it, and old appointments keep their names instead of an id. For the same reason retire a service rather than delete one of its lengths.

```ts
const people = await sql`select id::text as value, display_name as label, retired_at is not null as retired from booking.resources
  where business_id = ${BUSINESS} and kind = 'staff' order by display_name`;
const services = await sql`select s.id::text || ':' || d.minutes as value, s.name || ', ' || d.minutes || ' minutes' as label, d.minutes,
    s.buffer_before_minutes as before, s.buffer_after_minutes as after, s.location = 'customer_site' as visit, s.retired_at is not null as retired
  from booking.services s join booking.service_durations d on d.service_id = s.id
  where s.business_id = ${BUSINESS} and s.resources_required = 1 order by s.name, d.minutes`;
const areas = await sql`select id::text as value, name as label from booking.zones where business_id = ${BUSINESS} and not is_premises order by name`;

calendar({ source: appointments, people, services, areas });
```
