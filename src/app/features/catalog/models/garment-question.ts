import { whatsappLink } from '@shared/whatsapp/whatsapp-link';

export interface GarmentQuestion {
  readonly productName: string;
  readonly sizeLabel: string;
  readonly productUrl: string;
}

/**
 * @description Null when the store has no WhatsApp number yet, then the link is hidden
 */
export function garmentQuestionWhatsappUrl(
  storeWhatsapp: string | null,
  { productName, sizeLabel, productUrl }: GarmentQuestion,
): string | null {
  return storeWhatsapp
    ? whatsappLink(
        storeWhatsapp,
        `¡Hola CutePet! Tengo una duda sobre la prenda ${productName}, talla ${sizeLabel}: ${productUrl}`,
      )
    : null;
}
