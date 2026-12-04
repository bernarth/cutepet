import { formatCm, formatCmRange } from '@shared/pipes/centimeters';
import { MEASUREMENTS, MEASUREMENT_LABELS, Measurement, MeasurementRange } from './size';

export type SizeRanges = Readonly<Record<Measurement, MeasurementRange>>;

type GarmentMeasurements = Partial<Readonly<Record<Measurement, number | null>>>;

/**
 * @example "cuello 25 cm, pecho 38,5 cm", or null when the piece has no exact measurement
 */
export function exactMeasurementsText(measurements: GarmentMeasurements): string | null {
  const parts = MEASUREMENTS.flatMap((measurement) => {
    const value = measurements[measurement];
    return value == null ? [] : [`${MEASUREMENT_LABELS[measurement]} ${formatCm(value)}`];
  });
  return parts.length ? parts.join(', ') : null;
}

/**
 * @example "cuello 24 a 26 cm, pecho 35 a 39 cm, largo 25 a 29 cm"
 */
export function sizeRangesText(ranges: SizeRanges): string {
  return MEASUREMENTS.map((measurement) => {
    const { min, max } = ranges[measurement];
    return `${MEASUREMENT_LABELS[measurement]} ${formatCmRange(min, max)}`;
  }).join(', ');
}
