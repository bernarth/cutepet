import { CartLine, quantityInCart } from '@core/cart/cart-line';
import { Variant } from './product';

/**
 * - add: the size can be added
 * - stepper: a size with several units is already in the cart, so its quantity changes here
 * - in_cart: a unique piece is already in the cart
 * - unavailable: someone else is paying for it
 */
export type CartAction = 'add' | 'stepper' | 'in_cart' | 'unavailable';

export function cartAction(variant: Variant | null, inCart: number): CartAction {
  if (!variant || variant.isReserved) {
    return 'unavailable';
  }
  if (inCart === 0) {
    return 'add';
  }
  return variant.availableStock > 1 ? 'stepper' : 'in_cart';
}

/**
 * @description "Quedan 2" or "Última unidad" for the units that can still be added. A unique piece
 * already in the cart says nothing, its button already does
 */
export function unitsLeftText(availableStock: number, inCart: number): string | null {
  const left = availableStock - inCart;
  if (left <= 0) {
    return availableStock > 1 ? 'No hay más unidades de esta talla' : null;
  }
  return left === 1 ? 'Última unidad' : `Quedan ${left}`;
}

/**
 * @description "En tu carrito: Talla 2 × 1 · Talla 3 × 2" for the sizes of this product, or null
 */
export function inCartText(
  lines: readonly CartLine[],
  variants: readonly Variant[],
): string | null {
  const parts = variants.flatMap((variant) => {
    const quantity = quantityInCart(lines, variant.id);
    return quantity > 0 ? [`Talla ${variant.sizeLabel} × ${quantity}`] : [];
  });
  return parts.length ? `En tu carrito: ${parts.join(' · ')}` : null;
}

export function addedMessage(sizeLabel: string, inCart: number): string {
  return `Agregado: Talla ${sizeLabel} (${inCart} en tu carrito)`;
}

export function sizeChipLabel(sizeLabel: string, inCart: number): string {
  return inCart > 0 ? `Talla ${sizeLabel}, ${inCart} en tu carrito` : `Talla ${sizeLabel}`;
}
