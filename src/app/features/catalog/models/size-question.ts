import { whatsappLink } from '@shared/whatsapp/whatsapp-link';

/**
 * @description Null when the store has no WhatsApp number yet, then the link is hidden
 */
export function sizeQuestionWhatsappUrl(
  storeWhatsapp: string | null,
  productName: string,
  sizeLabel: string,
): string | null {
  return storeWhatsapp
    ? whatsappLink(
        storeWhatsapp,
        `¡Hola CutePet! Tengo una duda con las medidas de ${productName}, talla ${sizeLabel}.`,
      )
    : null;
}
