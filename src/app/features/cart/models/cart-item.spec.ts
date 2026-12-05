import { CartLine } from '@core/cart/cart-line';

import {
  CartVariant,
  canChangeQuantity,
  cartMeasurementsText,
  cartUnitsLeftText,
  reviewCart,
  toCartItems,
} from './cart-item';

function line(variantId: number, quantity = 1): CartLine {
  return { variantId, quantity, productName: `Prenda ${variantId}`, sizeLabel: '1' };
}

function variant(id: number, stock: number, availableStock: number): CartVariant {
  return {
    id,
    stock,
    availableStock,
    productName: `Prenda ${id}`,
    slug: `prenda-${id}`,
    unitPrice: 100,
    photo: null,
    measurements: { neck: null, chest: null, backLength: null },
    sizeRanges: {
      neck: { min: 24, max: 26 },
      chest: { min: 35, max: 39 },
      backLength: { min: 25, max: 29 },
    },
  };
}

const variants = new Map([
  [1, variant(1, 1, 1)],
  [2, variant(2, 1, 0)],
  [3, variant(3, 0, 0)],
  [5, variant(5, 3, 2)],
]);

describe('reviewCart', () => {
  it('treats a missing piece or one with no stock as sold', () => {
    const review = reviewCart([line(1), line(3), line(4)], variants);
    expect(review.soldIds).toEqual([3, 4]);
    expect(review.notices).toEqual([
      'Esta prenda ya fue vendida: Prenda 3 (Talla 1)',
      'Esta prenda ya fue vendida: Prenda 4 (Talla 1)',
    ]);
  });

  it('keeps reserved pieces without a notice', () => {
    expect(reviewCart([line(2)], variants)).toEqual({ soldIds: [], limits: [], notices: [] });
  });

  it('lowers a quantity above the units left', () => {
    const review = reviewCart([line(5, 3)], variants);
    expect(review.limits).toEqual([{ variantId: 5, maxQuantity: 2 }]);
    expect(review.notices).toEqual(['Solo quedan 2 de Prenda 5 (Talla 1)']);
  });

  it('says "Solo queda 1" for one unit', () => {
    const review = reviewCart([line(6, 2)], new Map([[6, variant(6, 1, 1)]]));
    expect(review.notices).toEqual(['Solo queda 1 de Prenda 6 (Talla 1)']);
  });
});

describe('toCartItems', () => {
  it('drops sold pieces and marks reserved ones', () => {
    const items = toCartItems([line(1), line(2), line(3)], variants);
    expect(items.map((item) => [item.line.variantId, item.isReserved])).toEqual([
      [1, false],
      [2, true],
    ]);
  });

  it('tells pieces held by the customer own pending order from pieces held by someone else', () => {
    const items = toCartItems([line(1), line(2)], variants, new Set([1, 2]));
    expect(items.map((item) => [item.line.variantId, item.isReservedByYou])).toEqual([
      [1, false],
      [2, true],
    ]);
  });
});

describe('quantity of a cart line', () => {
  const itemOf = (quantity: number, availableStock: number) =>
    toCartItems([line(7, quantity)], new Map([[7, variant(7, 5, availableStock)]]))[0];

  it('counts what can still be added, down to the cap', () => {
    expect(cartUnitsLeftText(itemOf(1, 4))).toBeNull();
    expect(cartUnitsLeftText(itemOf(2, 4))).toBe('Puedes agregar 2 más');
    expect(cartUnitsLeftText(itemOf(3, 4))).toBe('Puedes agregar 1 más');
    expect(cartUnitsLeftText(itemOf(4, 4))).toBe('No hay más unidades de esta talla');
  });

  it('offers the stepper only for sizes with more than one free unit', () => {
    expect(canChangeQuantity(itemOf(1, 2))).toBe(true);
    expect(canChangeQuantity(itemOf(1, 1))).toBe(false);
    expect(canChangeQuantity(itemOf(1, 0))).toBe(false);
  });
});

describe('cartMeasurementsText', () => {
  it('shows the exact measurements of the piece', () => {
    const piece = {
      ...variant(1, 1, 1),
      measurements: { neck: 25, chest: 38.5, backLength: null },
    };
    expect(cartMeasurementsText(piece)).toBe(
      'Medidas de esta prenda: cuello 25\u00a0cm, pecho 38,5\u00a0cm',
    );
  });

  it('falls back to the size ranges when the piece has no exact measurement', () => {
    expect(cartMeasurementsText(variant(1, 1, 1))).toBe(
      'Medidas de referencia: cuello 24 a 26\u00a0cm, pecho 35 a 39\u00a0cm, largo 25 a 29\u00a0cm',
    );
  });
});
