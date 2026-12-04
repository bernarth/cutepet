import { Service, computed, inject, resource, signal } from '@angular/core';

import { SettingsRepository } from '@core/settings/settings.repository';
import { normalizeText } from '../models/admin-product.mapper';
import { QuickSaleRequest, SaleOption } from '../models/quick-sale';
import { QuickSaleRepository, RecordedSale } from './quick-sale.repository';

/**
 * @description What can be sold right now, the active pickup points and the free pickup rule. The order itself is checked again in the database
 */
@Service()
export class QuickSaleStore {
  private readonly repository = inject(QuickSaleRepository);
  private readonly settings = inject(SettingsRepository);

  private readonly products = resource({ loader: () => this.repository.listSaleProducts() });
  private readonly pickupResource = resource({
    loader: async () => {
      const [settings, points] = await Promise.all([
        this.settings.getStoreSettings(),
        this.settings.getPickupPoints(),
      ]);
      return { points, freeFromUnits: settings.freePickupFromUnits };
    },
  });

  readonly search = signal('');
  readonly isLoading = computed(() => this.products.isLoading() || this.pickupResource.isLoading());
  readonly hasError = computed(
    () => this.products.error() !== undefined || this.pickupResource.error() !== undefined,
  );
  readonly pickupPoints = computed(() => this.pickupResource.value()?.points ?? []);
  readonly freePickupFromUnits = computed(() => this.pickupResource.value()?.freeFromUnits ?? 1);

  readonly visibleProducts = computed(() => {
    const search = normalizeText(this.search().trim());
    return (this.products.value() ?? []).filter((product) =>
      normalizeText(product.name).includes(search),
    );
  });

  readonly optionsById = computed(
    () =>
      new Map<number, SaleOption>(
        (this.products.value() ?? []).flatMap((product) =>
          product.options.map((option) => [option.variantId, option] as const),
        ),
      ),
  );

  reload(): void {
    this.products.reload();
    this.pickupResource.reload();
  }

  /**
   * @description The list is loaded again after every attempt, so sold items disappear from it
   */
  async record(request: QuickSaleRequest): Promise<RecordedSale> {
    try {
      return await this.repository.createQuickSale(request);
    } finally {
      this.products.reload();
      this.pickupResource.reload();
    }
  }
}
