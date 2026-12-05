import { sizeQuestionWhatsappUrl } from './size-question';

describe('sizeQuestionWhatsappUrl', () => {
  it('asks about the measurements of the product and size shown', () => {
    const url = sizeQuestionWhatsappUrl('71234567', 'Abrigo Osito Rosa', '2');
    expect(url).toBe(
      `https://wa.me/59171234567?text=${encodeURIComponent(
        '¡Hola CutePet! Tengo una duda con las medidas de Abrigo Osito Rosa, talla 2.',
      )}`,
    );
  });

  it('hides the link when the store has no WhatsApp number', () => {
    expect(sizeQuestionWhatsappUrl(null, 'Abrigo', '2')).toBeNull();
  });
});
