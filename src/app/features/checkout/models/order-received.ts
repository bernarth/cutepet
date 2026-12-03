import { whatsappContactText } from '@core/orders/customer-details';
import { DeliveryDetails, deliveryDetails } from '@core/orders/delivery-details';
import { PickupInfo } from '@core/settings/store-settings';

import { CheckoutOrder } from './checkout-order';

export const NEEDS_ATTENTION_MESSAGE =
  'Recibimos tu comprobante 🐾. Una de las prendas ya no estaba disponible, así que te escribiremos por WhatsApp para resolverlo.';

export interface OrderReceived {
  readonly message: string;
  /** The phone the owner will write to, so a typo is easy to notice */
  readonly contact: string | null;
  /** Null when the order needs the owner first, so no delivery promise is made yet */
  readonly delivery: DeliveryDetails | null;
}

/**
 * @description What the customer reads once the proof is uploaded or the order moved on
 */
export function orderReceived(order: CheckoutOrder, pickup: PickupInfo): OrderReceived {
  if (order.needsAttention) {
    return { message: NEEDS_ATTENTION_MESSAGE, contact: contactText(order), delivery: null };
  }

  const message =
    order.status === 'proof_uploaded'
      ? 'Recibimos tu comprobante 🐾 Te escribiremos por WhatsApp cuando confirmemos tu pago.'
      : 'Tu pago está confirmado 🐾 ¡Gracias por tu compra!';

  return { message, contact: contactText(order), delivery: deliveryDetails(order, pickup) };
}

function contactText(order: CheckoutOrder): string | null {
  return whatsappContactText(order.customerPhone);
}
