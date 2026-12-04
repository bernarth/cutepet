import { Service, inject } from '@angular/core';

import { PICKUP_POINT_COLUMNS, PickupPoint, toPickupPoint } from '@core/orders/pickup-point';
import { SUPABASE } from '@core/supabase/supabase.client';
import { AppError, unwrap } from '@shared/data-access/supabase-result';
import {
  STORE_SETTINGS_COLUMNS,
  StoreSettings,
  storeDate,
  toStoreSettings,
} from './store-settings';

/**
 * @description The only reader of the public store settings and pickup points
 */
@Service()
export class SettingsRepository {
  private readonly supabase = inject(SUPABASE);

  async getStoreSettings(): Promise<StoreSettings> {
    const [row] = unwrap(
      await this.supabase.from('settings').select(STORE_SETTINGS_COLUMNS).limit(1),
    );

    if (!row) {
      throw new AppError('Faltan los ajustes de la tienda', 'NOT_FOUND');
    }

    return toStoreSettings(row, storeDate(new Date()));
  }

  /** Only active points reach the store, in the owner's order */
  async getPickupPoints(): Promise<PickupPoint[]> {
    const rows = unwrap(
      await this.supabase
        .from('pickup_points')
        .select(PICKUP_POINT_COLUMNS)
        .eq('active', true)
        .order('sort_order')
        .order('name'),
    );
    return rows.map(toPickupPoint);
  }
}
