import { Pet } from '@core/pets/pet';
import { AppError } from '@shared/data-access/supabase-result';
import { petErrorMessage, petFormFrom, petMeasurementsText, toPetInput } from './pet-form';

const luna: Pet = {
  id: 1,
  name: 'Luna',
  petTypeId: 2,
  petTypeName: 'Gato',
  measurements: { backLength: 32, chest: 42.5 },
};

describe('petFormFrom', () => {
  it('starts empty for a new pet', () => {
    expect(petFormFrom(null)).toEqual({
      name: '',
      petTypeId: null,
      backLength: '',
      chest: '',
      neck: '',
    });
  });

  it('writes saved measurements with a decimal comma', () => {
    expect(petFormFrom(luna)).toEqual({
      name: 'Luna',
      petTypeId: 2,
      backLength: '32',
      chest: '42,5',
      neck: '',
    });
  });
});

describe('toPetInput', () => {
  it('trims the name and leaves empty measurements as null', () => {
    expect(
      toPetInput({ name: ' Toby ', petTypeId: 1, backLength: '30,5', chest: '', neck: '28' }),
    ).toEqual({ name: 'Toby', petTypeId: 1, backLengthCm: 30.5, chestCm: null, neckCm: 28 });
  });
});

describe('petMeasurementsText', () => {
  it('starts with the back length and skips what is missing', () => {
    expect(petMeasurementsText(luna)).toBe('Largo 32\u00a0cm · pecho 42,5\u00a0cm');
  });
});

describe('petErrorMessage', () => {
  it('explains the limit of 10 pets', () => {
    expect(petErrorMessage(new AppError('PET_LIMIT_REACHED', 'P0001'))).toBe(
      'Ya tienes 10 mascotas guardadas. Borra una para agregar otra.',
    );
    expect(petErrorMessage(new Error('offline'))).toBe(
      'No pudimos guardar. Revisa tu conexión e inténtalo de nuevo.',
    );
  });
});
