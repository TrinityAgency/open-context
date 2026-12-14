import type { Row, Source } from './admin-types';
import { moveDates, sampleSource } from './sample-source';

/** The moment the sample world stands at. Every sample date lies in the 90 days before it. */
/** The day the rows below are written for; they are moved to the day asked for. */
export const SAMPLE_NOW = '2026-06-15T10:30:00Z';


/** A small seeded generator (mulberry32): the same rows on every run, no clock, no Math.random. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


/* The invented shop "Samplework" sells desk lamps and small furniture. The same products and customers, by id, appear in
   every admin module's sample, so the links between modules land on a record. */
const FINISH_CODES = { black: 'BK', white: 'WH', brass: 'BR', sage: 'SG', oak: 'OK', walnut: 'WN', silver: 'SV', grey: 'GY', sand: 'SD' } as const;
type Finish = keyof typeof FINISH_CODES;

const PRODUCTS: readonly { id: string; name: string; sku: string; category: string; price: number; finishes: readonly Finish[] }[] = [
  { id: 'prd-1', name: 'Lumen desk lamp', sku: 'LMP-100', category: 'lamps', price: 4900, finishes: ['black', 'white', 'brass', 'sage'] },
  { id: 'prd-2', name: 'Lumen desk lamp XL', sku: 'LMP-110', category: 'lamps', price: 6900, finishes: ['black', 'white', 'brass'] },
  { id: 'prd-3', name: 'Arc floor lamp', sku: 'LMP-200', category: 'lamps', price: 11900, finishes: ['black', 'brass', 'white'] },
  { id: 'prd-4', name: 'Pebble clip lamp', sku: 'LMP-120', category: 'lamps', price: 2900, finishes: ['black', 'white', 'sage'] },
  { id: 'prd-5', name: 'Monitor riser', sku: 'DSK-210', category: 'desks', price: 4500, finishes: ['oak', 'walnut', 'white'] },
  { id: 'prd-6', name: 'Standing desk 140', sku: 'DSK-140', category: 'desks', price: 39900, finishes: ['oak', 'walnut', 'white', 'black'] },
  { id: 'prd-7', name: 'Folding side table', sku: 'DSK-050', category: 'desks', price: 5900, finishes: ['oak', 'white', 'black'] },
  { id: 'prd-8', name: 'Cable tray', sku: 'ACC-310', category: 'accessories', price: 1900, finishes: ['black', 'white', 'silver'] },
  { id: 'prd-9', name: 'Wall shelf, set of two', sku: 'STO-020', category: 'storage', price: 3400, finishes: ['oak', 'white', 'black'] },
  { id: 'prd-10', name: 'Rolling drawer unit', sku: 'STO-030', category: 'storage', price: 12900, finishes: ['white', 'black', 'sage'] },
  { id: 'prd-11', name: 'Felt desk mat', sku: 'ACC-320', category: 'accessories', price: 2400, finishes: ['grey', 'sage', 'black', 'sand'] },
  { id: 'prd-12', name: 'Aero task chair', sku: 'CHR-300', category: 'seating', price: 18900, finishes: ['black', 'grey', 'sand', 'sage'] },
];

/** What is actually on the shelf: every product in each of its finishes. */
const VARIANTS = PRODUCTS.flatMap((product) =>
  product.finishes.map((finish) => ({
    id: `${product.id}-${finish}`,
    productId: product.id,
    name: `${product.name}, ${finish}`,
    sku: `${product.sku}-${FINISH_CODES[finish]}`,
    category: product.category,
    price: product.price,
  })),
);

const FULL_LEVEL: Record<string, number> = { lamps: 60, desks: 24, seating: 20, storage: 30, accessories: 80 };

function makeInventory(): Row[] {
  const rng = seeded(7);
  return VARIANTS.map((variant, index): Row => {
    const fullLevel = FULL_LEVEL[variant.category] ?? 40;
    const reorderPoint = Math.round(fullLevel * 0.25);
    // Every seventh product is out, every fifth is low; the rest are spread over the shelf.
    const stock = index % 7 === 3 ? 0 : index % 5 === 1 ? Math.max(1, reorderPoint - Math.floor(rng() * 4)) : reorderPoint + 1 + Math.floor(rng() * (fullLevel - reorderPoint));
    // A thirty-day walk that ends at today's stock.
    const trend: number[] = [stock];
    for (let day = 1; day < 30; day += 1) {
      const last = trend[0] ?? stock;
      trend.unshift(Math.max(0, Math.min(fullLevel, last + Math.round((rng() - 0.45) * 6))));
    }
    return {
      id: variant.id, product: variant.name, sku: variant.sku, category: variant.category, price: variant.price,
      stock, fullLevel, reorderPoint, onOrder: stock <= reorderPoint && index % 3 === 0 ? fullLevel - stock : 0,
      status: stock <= 0 ? 'out' : stock <= reorderPoint ? 'low' : 'in', trend,
    };
  });
}

/** 40 products in their finishes, in memory. Pass it as `source` to `inventory()`. Its dates end on the day of `now`. */
export function sampleInventory(now = new Date().toISOString()): Source {
  return sampleSource(moveDates(makeInventory(), SAMPLE_NOW, now), { searchKeys: ['product', 'sku'], idPrefix: 'prd-' });
}
