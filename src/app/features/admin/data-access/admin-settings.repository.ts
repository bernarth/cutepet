import { Service, inject } from '@angular/core';

import { toPickupPoint } from '@core/orders/pickup-point';
import { Tables, TablesInsert, TablesUpdate } from '@core/supabase/database.types';
import { storeImageUrl } from '@core/supabase/store-image-url';
import { SUPABASE } from '@core/supabase/supabase.client';
import { AppError, unwrap, unwrapNullable } from '@shared/data-access/supabase-result';
import { AdminPickupPoint, OPEN_ORDER_STATUSES } from '../models/pickup-point-form';

@Service()
export class AdminSettingsRepository {
  private readonly supabase = inject(SUPABASE);

  async getSettings(): Promise<Tables<'settings'>> {
    const [settings] = unwrap(await this.supabase.from('settings').select('*').limit(1));

    if (!settings) {
      throw new AppError('Faltan los ajustes de la tienda', 'NOT_FOUND');
    }

    return settings;
  }

  async updateSettings(update: TablesUpdate<'settings'>): Promise<void> {
    unwrapNullable(await this.supabase.from('settings').update(update).eq('id', true));
  }

  /**
   * @description Every point, active or not, with how many open orders use it
   */
  async listPickupPoints(): Promise<AdminPickupPoint[]> {
    const [points, orders] = await Promise.all([
      this.supabase.from('pickup_points').select('*').order('sort_order').order('name'),
      this.supabase
        .from('orders')
        .select('pickup_point_id')
        .in('status', OPEN_ORDER_STATUSES)
        .not('pickup_point_id', 'is', null),
    ]);
    const openOrders = new Map<number, number>();
    for (const { pickup_point_id: id } of unwrap(orders)) {
      if (id !== null) {
        openOrders.set(id, (openOrders.get(id) ?? 0) + 1);
      }
    }

    return unwrap(points).map((row) => ({
      ...toPickupPoint(row),
      sortOrder: row.sort_order,
      active: row.active,
      openOrders: openOrders.get(row.id) ?? 0,
    }));
  }

  /** Points are never deleted, only deactivated */
  async savePickupPoint(id: number | null, columns: TablesInsert<'pickup_points'>): Promise<void> {
    const pickupPoints = this.supabase.from('pickup_points');
    unwrapNullable(
      await (id === null
        ? pickupPoints.insert(columns)
        : pickupPoints.update(columns).eq('id', id)),
    );
  }

  async setPickupPointActive(id: number, active: boolean): Promise<void> {
    unwrapNullable(await this.supabase.from('pickup_points').update({ active }).eq('id', id));
  }

  /**
   * @description Stores the original file without re-encoding, so the bank app can still read the QR
   * @returns The storage path
   */
  async uploadQrImage(file: File): Promise<string> {
    const extension = file.type === 'image/png' ? 'png' : 'jpg';
    const path = `settings/qr-${crypto.randomUUID()}.${extension}`;

    unwrap(
      await this.supabase.storage
        .from('store-images')
        .upload(path, file, { contentType: file.type, cacheControl: '31536000' }),
    );

    return path;
  }

  async deleteImage(path: string): Promise<void> {
    unwrap(await this.supabase.storage.from('store-images').remove([path]));
  }

  imageUrl(path: string): string {
    return storeImageUrl(this.supabase, path);
  }
}
