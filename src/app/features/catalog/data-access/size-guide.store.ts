import { Service, computed, inject, resource } from '@angular/core';

import { LookupRepository } from './lookup.repository';
import { ProductRepository } from './product.repository';

@Service({ autoProvided: false })
export class SizeGuideStore {
  private readonly lookups = inject(LookupRepository);
  private readonly products = inject(ProductRepository);

  private readonly sizeList = resource({
    id: 'size-guide-sizes',
    loader: () => this.lookups.listActiveSizes(),
  });

  private readonly sizesInCatalog = resource({
    id: 'size-guide-sizes-in-catalog',
    loader: () => this.products.listSizeIdsInCatalog(),
  });

  readonly sizes = computed(() => (this.sizeList.hasValue() ? this.sizeList.value() : []));
  readonly isLoading = computed(() => this.sizeList.isLoading());
  readonly hasError = computed(() => this.sizeList.status() === 'error');
  /** Null while loading or when it failed, then the catalog link is shown anyway */
  readonly sizeIdsInCatalog = computed(() =>
    this.sizesInCatalog.hasValue() ? this.sizesInCatalog.value() : null,
  );
}
