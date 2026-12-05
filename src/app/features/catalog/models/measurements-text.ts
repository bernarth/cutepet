import { garmentMeasurementsText } from '@core/catalog/measurements-summary';
import { Variant } from './product';

/**
 * @example "Talla 2 · Medidas de esta prenda: cuello 25 cm, pecho 38,5 cm, largo 27 cm"
 */
export function measurementsText(variant: Variant): string {
  return `Talla ${variant.sizeLabel} · Medidas de esta prenda: ${garmentMeasurementsText(variant.measurements)}`;
}
