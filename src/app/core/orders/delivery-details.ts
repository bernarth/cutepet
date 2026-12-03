import { DeliveryMethod } from '@core/orders/customer-details';
import { PickupInfo } from '@core/settings/store-settings';
import { formatPrice } from '@shared/pipes/price';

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
}

/**
 * @description How the customer gets the order. Shared by the confirmation and the order link
 */
export function deliveryDetails(order: OrderDelivery, pickup: PickupInfo): DeliveryDetails {
  if (order.deliveryMethod === 'bus_parcel') {
    const destination = order.destinationCity ? ` a ${order.destinationCity}` : '';
    return {
      title: 'Envío por flota',
      lines: [
        `Enviamos tu pedido por flota${destination}. Te mandaremos la guía de envío por WhatsApp.`,
        order.shippingPaidByStore
          ? 'El envío lo paga CutePet.'
          : 'El envío lo pagas en la terminal al recoger tu encomienda.',
      ],
    };
  }

  const fee =
    order.pickupFee > 0
      ? `Pagas ${formatPrice(order.pickupFee)} al recoger.`
      : 'El recojo es gratis.';
  return {
    title: 'Recojo en La Paz',
    lines: [
      pickup.address && `Dirección: ${pickup.address}`,
      pickup.hours && `Horario: ${pickup.hours}`,
      pickup.notice,
      fee,
    ].filter(Boolean),
  };
}
