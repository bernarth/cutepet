import { Tables } from '@core/supabase/database.types';

/** A parcel office where the customer collects the order and pays a small fee */
export interface PickupPoint {
  readonly id: number;
  readonly name: string;
  readonly city: string;
  readonly address: string;
  readonly hours: string;
  readonly notice: string;
  readonly fee: number;
}

/** The copy of the point an order keeps, so later edits never change it */
export type OrderPickupPoint = Omit<PickupPoint, 'id' | 'fee'>;

export const PICKUP_POINT_COLUMNS = 'id, name, city, address, hours, notice, fee' as const;

export type PickupPointRow = Pick<
  Tables<'pickup_points'>,
  'id' | 'name' | 'city' | 'address' | 'hours' | 'notice' | 'fee'
>;

/** The pickup columns of an order. All of them are null for bus parcel orders */
export interface OrderPickupRow {
  readonly pickup_name: string | null;
  readonly pickup_city: string | null;
  readonly pickup_address: string | null;
  readonly pickup_hours: string | null;
  readonly pickup_notice: string | null;
}

export function toPickupPoint(row: PickupPointRow): PickupPoint {
  return { ...row, fee: Number(row.fee) };
}

export function toOrderPickupPoint(row: OrderPickupRow): OrderPickupPoint | null {
  if (row.pickup_name === null || row.pickup_city === null) {
    return null;
  }
  return {
    name: row.pickup_name,
    city: row.pickup_city,
    address: row.pickup_address ?? '',
    hours: row.pickup_hours ?? '',
    notice: row.pickup_notice ?? '',
  };
}

/** "El Alto · Paquetería Ceja" */
export function pickupPointTitle(point: Pick<PickupPoint, 'city' | 'name'>): string {
  return `${point.city} · ${point.name}`;
}
