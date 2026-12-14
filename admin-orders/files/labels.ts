/** Every text the orders module shows. Pass `labels` to `orders()` to replace single ones; labels.de.ts is the German set. */
export type OrdersLabels = {
  title: string;
  group: string;
  text: string;

  permRead: string;
  permCreate: string;
  permShip: string;
  permRefund: string;
  permNote: string;

  one: string;
  many: string;

  fieldNumber: string;
  fieldCustomer: string;
  fieldItems: string;
  fieldTotal: string;
  fieldRefunded: string;
  fieldPayment: string;
  fieldFulfilment: string;
  fieldChannel: string;
  fieldPlacedAt: string;
  fieldHistory: string;
  fieldAddress: string;
  fieldCarrier: string;
  fieldTracking: string;
  fieldCustomerId: string;
  columnProduct: string;
  columnSku: string;
  columnQty: string;
  columnPrice: string;
  columnAmount: string;
  columnAt: string;
  columnTitle: string;
  columnText: string;
  columnTone: string;

  paymentUnpaid: string;
  paymentPaid: string;
  paymentPartlyRefunded: string;
  paymentRefunded: string;
  fulfilmentUnfulfilled: string;
  fulfilmentShipped: string;
  fulfilmentDelivered: string;
  fulfilmentReturned: string;
  channelSearch: string;
  channelDirect: string;
  channelSocial: string;
  channelEmail: string;

  listTitle: string;
  listText: string;
  tabAll: string;
  tabToShip: string;
  tabUnpaid: string;
  tabReturned: string;
  emptyTitle: string;
  emptyText: string;
  recordTitle: string;
  sectionItems: string;
  sectionPayment: string;
  sectionDelivery: string;

  actionNew: string;
  actionShip: string;
  actionRefund: string;
  actionNote: string;
  inputProduct: string;
  inputQuantity: string;
  inputUnitPrice: string;
  inputRefundAmount: string;
  inputReason: string;
  inputNote: string;
  confirmRefundTitle: string;
  confirmRefundText: string;

  errorQuantity: string;
  errorRefundTooMuch: (left: string) => string;
  errorNothingToRefund: string;

  summaryCreated: (number: string, customer: string, total: string) => string;
  summaryShipped: (numbers: string, carrier: string) => string;
  summaryRefunded: (amount: string, number: string, customer: string) => string;
  summaryNoted: (number: string) => string;

  historyPlaced: string;
  historyShipped: (carrier: string, tracking: string) => string;
  historyRefunded: (amount: string) => string;
  historyRefundReason: (reason: string) => string;
  historyNote: string;

  badge: string;
  comparePrevious: string;
  widgetRevenue: string;
  widgetOrders: string;
  widgetAverage: string;
  widgetOverTime: string;
  seriesThis: string;
  seriesPrevious: string;
  widgetLook: string;
  lookEmpty: string;
  lookUnpaid: (days: number) => string;
  lookWaiting: (days: number) => string;
  lookReturned: string;
};

export const ORDERS_LABELS: OrdersLabels = {
  title: 'Orders',
  group: 'Sales',
  text: 'What customers bought, what is paid, what is on its way and what came back.',

  permRead: 'View orders',
  permCreate: 'Create orders',
  permShip: 'Mark orders as shipped',
  permRefund: 'Refund orders',
  permNote: 'Add notes to orders',

  one: 'order',
  many: 'orders',

  fieldNumber: 'Order',
  fieldCustomer: 'Customer',
  fieldItems: 'Items',
  fieldTotal: 'Total',
  fieldRefunded: 'Refunded so far',
  fieldPayment: 'Payment',
  fieldFulfilment: 'Fulfilment',
  fieldChannel: 'Channel',
  fieldPlacedAt: 'Placed',
  fieldHistory: 'History',
  fieldAddress: 'Delivery address',
  fieldCarrier: 'Carrier',
  fieldTracking: 'Tracking code',
  fieldCustomerId: 'Customer ID',
  columnProduct: 'Product',
  columnSku: 'SKU',
  columnQty: 'Qty',
  columnPrice: 'Unit price',
  columnAmount: 'Amount',
  columnAt: 'When',
  columnTitle: 'What happened',
  columnText: 'Details',
  columnTone: 'Tone',

  paymentUnpaid: 'Unpaid',
  paymentPaid: 'Paid',
  paymentPartlyRefunded: 'Partly refunded',
  paymentRefunded: 'Refunded',
  fulfilmentUnfulfilled: 'To ship',
  fulfilmentShipped: 'Shipped',
  fulfilmentDelivered: 'Delivered',
  fulfilmentReturned: 'Returned',
  channelSearch: 'Search',
  channelDirect: 'Direct',
  channelEmail: 'Email',
  channelSocial: 'Social',

  listTitle: 'Orders',
  listText: 'Newest first. Open an order to ship it, refund it or leave a note.',
  tabAll: 'All',
  tabToShip: 'To ship',
  tabUnpaid: 'Unpaid',
  tabReturned: 'Returned',
  emptyTitle: 'No orders here',
  emptyText: 'Orders show up as soon as a customer checks out or you create one by hand. Change the tab or the filters to see others.',
  recordTitle: 'Order',
  sectionItems: 'Items',
  sectionPayment: 'Payment',
  sectionDelivery: 'Delivery',

  actionNew: 'New order',
  actionShip: 'Mark as shipped',
  actionRefund: 'Refund',
  actionNote: 'Add note',
  inputProduct: 'Product',
  inputQuantity: 'Quantity',
  inputUnitPrice: 'Unit price',
  inputRefundAmount: 'Amount to refund',
  inputReason: 'Reason',
  inputNote: 'Note',
  confirmRefundTitle: 'Refund this order?',
  confirmRefundText: 'The money goes back to the payment method the customer used. A refund cannot be taken back.',

  errorQuantity: 'Enter a whole number of one or more.',
  errorRefundTooMuch: (left) => `The refund cannot be more than ${left}, the amount still left on this order.`,
  errorNothingToRefund: 'Nothing is left to refund on this order.',

  summaryCreated: (number, customer, total) => `Created order ${number} for ${customer}, ${total}`,
  summaryShipped: (numbers, carrier) => `Marked ${numbers} as shipped with ${carrier}`,
  summaryRefunded: (amount, number, customer) => `Refunded ${amount} of order ${number} to ${customer}`,
  summaryNoted: (number) => `Added a note to order ${number}`,

  historyPlaced: 'Order placed',
  historyShipped: (carrier, tracking) => `Shipped with ${carrier}, tracking ${tracking}`,
  historyRefunded: (amount) => `Refunded ${amount}`,
  historyRefundReason: (reason) => `Reason: ${reason}`,
  historyNote: 'Note',

  badge: 'to ship',
  comparePrevious: 'against the previous period',
  widgetRevenue: 'Revenue',
  widgetOrders: 'Orders',
  widgetAverage: 'Average order value',
  widgetOverTime: 'Revenue over time',
  seriesThis: 'This period',
  seriesPrevious: 'Previous period',
  widgetLook: 'Orders that need a look',
  lookEmpty: 'Nothing needs a look. Unpaid, late and returned orders will be listed here.',
  lookUnpaid: (days) => `Unpaid for ${days} days`,
  lookWaiting: (days) => `Waiting ${days} days to ship`,
  lookReturned: 'Came back',
};
