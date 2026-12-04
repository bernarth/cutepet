import { whatsappLink } from '@shared/whatsapp/whatsapp-link';

export const CUSTOM_REQUEST_MESSAGE =
  '¡Hola CutePet! Quiero una prenda personalizada. Te envío fotos y las medidas de mi mascota.';

/** Null when the store has no WhatsApp number yet, then the page shows a short notice instead */
export function customRequestWhatsappUrl(storeWhatsapp: string | null): string | null {
  return storeWhatsapp ? whatsappLink(storeWhatsapp, CUSTOM_REQUEST_MESSAGE) : null;
}
