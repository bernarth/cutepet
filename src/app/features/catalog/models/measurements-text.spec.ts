import { measurementsText } from './measurements-text';
import { Variant } from './product';

const variant: Variant = {
  id: 1,
  sizeId: 1,
  sizeLabel: '2',
  availableStock: 1,
  isReserved: false,
  measurements: { neck: 25, chest: 38.5, backLength: 27 },
};

describe('measurementsText', () => {
  it('lists neck, chest and back length in that order, with a decimal comma', () => {
    expect(measurementsText(variant)).toBe(
      'Talla 2 · Medidas de esta prenda: cuello 25\u00a0cm, pecho 38,5\u00a0cm, largo 27\u00a0cm',
    );
  });
});
