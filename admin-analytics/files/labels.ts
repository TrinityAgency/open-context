/** Every text the analytics module shows. Pass `labels` to `analytics()` to replace single ones; labels.de.ts is the German set. */
export type AnalyticsLabels = {
  title: string;
  group: string;
  text: string;
  permRead: string;

  pageTitle: string;
  pageText: string;

  panelSessions: string;
  panelRevenue: string;
  panelGoal: string;
  panelTraffic: string;
  panelFunnel: string;
  panelOrdersByChannel: string;
  panelOrders: string;
  panelConversion: string;
  panelPerOrder: string;
  panelHeat: string;
  panelSplit: string;
  panelProducts: string;

  comparePrevious: string;
  seriesThis: string;
  seriesPrevious: string;
  seriesPerOrder: string;
  goalNote: (left: string) => string;
  goalReached: string;
  everythingElse: string;

  channelSearch: string;
  channelDirect: string;
  channelSocial: string;
  channelEmail: string;

  stepVisits: string;
  stepViews: string;
  stepCarts: string;
  stepCheckout: string;
  stepOrders: string;
};

export const ANALYTICS_LABELS: AnalyticsLabels = {
  title: 'Analytics',
  group: 'Insight',
  text: 'Visits, orders and revenue over time, and where they come from.',
  permRead: 'View analytics',

  pageTitle: 'Analytics',
  pageText: 'Every figure follows the range you pick. Changes are measured against the period just before it.',

  panelSessions: 'Sessions',
  panelRevenue: 'Revenue',
  panelGoal: 'Revenue goal',
  panelTraffic: 'Sessions over time',
  panelFunnel: 'From visit to order',
  panelOrdersByChannel: 'Orders by channel',
  panelOrders: 'Orders',
  panelConversion: 'Conversion rate',
  panelPerOrder: 'Revenue per order',
  panelHeat: 'When visitors come',
  panelSplit: 'Sessions by channel',
  panelProducts: 'Revenue by product',

  comparePrevious: 'against the previous period',
  seriesThis: 'This period',
  seriesPrevious: 'Previous period',
  seriesPerOrder: 'Revenue per order',
  goalNote: (left) => `${left} to go`,
  goalReached: 'Goal reached',
  everythingElse: 'Everything else',

  channelSearch: 'Search',
  channelDirect: 'Direct',
  channelSocial: 'Social',
  channelEmail: 'Email',

  stepVisits: 'Visits',
  stepViews: 'Product views',
  stepCarts: 'Added to cart',
  stepCheckout: 'Reached checkout',
  stepOrders: 'Orders',
};
