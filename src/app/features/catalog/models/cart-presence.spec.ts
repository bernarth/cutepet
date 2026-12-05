import { addedMessage, cartAction, sizeChipLabel, unitsLeftText } from './cart-presence';
import { Variant } from './product';

function variant(id: number, sizeLabel: string): Variant {
  return {
    id,
    sizeId: id,
    sizeLabel,
    availableStock: 3,
    isReserved: false,
    measurements: { neck: 28, chest: 42, backLength: 32 },
  };
}

describe('cartAction', () => {
  it('offers the stepper for any size already in the cart', () => {
    const several = { ...variant(3, '3'), availableStock: 3 };
    const unique = { ...variant(4, '4'), availableStock: 1 };
    expect(cartAction(several, 0)).toBe('add');
    expect(cartAction(several, 2)).toBe('stepper');
    expect(cartAction(unique, 0)).toBe('add');
    expect(cartAction(unique, 1)).toBe('stepper');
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

  it('says when a size is all in the cart, and keeps "Última unidad" for a unique piece', () => {
    expect(unitsLeftText(2, 2)).toBe('No hay más unidades de esta talla');
    expect(unitsLeftText(1, 1)).toBe('Última unidad');
  });
});

describe('cart texts', () => {
  it('says what was added and reads the size chip with its count', () => {
    expect(addedMessage('3', 2)).toBe('Agregado: Talla 3 (2 en tu carrito)');
    expect(sizeChipLabel('3', 2)).toBe('Talla 3, 2 en tu carrito');
    expect(sizeChipLabel('3', 0)).toBe('Talla 3');
  });
});
