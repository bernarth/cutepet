import { DeliveryMethod } from '@core/orders/customer-details';
import { formatPrice } from '@shared/pipes/price';
import { OrderPickupPoint, pickupPointTitle } from './pickup-point';

export interface DeliveryDetails {
  readonly title: string;
  readonly lines: readonly string[];
}

export interface OrderDelivery {
  readonly deliveryMethod: DeliveryMethod;
  /** Null leaves the city out, as the order link does */
  readonly destinationCity: string | null;
  readonly pickupFee: number;
  readonly shippingPaidByStore: boolean;
  /** The order's own copy of the point. Null for bus parcel orders */
  readonly pickupPoint: OrderPickupPoint | null;
}

/**
 * @description How the customer gets the order. Shared by the confirmation and the order link
 */
export function deliveryDetails(order: OrderDelivery): DeliveryDetails {
  if (order.deliveryMethod === 'bus_parcel') {
    const destination = order.destinationCity ? ` a ${order.destinationCity}` : '';
    return {
      title: 'Envío por encomienda',
      lines: [
        `Enviamos tu pedido por encomienda${destination}. Te mandaremos la guía de envío por WhatsApp.`,
        order.shippingPaidByStore
          ? 'El envío lo paga CutePet.'
          : 'El envío lo pagas en la terminal al recoger tu encomienda.',
      ],
    };
  }

  return pickupDetails(order);
}

function pickupDetails(order: OrderDelivery): DeliveryDetails {
  const fee =
    order.pickupFee > 0
      ? `Pagas ${formatPrice(order.pickupFee)} al recoger.`
      : 'El recojo es gratis.';
  const point = order.pickupPoint;
  return {
    title: point ? `Recojo en ${pickupPointTitle(point)}` : 'Recojo en paquetería',
    lines: [
      point?.address && `Dirección: ${point.address}`,
      point?.hours && `Horario: ${point.hours}`,
      point?.notice,
      fee,
    ].filter((line): line is string => Boolean(line)),
  };
}
