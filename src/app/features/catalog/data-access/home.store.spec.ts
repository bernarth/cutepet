import { TestBed } from '@angular/core/testing';

import { ProductSummary } from '../models/product';
import { HomeStore } from './home.store';
import { LookupRepository } from './lookup.repository';
import { ProductRepository } from './product.repository';

const product = (slug: string): ProductSummary => ({
  slug,
  name: slug,
  price: 100,
  status: 'available',
  photo: null,
});

async function setup(featured: ProductSummary[], newest: ProductSummary[]) {
  const products = {
    listForHome: vi.fn((featuredOnly: boolean) =>
      Promise.resolve(featuredOnly ? featured : newest),
    ),
  };
  TestBed.configureTestingModule({
    providers: [
      HomeStore,
      { provide: ProductRepository, useValue: products },
      {
        provide: LookupRepository,
        useValue: {
          listPetTypes: vi.fn().mockResolvedValue([]),
          listCatalogCategories: vi.fn().mockResolvedValue([]),
        },
      },
    ],
  });
  const store = TestBed.inject(HomeStore);
  await TestBed.tick();
  await vi.waitFor(() => expect(store.featured().length).toBeGreaterThan(0));
  return { store, products };
}

describe('HomeStore', () => {
  it('shows the featured products when some are in stock', async () => {
    const { store, products } = await setup([product('abrigo')], [product('nuevo')]);

    expect(store.featured().map((p) => p.slug)).toEqual(['abrigo']);
    expect(products.listForHome).toHaveBeenCalledTimes(1);
  });

  it('falls back to the newest products so the home is never empty', async () => {
    const { store } = await setup([], [product('nuevo')]);

    expect(store.featured().map((p) => p.slug)).toEqual(['nuevo']);
  });
});
