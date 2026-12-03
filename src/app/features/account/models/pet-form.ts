import { maxLength, required, schema } from '@angular/forms/signals';

import {
  measurementText,
  parseMeasurement,
  savedMeasurementRules,
} from '@core/catalog/measurement-text';
import { MEASUREMENT_LABELS, Measurement } from '@core/catalog/size';
import { MAX_PETS, Pet, PetInput } from '@core/pets/pet';
import { AppError } from '@shared/data-access/supabase-result';
import { requiredText } from '@shared/forms/form-rules';
import { formatCm } from '@shared/pipes/centimeters';

export interface PetFormModel {
  name: string;
  petTypeId: number | null;
  backLength: string;
  chest: string;
  neck: string;
}

export const petFormSchema = schema<PetFormModel>((path) => {
  requiredText(path.name, 'Escribe su nombre');
  maxLength(path.name, 40, { message: 'Máximo 40 caracteres' });
  required(path.petTypeId, { message: 'Elige qué mascota es' });
  required(path.backLength, { message: 'El largo es obligatorio' });
  savedMeasurementRules(path.backLength);
  savedMeasurementRules(path.chest);
  savedMeasurementRules(path.neck);
});

export function petFormFrom(pet: Pet | null): PetFormModel {
  return {
    name: pet?.name ?? '',
    petTypeId: pet?.petTypeId ?? null,
    backLength: measurementText(pet?.measurements.backLength),
    chest: measurementText(pet?.measurements.chest),
    neck: measurementText(pet?.measurements.neck),
  };
}

/**
 * @description Only called once the form is valid, so the type and the back length are set
 */
export function toPetInput(model: PetFormModel): PetInput {
  return {
    name: model.name.trim(),
    petTypeId: model.petTypeId ?? 0,
    backLengthCm: parseMeasurement(model.backLength) ?? 0,
    chestCm: parseMeasurement(model.chest) ?? null,
    neckCm: parseMeasurement(model.neck) ?? null,
  };
}

const SHOWN: readonly Measurement[] = ['backLength', 'chest', 'neck'];

/** "Largo 32 cm · pecho 42 cm", the back length first because it is always there */
export function petMeasurementsText({ measurements }: Pet): string {
  const parts = SHOWN.filter((measurement) => measurements[measurement] !== undefined).map(
    (measurement) =>
      `${MEASUREMENT_LABELS[measurement]} ${formatCm(measurements[measurement] ?? 0)}`,
  );
  const text = parts.join(' · ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function petErrorMessage(error: unknown): string {
  return error instanceof AppError && error.message === 'PET_LIMIT_REACHED'
    ? `Ya tienes ${MAX_PETS} mascotas guardadas. Borra una para agregar otra.`
    : 'No pudimos guardar. Revisa tu conexión e inténtalo de nuevo.';
}
