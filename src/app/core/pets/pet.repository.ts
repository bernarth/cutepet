import { Service, inject } from '@angular/core';

import { SUPABASE } from '@core/supabase/supabase.client';
import { unwrap, unwrapNullable } from '@shared/data-access/supabase-result';
import { Pet, PetInput, PetType, toPet } from './pet';

const PET_COLUMNS =
  'id, name, pet_type_id, back_length_cm, chest_cm, neck_cm, pet_types(name)' as const;

/**
 * @description RLS shows each Google account only its own pets
 */
@Service()
export class PetRepository {
  private readonly supabase = inject(SUPABASE);

  async listPets(): Promise<Pet[]> {
    const rows = unwrap(
      await this.supabase.from('pets').select(PET_COLUMNS).order('created_at').order('id'),
    );
    return rows.map(toPet);
  }

  async listPetTypes(): Promise<PetType[]> {
    return unwrap(
      await this.supabase
        .from('pet_types')
        .select('id, name')
        .eq('active', true)
        .order('sort_order'),
    );
  }

  async addPet(pet: PetInput): Promise<void> {
    unwrapNullable(await this.supabase.from('pets').insert(toRow(pet)));
  }

  async updatePet(id: number, pet: PetInput): Promise<void> {
    unwrap(await this.supabase.from('pets').update(toRow(pet)).eq('id', id).select('id').single());
  }

  async deletePet(id: number): Promise<void> {
    unwrapNullable(await this.supabase.from('pets').delete().eq('id', id));
  }
}

function toRow(pet: PetInput) {
  return {
    name: pet.name.trim(),
    pet_type_id: pet.petTypeId,
    back_length_cm: pet.backLengthCm,
    chest_cm: pet.chestCm,
    neck_cm: pet.neckCm,
  };
}
