import { PickupPoint } from '@core/orders/pickup-point';
import { formatPrice } from '@shared/pipes/price';

export function unitsText(units: number): string {
  return `${units} ${units === 1 ? 'prenda' : 'prendas'}`;
}

/**
 * @description The one line under the chosen point. The fee is already 0 once the cart reaches the free rule
 */
export function pickupFeeText(fee: number, freeFromUnits: number): string {
  return fee === 0
    ? '¡El recojo corre por nuestra cuenta!'
    : `Al recoger pagas ${formatPrice(fee)}. Gratis desde ${unitsText(freeFromUnits)}.`;
}

/**
 * @description The point the customer chose, or the first one when the choice is gone or was never made
 */
export function chosenPickupPoint(
  points: readonly PickupPoint[],
  chosenId: number | null,
): PickupPoint | null {
  return points.find((point) => point.id === chosenId) ?? points[0] ?? null;
}
