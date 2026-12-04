import { CUSTOM_REQUEST_MESSAGE, customRequestWhatsappUrl } from './custom-request-whatsapp';

describe('customRequestWhatsappUrl', () => {
  it('opens the store chat with the made to measure message', () => {
    const url = customRequestWhatsappUrl('70000000');
    expect(url).toBe(
      `https://wa.me/59170000000?text=${encodeURIComponent(CUSTOM_REQUEST_MESSAGE)}`,
    );
    expect(CUSTOM_REQUEST_MESSAGE).toBe(
      '¡Hola CutePet! Quiero una prenda personalizada. Te envío fotos y las medidas de mi mascota.',
    );
  });

  it('gives no link while the store has no WhatsApp number', () => {
    expect(customRequestWhatsappUrl(null)).toBeNull();
    expect(customRequestWhatsappUrl('')).toBeNull();
  });
});
