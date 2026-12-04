import { PickupPoint } from '@core/orders/pickup-point';
import { chosenPickupPoint, pickupFeeText, unitsText } from './delivery';

const point = (id: number, name: string, city: string, fee: number): PickupPoint => ({
  id,
  name,
  city,
  address: '',
  hours: '',
  notice: '',
  fee,
  mapsUrl: '',
  videoUrl: '',
});

const central = point(1, 'Paquetería Central', 'La Paz', 2);
const ceja = point(2, 'Paquetería Ceja', 'El Alto', 3);

describe('pickupFeeText', () => {
  it('gives the point fee and the free rule', () => {
    expect(pickupFeeText(3, 3)).toBe('Al recoger pagas Bs 3. Gratis desde 3 prendas.');
  });

  it('celebrates a free pickup', () => {
    expect(pickupFeeText(0, 3)).toBe('¡El recojo corre por nuestra cuenta!');
  });
});

describe('chosenPickupPoint', () => {
  it('keeps the chosen point while it is offered', () => {
    expect(chosenPickupPoint([central, ceja], 2)).toBe(ceja);
  });

  it('falls back to the first point when the choice is gone or missing', () => {
    expect(chosenPickupPoint([central, ceja], 9)).toBe(central);
    expect(chosenPickupPoint([central, ceja], null)).toBe(central);
    expect(chosenPickupPoint([], 1)).toBeNull();
  });
});

describe('unitsText', () => {
  it('uses singular for one piece', () => {
    expect(unitsText(1)).toBe('1 prenda');
    expect(unitsText(3)).toBe('3 prendas');
  });
});
