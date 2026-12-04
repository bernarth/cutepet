import { DeliveryMethod } from '@core/orders/customer-details';
import { PickupPoint, pickupPointTitle } from '@core/orders/pickup-point';
import { formatPrice } from '@shared/pipes/price';

export function unitsText(units: number): string {
  return `${units} ${units === 1 ? 'prenda' : 'prendas'}`;
}

/**
 * @description "El Alto · Paquetería Ceja · Bs 3", or "· gratis" once the cart reaches the free threshold
 */
export function pickupOptionText(point: PickupPoint, isFree: boolean): string {
  const fee = isFree || point.fee === 0 ? 'gratis' : formatPrice(point.fee);
  return `${pickupPointTitle(point)} · ${fee}`;
}

/**
 * @description The rule is the same at every point, so it is shown once under the points
 */
export function pickupRuleText(freeFromUnits: number, isFree: boolean): string {
  return isFree
    ? `Recojo gratis: tu pedido tiene ${unitsText(freeFromUnits)} o más.`
    : `Pagas al recoger. Gratis desde ${unitsText(freeFromUnits)} en cualquier punto.`;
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

/**
 * @description Same wording in the cart summary and the QR checkout form
 */
export function busParcelPayerText(paidByStore: boolean): string {
  return paidByStore ? 'lo paga CutePet' : 'lo pagas en la terminal';
}

/**
 * @description The total never includes delivery, so the note matters only when the customer pays something
 */
export function hasDeliveryCost(
  delivery: DeliveryMethod,
  pickupFee: number,
  shippingPaidByStore: boolean,
): boolean {
  return delivery === 'pickup_point' ? pickupFee > 0 : !shippingPaidByStore;
}
