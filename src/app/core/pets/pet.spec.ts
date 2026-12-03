import { PetRow, toPet } from './pet';

const row: PetRow = {
  id: 1,
  name: 'Luna',
  pet_type_id: 2,
  back_length_cm: 32,
  chest_cm: 42.5,
  neck_cm: null,
  pet_types: { name: 'Gato' },
};

describe('toPet', () => {
  it('keeps only the measurements that were saved', () => {
    expect(toPet(row)).toEqual({
      id: 1,
      name: 'Luna',
      petTypeId: 2,
      petTypeName: 'Gato',
      measurements: { backLength: 32, chest: 42.5 },
    });
  });
});
