import { MEASUREMENTS, Measurement, Measurements, Size } from '@core/catalog/size';

export interface SizeRecommendation {
  /** null means the pet is outside every size and should ask for a custom request */
  readonly size: Size | null;
  readonly matchesDiffer: boolean;
  readonly approximate: boolean;
}

interface SizeBounds {
  readonly min: number;
  readonly max: number;
  readonly upperExclusive: number;
}

/**
 * @description Unknown stock counts as stock, so the customer can still open the catalog
 */
export function hasProductsInSize(
  sizeIdsInCatalog: readonly number[] | null,
  sizeId: number,
): boolean {
  return sizeIdsInCatalog === null || sizeIdsInCatalog.includes(sizeId);
}

export function recommendSize(sizes: readonly Size[], pet: Measurements): SizeRecommendation {
  const sorted = sortSizes(sizes);
  const entered = enteredMeasurements(pet);
  const matches = entered.map((measurement) =>
    sorted.find((_, index) => isWithin(boundsOf(sorted, index, measurement), pet[measurement])),
  );
  const approximate = entered.length < MEASUREMENTS.length;

  if (matches.length === 0 || matches.some((size) => size === undefined)) {
    return { size: null, matchesDiffer: false, approximate };
  }

  const matched = matches.filter((size) => size !== undefined);
  const largest = matched.reduce((a, b) => (b.sortOrder > a.sortOrder ? b : a));
  const matchesDiffer = new Set(matched.map((size) => size.id)).size > 1;

  return { size: largest, matchesDiffer, approximate };
}

/**
 * @description Ranges have 1 cm gaps, so each one runs until the next size starts. The last one ends at max + 1
 * @param sorted
 * @param index
 * @param measurement
 * @returns @type SizeBounds
 */
function boundsOf(sorted: readonly Size[], index: number, measurement: Measurement): SizeBounds {
  const { min, max } = sorted[index][measurement];
  const next = sorted[index + 1];

  return { min, max, upperExclusive: next ? next[measurement].min : max + 1 };
}

function isWithin(bounds: SizeBounds, value: number | undefined): boolean {
  return value !== undefined && value >= bounds.min && value < bounds.upperExclusive;
}

function enteredMeasurements(pet: Measurements): Measurement[] {
  return MEASUREMENTS.filter((measurement) => (pet[measurement] ?? 0) > 0);
}

function sortSizes(sizes: readonly Size[]): Size[] {
  return [...sizes].sort((a, b) => a.sortOrder - b.sortOrder);
}
