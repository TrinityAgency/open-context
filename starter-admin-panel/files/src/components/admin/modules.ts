import { getConfig } from '@/access/env';
import { peopleSource } from '@/access/people';
import { conduct } from './kit/conductor/conduct';
import { orders } from './modules/orders/module';
import { sampleOrders } from './modules/orders/sample';
import { customers } from './modules/customers/module';
import { sampleCustomers } from './modules/customers/sample';
import { calendar } from './modules/calendar/module';
import { sampleCalendar } from './modules/calendar/sample';
import { inventory } from './modules/inventory/module';
import { sampleInventory } from './modules/inventory/sample';
import { pipeline } from './modules/pipeline/module';
import { samplePipeline } from './modules/pipeline/sample';
import { analytics } from './modules/analytics/module';
import { sampleAnalytics } from './modules/analytics/sample';
import { team } from './modules/team/module';
import { audit } from './modules/audit/module';
import { settings } from './modules/settings/module';
import { sampleSettings } from './modules/settings/sample';
import { roles } from './roles';
// conduct: imports (the command writes its lines above this one)

/**
 * The one list. Navigation, commands, overview, search, permissions and audit trail follow from it.
 * This file belongs to the server as soon as a source reaches your database: never import it in a client component.
 */
export const admin = conduct({
  title: 'Admin',
  locale: 'en',
  currency: 'EUR',
  timeZone: 'UTC',
  modules: [
    orders({ source: sampleOrders() }),
    customers({ source: sampleCustomers() }),
    calendar({ source: sampleCalendar() }),
    inventory({ source: sampleInventory() }),
    pipeline({ source: samplePipeline() }),
    analytics({ source: sampleAnalytics() }),
    // The people who can really sign in (ADMIN_USERS), read only. To add or remove one, change ADMIN_USERS and restart.
    team({ source: peopleSource(getConfig), labels: { listText: 'The people who can sign in, and the role each holds. To add or remove a person, or change a role, change ADMIN_USERS on the server and restart it.' } }),
    audit(),
    settings({ source: sampleSettings() }),
    // conduct: modules (the command writes its lines above this one)
  ],
  roles,
});
