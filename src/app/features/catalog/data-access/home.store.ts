import { Service, computed, inject, resource } from '@angular/core';

import { shopByLinks } from '../models/shop-by-links';
import { LookupRepository } from './lookup.repository';
import { ProductRepository } from './product.repository';

/**
 * @description Provided by HomePage. A failed load only hides its section
 */
@Service({ autoProvided: false })
export class HomeStore {
  private readonly products = inject(ProductRepository);
  private readonly lookups = inject(LookupRepository);

  /** With nothing featured in stock, the newest products keep the home from looking empty */
  private readonly productList = resource({
    id: 'home-products',
    loader: async () => {
      const featured = await this.products.listForHome(true);
      return featured.length ? featured : this.products.listForHome(false);
    },
  });

  private readonly linkList = resource({
    id: 'home-shop-by',
    loader: async () => {
      const [petTypes, categories] = await Promise.all([
        this.lookups.listPetTypes(),
        this.lookups.listCatalogCategories(),
      ]);
      return shopByLinks(petTypes, categories);
    },
  });

  readonly featured = computed(() => (this.productList.hasValue() ? this.productList.value() : []));
  readonly shopBy = computed(() => (this.linkList.hasValue() ? this.linkList.value() : []));
}
