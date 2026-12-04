import { CartLine } from '@core/cart/cart-line';
import {
  SizeRanges,
  exactMeasurementsText,
  sizeRangesText,
} from '@core/catalog/measurements-summary';

export const RESERVED_NOTE =
  'Alguien está comprando esta prenda. Si no completa su compra, volverá a estar disponible en unos minutos.';

export interface CartPhoto {
  readonly url: string;
  readonly alt: string;
}

export const OWN_RESERVED_NOTE = 'Está reservada en tu pago pendiente.';

export interface ItemMeasurements {
  readonly neck: number | null;
  readonly chest: number | null;
  readonly backLength: number | null;
}

/**
 * @description Fresh data of a piece in the cart. The price is never taken from the stored cart
 */
export interface CartVariant {
  readonly id: number;
  readonly stock: number;
  readonly availableStock: number;
  readonly productName: string;
  readonly slug: string;
  readonly unitPrice: number;
  readonly photo: CartPhoto | null;
  readonly measurements: ItemMeasurements;
  readonly sizeRanges: SizeRanges;
}

export interface CartItem {
  readonly line: CartLine;
  readonly variant: CartVariant;
  readonly isReserved: boolean;
  /** Reserved by this customer's own pending order, not by someone else */
  readonly isReservedByYou: boolean;
}

export interface QuantityLimit {
  readonly variantId: number;
  readonly maxQuantity: number;
}

export interface CartReview {
  readonly soldIds: readonly number[];
  readonly limits: readonly QuantityLimit[];
  readonly notices: readonly string[];
}

/**
 * @description Compares the stored cart with the database. A piece that is no longer visible or has
 * no stock left was sold. A reserved piece stays in the cart. A quantity above what is left is lowered
 */
export function reviewCart(
  lines: readonly CartLine[],
  variants: ReadonlyMap<number, CartVariant>,
): CartReview {
  const sold = lines.filter((line) => (variants.get(line.variantId)?.stock ?? 0) <= 0);
  const limited = lines.flatMap((line) => {
    const available = variants.get(line.variantId)?.availableStock ?? 0;
    return available > 0 && available < line.quantity ? [{ line, available }] : [];
  });

  return {
    soldIds: sold.map((line) => line.variantId),
    limits: limited.map(({ line, available }) => ({
      variantId: line.variantId,
      maxQuantity: available,
    })),
    notices: [
      ...sold.map((line) => `Esta prenda ya fue vendida: ${pieceName(line)}`),
      ...limited.map(({ line, available }) => `${onlyLeftText(available)} de ${pieceName(line)}`),
    ],
  };
}

export function toCartItems(
  lines: readonly CartLine[],
  variants: ReadonlyMap<number, CartVariant>,
  ownPendingIds: ReadonlySet<number> = new Set(),
): CartItem[] {
  return lines.flatMap((line) => {
    const variant = variants.get(line.variantId);
    if (!variant || variant.stock <= 0) {
      return [];
    }
    const isReserved = variant.availableStock <= 0;
    return [
      {
        line,
        variant,
        isReserved,
        isReservedByYou: isReserved && ownPendingIds.has(line.variantId),
      },
    ];
  });
}

/**
 * @description Under a cart line that can change quantity, only when few units can still be added
 */
export function cartUnitsLeftText(item: CartItem): string | null {
  const left = item.variant.availableStock - item.line.quantity;
  if (left <= 0) {
    return 'No hay más unidades de esta talla';
  }
  return left <= 2 ? `Puedes agregar ${left} más` : null;
}

/**
 * @description The exact measurements of the piece, or the reference ranges of its size when it has none
 */
export function cartMeasurementsText({ measurements, sizeRanges }: CartVariant): string {
  const exact = exactMeasurementsText(measurements);
  return exact
    ? `Medidas de esta prenda: ${exact}`
    : `Medidas de referencia: ${sizeRangesText(sizeRanges)}`;
}

/** A size with more than one free unit gets the − / + stepper. Unique pieces are only removed */
export function canChangeQuantity(item: CartItem): boolean {
  return !item.isReserved && item.variant.availableStock > 1;
}

function onlyLeftText(available: number): string {
  return available === 1 ? 'Solo queda 1' : `Solo quedan ${available}`;
}

function pieceName(line: CartLine): string {
  return `${line.productName} (Talla ${line.sizeLabel})`;
}
