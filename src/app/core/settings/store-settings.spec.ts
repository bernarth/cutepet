import { storeDate, toStoreSettings } from './store-settings';

const row = {
  qr_checkout_enabled: true,
  qr_disabled_message: 'Haz tu pedido por WhatsApp.',
  qr_image_path: 'qr/current.png',
  qr_expires_on: '2026-11-20',
  validation_hours: 'Lunes a sábado de 9:00 a 20:00',
  store_whatsapp: '70000000',
  free_pickup_min_items: 3,
  shipping_promo_enabled: false,
  shipping_promo_min_items: 3,
  shipping_promo_min_total: 300,
  size_tolerance_cm: 2,
};

describe('storeDate', () => {
  it('uses the La Paz date, not the device or UTC date', () => {
    expect(storeDate(new Date('2026-11-21T03:30:00Z'))).toBe('2026-11-20');
    expect(storeDate(new Date('2026-11-21T04:00:00Z'))).toBe('2026-11-21');
  });
});

describe('toStoreSettings', () => {
  it('offers QR checkout until the end of its expiry date', () => {
    expect(toStoreSettings(row, '2026-11-20').qrCheckoutAvailable).toBe(true);
    expect(toStoreSettings(row, '2026-11-21').qrCheckoutAvailable).toBe(false);
  });

  it('turns QR checkout off when it is disabled or has no QR image', () => {
    expect(
      toStoreSettings({ ...row, qr_checkout_enabled: false }, '2026-11-01').qrCheckoutAvailable,
    ).toBe(false);
    expect(toStoreSettings({ ...row, qr_image_path: null }, '2026-11-01').qrCheckoutAvailable).toBe(
      false,
    );
  });

  it('has a shipping promotion only when it is on', () => {
    expect(toStoreSettings(row, '2026-11-01').shippingPromo).toBeNull();
    expect(
      toStoreSettings({ ...row, shipping_promo_enabled: true }, '2026-11-01').shippingPromo,
    ).toEqual({ minItems: 3, minTotal: 300 });
  });
});
