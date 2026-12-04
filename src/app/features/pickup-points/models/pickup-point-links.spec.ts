import { pickupPointLinks } from './pickup-point-links';

describe('pickupPointLinks', () => {
  it('shows only the links the owner added', () => {
    expect(pickupPointLinks({ mapsUrl: '', videoUrl: '' })).toEqual([]);
    expect(
      pickupPointLinks({ mapsUrl: '', videoUrl: 'https://vm.tiktok.com/abc' }).map((l) => l.label),
    ).toEqual(['Ver cómo llegar']);
  });

  it('puts the map before the video', () => {
    const links = pickupPointLinks({
      mapsUrl: 'https://maps.app.goo.gl/abc',
      videoUrl: 'https://vm.tiktok.com/abc',
    });

    expect(links.map((link) => link.label)).toEqual(['Abrir en Google Maps', 'Ver cómo llegar']);
  });
});
