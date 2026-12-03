import { TestBed } from '@angular/core/testing';

import { SUPABASE } from '@core/supabase/supabase.client';
import { PetInput } from './pet';
import { PetRepository } from './pet.repository';

const toby: PetInput = {
  name: ' Toby ',
  petTypeId: 1,
  backLengthCm: 45,
  chestCm: null,
  neckCm: null,
};

const NO_ROWS = { data: null, error: null };

function setup(table: object) {
  TestBed.configureTestingModule({
    providers: [{ provide: SUPABASE, useValue: { from: vi.fn(() => table) } }],
  });
  return TestBed.inject(PetRepository);
}

describe('PetRepository', () => {
  it('adds and deletes without asking for the row back', async () => {
    const insert = vi.fn().mockResolvedValue(NO_ROWS);
    const eq = vi.fn().mockResolvedValue(NO_ROWS);
    const repository = setup({ insert, delete: () => ({ eq }) });

    await expect(repository.addPet(toby)).resolves.toBeUndefined();
    await expect(repository.deletePet(7)).resolves.toBeUndefined();
    expect(insert).toHaveBeenCalledWith({
      name: 'Toby',
      pet_type_id: 1,
      back_length_cm: 45,
      chest_cm: null,
      neck_cm: null,
    });
    expect(eq).toHaveBeenCalledWith('id', 7);
  });

  it('fails an update that changed no pet', async () => {
    const single = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'no rows', code: 'PGRST116' },
    });
    const repository = setup({
      update: () => ({ eq: () => ({ select: () => ({ single }) }) }),
    });

    await expect(repository.updatePet(7, toby)).rejects.toThrow('no rows');
  });
});
