/** The owner finds the order by the phone the message comes from */
export const OTHER_DEVICE_MESSAGE =
  '¡Hola CutePet! Hice un pedido desde otro dispositivo con este número de teléfono y quiero saber cómo va.';

export function lostOrdersMessage(orderCodes: readonly string[]): string {
  return orderCodes.length > 0
    ? `¡Hola CutePet! No veo en mi cuenta los pedidos que hice como invitado: ${orderCodes.join(', ')}. ¿Me ayudan?`
    : '¡Hola CutePet! No veo en mi cuenta los pedidos que hice como invitado. ¿Me ayudan?';
}
