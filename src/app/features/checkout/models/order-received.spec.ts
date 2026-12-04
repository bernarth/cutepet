import { OrderPickupPoint } from '@core/orders/pickup-point';

import { CheckoutOrder } from './checkout-order';
import { NEEDS_ATTENTION_MESSAGE, orderReceived } from './order-received';

const pickupPoint: OrderPickupPoint = {
  name: 'Paquetería Ceja',
  city: 'El Alto',
  address: 'Calle 21 de Calacoto',
  hours: '15:00 a 19:00',
  notice: 'Después de 1 semana se cobra un extra.',
};

const order = (changes: Partial<CheckoutOrder>): CheckoutOrder => ({
  id: 'order-1',
  code: 'CP10023',
  status: 'proof_uploaded',
  cancelReason: null,
  statusBeforeCancel: null,
  needsAttention: false,
  deliveryMethod: 'pickup_point',
  destinationCity: null,
  itemsTotal: 350,
  pickupFee: 2,
  shippingPaidByStore: false,
  customerPhone: '71234567',
  secondsLeft: null,
  shareToken: '5f0c2a4e-8d3b-4c7a-9e21-6b8f1d2c3a4b',
  pickupPoint,
  ...changes,
});

describe('orderReceived', () => {
  it('gives the pickup point saved on the order, its hours, the notice and the fee', () => {
    expect(orderReceived(order({}))).toEqual({
      message:
        'Recibimos tu comprobante 🐾 Te escribiremos por WhatsApp cuando confirmemos tu pago.',
      contact: 'Te escribiremos al 7123 4567 por WhatsApp.',
      delivery: {
        title: 'Recojo en El Alto · Paquetería Ceja',
        lines: [
          'Dirección: Calle 21 de Calacoto',
          'Horario: 15:00 a 19:00',
          'Después de 1 semana se cobra un extra.',
          'Pagas Bs 2 al recoger.',
        ],
      },
    });
  });

  it('leaves out empty pickup settings and says when pickup is free', () => {
    const empty = { ...pickupPoint, address: '', hours: '', notice: '' };
    const lines = orderReceived(order({ pickupFee: 0, pickupPoint: empty })).delivery?.lines;
    expect(lines).toEqual(['El recojo es gratis.']);
  });

  it('promises the shipping receipt for bus parcels and says who pays', () => {
    const parcel = order({
      deliveryMethod: 'bus_parcel',
      destinationCity: 'Cochabamba',
      pickupPoint: null,
    });

    expect(orderReceived(parcel).delivery?.lines).toEqual([
      'Enviamos tu pedido por encomienda a Cochabamba. Te mandaremos la guía de envío por WhatsApp.',
      'El envío lo pagas en la terminal al recoger tu encomienda.',
    ]);
    expect(orderReceived({ ...parcel, shippingPaidByStore: true }).delivery?.lines[1]).toBe(
      'El envío lo paga CutePet.',
    );
  });

  it('only says the owner will write when a piece was no longer free', () => {
    expect(orderReceived(order({ needsAttention: true }))).toEqual({
      message: NEEDS_ATTENTION_MESSAGE,
      contact: 'Te escribiremos al 7123 4567 por WhatsApp.',
      delivery: null,
    });
  });

  it('says the payment is confirmed once the order moved on', () => {
    expect(orderReceived(order({ status: 'confirmed' })).message).toBe(
      'Tu pago está confirmado 🐾 ¡Gracias por tu compra!',
    );
  });
});
