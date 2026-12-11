import { garmentQuestionWhatsappUrl } from './garment-question';

const question = {
  productName: 'Malla blanco, celeste y rosa',
  sizeLabel: '1',
  productUrl: 'https://www.cutepetbolivia.com/catalogo/malla-blanco-celeste-rosa',
};

describe('garmentQuestionWhatsappUrl', () => {
  it('asks about the garment and size shown with a link to the product', () => {
    expect(garmentQuestionWhatsappUrl('71234567', question)).toBe(
      `https://wa.me/59171234567?text=${encodeURIComponent(
        '¡Hola CutePet! Tengo una duda sobre la prenda Malla blanco, celeste y rosa, talla 1: https://www.cutepetbolivia.com/catalogo/malla-blanco-celeste-rosa',
      )}`,
    );
  });

  it('hides the link when the store has no WhatsApp number', () => {
    expect(garmentQuestionWhatsappUrl(null, question)).toBeNull();
  });
});
