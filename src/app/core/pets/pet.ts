import { Measurements } from '@core/catalog/size';

/** A Google account keeps up to this many pets. The database enforces it */
export const MAX_PETS = 10;

export interface PetRow {
  readonly id: number;
  readonly name: string;
  readonly pet_type_id: number;
  readonly back_length_cm: number;
  readonly chest_cm: number | null;
  readonly neck_cm: number | null;
  readonly pet_types: { readonly name: string } | null;
}

export interface Pet {
  readonly id: number;
  readonly name: string;
  readonly petTypeId: number;
  readonly petTypeName: string;
  readonly measurements: Measurements & { readonly backLength: number };
}

/** What the pet form saves. Missing measurements are null */
export interface PetInput {
  readonly name: string;
  readonly petTypeId: number;
  readonly backLengthCm: number;
  readonly chestCm: number | null;
  readonly neckCm: number | null;
}

export interface PetType {
  readonly id: number;
  readonly name: string;
}

export function toPet(row: PetRow): Pet {
  return {
    id: row.id,
    name: row.name,
    petTypeId: row.pet_type_id,
    petTypeName: row.pet_types?.name ?? '',
    measurements: {
      backLength: Number(row.back_length_cm),
      ...(row.chest_cm !== null && { chest: Number(row.chest_cm) }),
      ...(row.neck_cm !== null && { neck: Number(row.neck_cm) }),
    },
  };
}
