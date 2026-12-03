import { PickupInfo } from '@core/settings/store-settings';
import {
  OrderTrackingRow,
  isShareToken,
  statusNote,
  toTrackedOrder,
  trackedDelivery,
} from './order-tracking';

const row: OrderTrackingRow = {
  code: 'CP10006',
  status: 'confirmed',
  created_at: '2026-12-01T15:00:00Z',
  items_total: 310,
  pickup_fee: 2,
  delivery_method: 'pickup_point',
  shipping_paid_by_store: false,
  items: [
    { product_name: 'Abrigo Osito', quantity: 1 },
    { product_name: 'Vestido Floral', quantity: 2 },
  ],
};

const pickup: PickupInfo = { address: 'Calle 21 de Calacoto', hours: '15:00 a 19:00', notice: '' };

describe('isShareToken', () => {
  it('accepts a full link token and nothing else', () => {
    expect(isShareToken('5f0c2a4e-8d3b-4c7a-9e21-6b8f1d2c3a4b')).toBe(true);
    expect(isShareToken('5f0c2a4e-8d3b-4c7a-9e21')).toBe(false);
    expect(isShareToken('CP10006')).toBe(false);
  });
});

describe('toTrackedOrder', () => {
  it('lists the pieces with their quantity', () => {
    expect(toTrackedOrder(row).pieces).toEqual(['Abrigo Osito', '2 x Vestido Floral']);
  });

  it('skips pieces that do not have the expected shape', () => {
    const order = toTrackedOrder({ ...row, items: [{ product_name: 'Abrigo' }, 'x', null] });

    expect(order.pieces).toEqual([]);
    expect(toTrackedOrder({ ...row, items: null }).pieces).toEqual([]);
  });
});

describe('statusNote', () => {
  it('explains each status in one sentence', () => {
    expect(statusNote('pending_payment')).toBe('Estamos esperando tu pago.');
    expect(statusNote('ready_for_pickup')).toBe('Tu pedido está listo para recoger.');
    expect(statusNote('cancelled')).toBe(
      'Este pedido fue cancelado. Si tienes dudas, escríbenos por WhatsApp.',
    );
  });
});

describe('trackedDelivery', () => {
  it('gives the pickup point and the fee', () => {
    expect(trackedDelivery(toTrackedOrder(row), pickup)).toEqual({
      title: 'Recojo en La Paz',
      lines: [
        'Dirección: Calle 21 de Calacoto',
        'Horario: 15:00 a 19:00',
        'Pagas Bs 2 al recoger.',
      ],
    });
  });

  it('says bus parcel without the city', () => {
    const order = toTrackedOrder({ ...row, delivery_method: 'bus_parcel', status: 'shipped' });

    expect(trackedDelivery(order, pickup)?.lines[0]).toBe(
      'Enviamos tu pedido por flota. Te mandaremos la guía de envío por WhatsApp.',
    );
  });

  it('shows nothing once the order is delivered or cancelled', () => {
    expect(trackedDelivery(toTrackedOrder({ ...row, status: 'delivered' }), pickup)).toBeNull();
    expect(trackedDelivery(toTrackedOrder({ ...row, status: 'cancelled' }), pickup)).toBeNull();
  });
});
