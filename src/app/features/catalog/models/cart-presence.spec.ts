import { CartLine } from '@core/cart/cart-line';
import {
  addedMessage,
  cartAction,
  inCartText,
  sizeChipLabel,
  unitsLeftText,
} from './cart-presence';
import { Variant } from './product';

function variant(id: number, sizeLabel: string): Variant {
  return {
    id,
    sizeId: id,
    sizeLabel,
    availableStock: 3,
    isReserved: false,
    exactMeasurements: null,
    toleranceCm: null,
  };
}

const line = (variantId: number, quantity: number): CartLine => ({
  variantId,
  quantity,
  productName: 'Abrigo',
  sizeLabel: String(variantId),
});

describe('cartAction', () => {
  it('offers the stepper only for a size with several units already in the cart', () => {
    const several = { ...variant(3, '3'), availableStock: 3 };
    const unique = { ...variant(4, '4'), availableStock: 1 };
    expect(cartAction(several, 0)).toBe('add');
    expect(cartAction(several, 2)).toBe('stepper');
    expect(cartAction(unique, 1)).toBe('in_cart');
    expect(cartAction({ ...unique, isReserved: true }, 0)).toBe('unavailable');
    expect(cartAction(null, 0)).toBe('unavailable');
  });
});

describe('unitsLeftText', () => {
  it('counts only what can still be added', () => {
    expect(unitsLeftText(7, 0)).toBe('Quedan 7');
    expect(unitsLeftText(5, 2)).toBe('Quedan 3');
    expect(unitsLeftText(3, 2)).toBe('Última unidad');
    expect(unitsLeftText(1, 0)).toBe('Última unidad');
  });

  it('says when a size is all in the cart, but not for a unique piece', () => {
    expect(unitsLeftText(2, 2)).toBe('No hay más unidades de esta talla');
    expect(unitsLeftText(1, 1)).toBeNull();
  });
});

describe('inCartText', () => {
  it('lists the sizes of this product in the cart, in size order', () => {
    const variants = [variant(2, '2'), variant(3, '3'), variant(4, '4')];
    expect(inCartText([line(3, 2), line(9, 1), line(2, 1)], variants)).toBe(
      'En tu carrito: Talla 2 × 1 · Talla 3 × 2',
    );
    expect(inCartText([line(9, 1)], variants)).toBeNull();
  });
});

describe('cart texts', () => {
  it('says what was added and reads the size chip with its count', () => {
    expect(addedMessage('3', 2)).toBe('Agregado: Talla 3 (2 en tu carrito)');
    expect(sizeChipLabel('3', 2)).toBe('Talla 3, 2 en tu carrito');
    expect(sizeChipLabel('3', 0)).toBe('Talla 3');
  });
});
