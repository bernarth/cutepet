import { PickupPoint } from '@core/orders/pickup-point';
import {
  busParcelPayerText,
  chosenPickupPoint,
  hasDeliveryCost,
  pickupOptionText,
  pickupRuleText,
  unitsText,
} from './delivery';

const point = (id: number, name: string, city: string, fee: number): PickupPoint => ({
  id,
  name,
  city,
  address: '',
  hours: '',
  notice: '',
  fee,
});

const central = point(1, 'Paquetería Central', 'La Paz', 2);
const ceja = point(2, 'Paquetería Ceja', 'El Alto', 3);

describe('pickupOptionText', () => {
  it('shows the city, the point and its fee', () => {
    expect(pickupOptionText(ceja, false)).toBe('El Alto · Paquetería Ceja · Bs 3');
  });

  it('says gratis once the cart reaches the threshold or the point has no fee', () => {
    expect(pickupOptionText(ceja, true)).toBe('El Alto · Paquetería Ceja · gratis');
    expect(pickupOptionText({ ...central, fee: 0 }, false)).toBe(
      'La Paz · Paquetería Central · gratis',
    );
  });
});

describe('pickupRuleText', () => {
  it('gives the free threshold, the same for every point', () => {
    expect(pickupRuleText(3, false)).toBe(
      'Pagas al recoger. Gratis desde 3 prendas en cualquier punto.',
    );
    expect(pickupRuleText(3, true)).toBe('Recojo gratis: tu pedido tiene 3 prendas o más.');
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

describe('hasDeliveryCost', () => {
  it('is true only when pickup has a fee', () => {
    expect(hasDeliveryCost('pickup_point', 2, false)).toBe(true);
    expect(hasDeliveryCost('pickup_point', 0, false)).toBe(false);
  });

  it('is true only when the customer pays the bus parcel', () => {
    expect(hasDeliveryCost('bus_parcel', 0, false)).toBe(true);
    expect(hasDeliveryCost('bus_parcel', 2, true)).toBe(false);
  });
});

describe('busParcelPayerText', () => {
  it('says who pays the bus parcel', () => {
    expect(busParcelPayerText(true)).toBe('lo paga CutePet');
    expect(busParcelPayerText(false)).toBe('lo pagas en la terminal');
  });
});
