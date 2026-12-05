import { formatCm } from '@shared/pipes/centimeters';
import { MEASUREMENTS, MEASUREMENT_LABELS, Measurement } from './size';

/** Every garment has its neck, chest and back length */
export type GarmentMeasurements = Readonly<Record<Measurement, number>>;

/**
 * @example "cuello 25 cm, pecho 38,5 cm, largo 27 cm"
 */
export function garmentMeasurementsText(measurements: GarmentMeasurements): string {
  return MEASUREMENTS.map(
    (measurement) => `${MEASUREMENT_LABELS[measurement]} ${formatCm(measurements[measurement])}`,
  ).join(', ');
}
