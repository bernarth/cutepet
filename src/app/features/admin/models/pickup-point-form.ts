import {
  SchemaPath,
  max,
  maxLength,
  min,
  pattern,
  required,
  schema,
  validate,
} from '@angular/forms/signals';

import { PickupPoint, pickupPointTitle } from '@core/orders/pickup-point';
import { OrderStatus } from '@core/orders/order-status';
import { TablesInsert } from '@core/supabase/database.types';
import { maxDecimals, requiredText } from '@shared/forms/form-rules';
import { formatPrice } from '@shared/pipes/price';
import { CatalogListRow } from '../ui/catalog-list';

/** Orders that may still send someone to the point */
export const OPEN_ORDER_STATUSES: readonly OrderStatus[] = [
  'pending_payment',
  'proof_uploaded',
  'confirmed',
  'ready_for_pickup',
];

export interface AdminPickupPoint extends PickupPoint {
  readonly sortOrder: number;
  readonly active: boolean;
  readonly openOrders: number;
}

export interface PickupPointFormModel {
  name: string;
  city: string;
  address: string;
  hours: string;
  notice: string;
  fee: number | null;
  sortOrder: number | null;
  mapsUrl: string;
  videoUrl: string;
}

/** Same limits as the pickup_points table */
export const pickupPointFormSchema = schema<PickupPointFormModel>((path) => {
  requiredText(path.name, 'Escribe el nombre');
  maxLength(path.name, 60, { message: 'Máximo 60 caracteres' });
  requiredText(path.city, 'Escribe la ciudad');
  maxLength(path.city, 40, { message: 'Máximo 40 caracteres' });
  for (const field of [path.name, path.city]) {
    validate(field, ({ value }) =>
      value().trim().length === 1 ? { kind: 'minLength', message: 'Mínimo 2 letras' } : undefined,
    );
  }
  requiredText(path.address, 'Escribe la dirección');
  maxLength(path.address, 300, { message: 'Máximo 300 caracteres' });
  maxLength(path.hours, 200, { message: 'Máximo 200 caracteres' });
  maxLength(path.notice, 300, { message: 'Máximo 300 caracteres' });
  required(path.fee, { message: 'Escribe el costo' });
  min(path.fee, 0, { message: 'No puede ser negativo' });
  max(path.fee, 100, { message: 'Máximo Bs 100' });
  maxDecimals(path.fee, 2);
  required(path.sortOrder, { message: 'Escribe el orden' });
  min(path.sortOrder, 0, { message: 'No puede ser negativo' });
  maxDecimals(path.sortOrder, 0);
  optionalHttpsLink(path.mapsUrl);
  optionalHttpsLink(path.videoUrl);
});

/** Same rule as the table: empty, or one https link with no spaces */
function optionalHttpsLink(path: SchemaPath<string>): void {
  maxLength(path, 500, { message: 'Máximo 500 caracteres' });
  pattern(path, /^\s*(https:\/\/\S+)?\s*$/, {
    message: 'Pega el enlace completo, que empiece con https://',
  });
}

export function pickupPointFormFrom(
  point: AdminPickupPoint | null,
  nextSortOrder: number,
): PickupPointFormModel {
  return point
    ? {
        name: point.name,
        city: point.city,
        address: point.address,
        hours: point.hours,
        notice: point.notice,
        fee: point.fee,
        sortOrder: point.sortOrder,
        mapsUrl: point.mapsUrl,
        videoUrl: point.videoUrl,
      }
    : {
        name: '',
        city: '',
        address: '',
        hours: '',
        notice: '',
        fee: null,
        sortOrder: nextSortOrder,
        mapsUrl: '',
        videoUrl: '',
      };
}

export function toPickupPointColumns(model: PickupPointFormModel): TablesInsert<'pickup_points'> {
  return {
    name: model.name.trim(),
    city: model.city.trim(),
    address: model.address.trim(),
    hours: model.hours.trim(),
    notice: model.notice.trim(),
    fee: model.fee ?? 0,
    sort_order: model.sortOrder ?? 0,
    maps_url: model.mapsUrl.trim(),
    video_url: model.videoUrl.trim(),
  };
}

export function toPickupPointRow(point: AdminPickupPoint): CatalogListRow {
  return {
    id: point.id,
    title: pickupPointTitle(point),
    detail: [`${formatPrice(point.fee)} al recoger`, `Orden ${point.sortOrder}`, point.address]
      .filter(Boolean)
      .join(' · '),
    active: point.active,
  };
}

/**
 * @description Deactivating never changes orders that already use the point, so it only warns
 */
export function deactivationMessage(openOrders: number): string {
  const orders =
    openOrders === 0
      ? 'Ningún pedido abierto usa este punto.'
      : `${openOrders} ${openOrders === 1 ? 'pedido abierto usa' : 'pedidos abiertos usan'} este punto. Se les seguirá mostrando esta dirección.`;
  return `${orders} Los clientes ya no podrán elegirlo.`;
}

/** Shown when the store offers no pickup point at all */
export function noActivePointsWarning(points: readonly AdminPickupPoint[]): string | null {
  return points.some((point) => point.active)
    ? null
    : 'No hay puntos activos: los clientes solo verán el envío por encomienda.';
}
