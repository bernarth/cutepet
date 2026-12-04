import { shopByLinks } from './shop-by-links';

describe('shopByLinks', () => {
  it('links pet types first, then categories, with the catalog filter params', () => {
    const links = shopByLinks(
      [{ value: 'perro', label: 'Perro' }],
      [{ value: 'abrigos', label: 'Abrigos' }],
    );

    expect(links).toEqual([
      { label: 'Perro', queryParams: { mascota: 'perro' } },
      { label: 'Abrigos', queryParams: { categoria: 'abrigos' } },
    ]);
  });
});
