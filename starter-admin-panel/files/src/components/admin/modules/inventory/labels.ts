/** Every text the inventory module shows. Pass `labels` to `inventory()` to replace single ones; labels.de.ts is the German set. */
export type InventoryLabels = {
  title: string;
  group: string;
  text: string;

  permRead: string;
  permAdjust: string;
  permReorder: string;
  permPrice: string;

  one: string;
  many: string;

  fieldProduct: string;
  fieldSku: string;
  fieldCategory: string;
  fieldPrice: string;
  fieldStock: string;
  fieldFullLevel: string;
  fieldReorderPoint: string;
  fieldOnOrder: string;
  fieldStatus: string;
  fieldTrend: string;
  unitPieces: string;

  categoryLamps: string;
  categoryDesks: string;
  categorySeating: string;
  categoryStorage: string;
  categoryAccessories: string;
  statusIn: string;
  statusLow: string;
  statusOut: string;

  listTitle: string;
  listText: string;
  tabAll: string;
  tabLow: string;
  tabOut: string;
  emptyTitle: string;
  emptyText: string;
  recordTitle: string;
  sectionStock: string;
  sectionDetails: string;

  actionAdjust: string;
  actionReorder: string;
  actionPrice: string;
  inputChange: string;
  inputChangeHelp: string;
  inputReason: string;
  confirmReorderTitle: string;
  confirmReorderText: string;

  errorBelowZero: (stock: number) => string;
  errorNoChange: string;
  errorSamePrice: string;

  summaryAdjusted: (product: string, change: string, stock: number) => string;
  summaryReordered: (units: number, names: string) => string;
  summaryPrice: (product: string, from: string, to: string) => string;

  widgetLow: string;
  lowEmpty: string;
  lowLeft: (stock: number) => string;
  toneLow: string;
  toneOut: string;
};

export const INVENTORY_LABELS: InventoryLabels = {
  title: 'Inventory',
  group: 'Sales',
  text: 'What is on the shelf, what is running low and what is on its way from suppliers.',

  permRead: 'View inventory',
  permAdjust: 'Adjust stock',
  permReorder: 'Reorder stock',
  permPrice: 'Change prices',

  one: 'product',
  many: 'products',

  fieldProduct: 'Product',
  fieldSku: 'SKU',
  fieldCategory: 'Category',
  fieldPrice: 'Price',
  fieldStock: 'In stock',
  fieldFullLevel: 'Full level',
  fieldReorderPoint: 'Reorder at',
  fieldOnOrder: 'On order',
  fieldStatus: 'Status',
  fieldTrend: 'Last 30 days',
  unitPieces: 'pcs',

  categoryLamps: 'Lamps',
  categoryDesks: 'Desks and tables',
  categorySeating: 'Seating',
  categoryStorage: 'Storage',
  categoryAccessories: 'Accessories',
  statusIn: 'In stock',
  statusLow: 'Low',
  statusOut: 'Out of stock',

  listTitle: 'Inventory',
  listText: 'One line per product and finish. The bar shows what is left against a full shelf.',
  tabAll: 'All',
  tabLow: 'Low',
  tabOut: 'Out of stock',
  emptyTitle: 'No products here',
  emptyText: 'Products appear here with their stock level once they are in your catalogue. Low and sold-out products are listed on their own tabs.',
  recordTitle: 'Product',
  sectionStock: 'Stock',
  sectionDetails: 'Details',

  actionAdjust: 'Adjust stock',
  actionReorder: 'Reorder',
  actionPrice: 'Edit price',
  inputChange: 'Change in pieces',
  inputChangeHelp: 'Use a minus sign to take stock out, for example -3 for three broken pieces.',
  inputReason: 'Reason',
  confirmReorderTitle: 'Order more of these products?',
  confirmReorderText: 'A purchase order for the missing pieces goes to the supplier. It cannot be cancelled here once it is sent.',

  errorBelowZero: (stock) => `Stock cannot go below zero. At most ${stock} can be taken out.`,
  errorNoChange: 'Enter a change other than zero.',
  errorSamePrice: 'This is already the price.',

  summaryAdjusted: (product, change, stock) => `Adjusted stock of ${product} by ${change}, now ${stock} in stock`,
  summaryReordered: (units, names) => `Reordered ${units} pieces: ${names}`,
  summaryPrice: (product, from, to) => `Changed the price of ${product} from ${from} to ${to}`,

  widgetLow: 'Low stock',
  lowEmpty: 'Nothing is running low. Products at or below their reorder level will be listed here.',
  lowLeft: (stock) => `${stock} left`,
  toneLow: 'Low',
  toneOut: 'Out of stock',
};
