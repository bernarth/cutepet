import { SchemaPath, pattern, validate } from '@angular/forms/signals';

/** Phones in Spanish type a decimal comma, so measurements are typed as text */
export const CENTIMETERS = /^\s*\d+([.,]\d+)?\s*$/;
export const CENTIMETERS_MESSAGE = 'Escribe solo números, por ejemplo 38 o 38,5';

/** The database keeps measurements below this value */
const MAX_CM = 200;

/**
 * @description Parses number, accepts "38", "38.5" or "38,5". Anything else, zero or empty is undefined
 */
export function parseMeasurement(text: string): number | undefined {
  const value = Number(text.trim().replace(',', '.'));

  return text.trim() !== '' && Number.isFinite(value) && value > 0 ? value : undefined;
}

/** "38,5" for 38.5, empty when there is no measurement */
export function measurementText(value: number | null | undefined): string {
  return value == null ? '' : String(value).replace('.', ',');
}

/**
 * @description A measurement typed by a customer that is saved: a number above 0 and below 200 cm
 */
export function savedMeasurementRules(path: SchemaPath<string>): void {
  pattern(path, CENTIMETERS, { message: CENTIMETERS_MESSAGE });
  validate(path, ({ value }) => {
    const parsed = parseMeasurement(value());
    if (value().trim() === '' || !CENTIMETERS.test(value())) {
      return undefined;
    }
    return parsed === undefined || parsed >= MAX_CM
      ? { kind: 'range', message: `Escribe una medida entre 1 y ${MAX_CM - 1} cm` }
      : undefined;
  });
}
