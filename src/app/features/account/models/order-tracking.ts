import { DeliveryDetails, deliveryDetails } from '@core/orders/delivery-details';
import { DeliveryMethod } from '@core/orders/customer-details';
import { OrderStatus } from '@core/orders/order-status';
import { OrderPickupPoint, OrderPickupRow, toOrderPickupPoint } from '@core/orders/pickup-point';
import { OrderPieceRow, orderPiece } from './account-order';

/**
 * @description Row of `order_by_share_token`. Items come as JSON, so they are checked before use
 */
export interface OrderTrackingRow extends OrderPickupRow {
  readonly code: string;
  readonly status: OrderStatus;
  readonly created_at: string;
  readonly items_total: number;
  readonly pickup_fee: number;
  readonly delivery_method: DeliveryMethod;
  readonly shipping_paid_by_store: boolean;
  readonly items: unknown;
}

/** What anyone with the link sees. Never the name, phone, city, proof or cancel reason */
export interface TrackedOrder {
  readonly code: string;
  readonly status: OrderStatus;
  readonly createdAt: string;
  readonly itemsTotal: number;
  readonly pieces: readonly string[];
  readonly pickupFee: number;
  readonly deliveryMethod: DeliveryMethod;
  readonly shippingPaidByStore: boolean;
  readonly pickupPoint: OrderPickupPoint | null;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A link cut short when pasted is answered as not found, without asking the database */
export function isShareToken(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function toTrackedOrder(row: OrderTrackingRow): TrackedOrder {
  return {
    code: row.code,
    status: row.status,
    createdAt: row.created_at,
    itemsTotal: Number(row.items_total),
    pieces: pieceRows(row.items).map(orderPiece),
    pickupFee: Number(row.pickup_fee),
    deliveryMethod: row.delivery_method,
    shippingPaidByStore: row.shipping_paid_by_store,
    pickupPoint: toOrderPickupPoint(row),
  };
}

const STATUS_NOTES: Readonly<Record<OrderStatus, string>> = {
  pending_payment: 'Estamos esperando tu pago.',
  proof_uploaded:
    'Recibimos tu comprobante. Te escribiremos por WhatsApp cuando confirmemos tu pago.',
  confirmed: 'Tu pago está confirmado. Estamos preparando tu pedido.',
  ready_for_pickup: 'Tu pedido está listo para recoger.',
  shipped: 'Tu pedido ya salió por encomienda. Te mandamos la guía de envío por WhatsApp.',
  delivered: 'Tu pedido fue entregado. ¡Gracias por tu compra! 🐾',
  cancelled: 'Este pedido fue cancelado. Si tienes dudas, escríbenos por WhatsApp.',
};

/** One sentence under the status badge */
export function statusNote(status: OrderStatus): string {
  return STATUS_NOTES[status];
}

/**
 * @description Pickup point or bus parcel, without the city. Null once there is nothing left to collect
 */
export function trackedDelivery(order: TrackedOrder): DeliveryDetails | null {
  return order.status === 'cancelled' || order.status === 'delivered'
    ? null
    : deliveryDetails({ ...order, destinationCity: null });
}

function pieceRows(items: unknown): OrderPieceRow[] {
  return Array.isArray(items) ? items.filter(isPieceRow) : [];
}

function isPieceRow(item: unknown): item is OrderPieceRow {
  return (
    typeof item === 'object' &&
    item !== null &&
    'product_name' in item &&
    typeof item.product_name === 'string' &&
    'quantity' in item &&
    typeof item.quantity === 'number'
  );
}
