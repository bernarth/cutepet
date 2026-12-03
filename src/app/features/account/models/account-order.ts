import { OrderStatus } from '@core/orders/order-status';

export interface OrderPieceRow {
  readonly product_name: string;
  readonly quantity: number;
}

export interface AccountOrderRow {
  readonly code: string;
  readonly status: OrderStatus;
  readonly cancel_reason: string | null;
  readonly items_total: number;
  readonly created_at: string;
  readonly share_token: string;
  readonly order_items: readonly OrderPieceRow[];
}

export interface AccountOrder {
  readonly code: string;
  readonly status: OrderStatus;
  readonly itemsTotal: number;
  readonly createdAt: string;
  readonly shareToken: string;
  readonly pieces: readonly string[];
  /** What the payment screen still lets the customer do. Null when nothing is left to pay there */
  readonly paymentLabel: string | null;
}

export function toAccountOrder(row: AccountOrderRow): AccountOrder {
  return {
    code: row.code,
    status: row.status,
    itemsTotal: Number(row.items_total),
    createdAt: row.created_at,
    shareToken: row.share_token,
    pieces: row.order_items.map(orderPiece),
    paymentLabel: paymentLabel(row),
  };
}

/** "2 x Vestido Floral", or the name alone for one unit */
export function orderPiece({ product_name, quantity }: OrderPieceRow): string {
  return quantity > 1 ? `${quantity} x ${product_name}` : product_name;
}

function paymentLabel({ status, cancel_reason }: AccountOrderRow): string | null {
  if (status === 'pending_payment') {
    return 'Continuar pago';
  }
  return status === 'cancelled' && cancel_reason === 'reservation_expired'
    ? 'Ya pagué, subir comprobante'
    : null;
}
