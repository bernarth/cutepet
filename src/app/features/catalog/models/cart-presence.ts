import { Variant } from './product';

/**
 * - add: the size can be added
 * - stepper: the size is already in the cart, so its quantity changes or it is removed here
 * - unavailable: someone else is paying for it
 */
export type CartAction = 'add' | 'stepper' | 'unavailable';

export function cartAction(variant: Variant | null, inCart: number): CartAction {
  if (!variant || variant.isReserved) {
    return 'unavailable';
  }
  return inCart === 0 ? 'add' : 'stepper';
}

/**
 * @description "Quedan 2" or "Última unidad" for the units that can still be added. A unique piece
 * already in the cart keeps saying "Última unidad"
 */
export function unitsLeftText(availableStock: number, inCart: number): string | null {
  const left = availableStock - inCart;
  if (left <= 0) {
    return availableStock > 1 ? 'No hay más unidades de esta talla' : 'Última unidad';
  }
  return left === 1 ? 'Última unidad' : `Quedan ${left}`;
}

export function addedMessage(sizeLabel: string, inCart: number): string {
  return `Agregado: Talla ${sizeLabel} (${inCart} en tu carrito)`;
}

export function sizeChipLabel(sizeLabel: string, inCart: number): string {
  return inCart > 0 ? `Talla ${sizeLabel}, ${inCart} en tu carrito` : `Talla ${sizeLabel}`;
}
