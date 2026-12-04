import { Service, computed, inject, resource } from '@angular/core';

import { SettingsRepository } from '@core/settings/settings.repository';
import { whatsappLink } from '@shared/whatsapp/whatsapp-link';

export const DATA_DELETION_MESSAGE = '¡Hola CutePet! Quiero pedir que borren mis datos.';

/**
 * @description Provided by the privacy page. Only the store WhatsApp number is loaded
 */
@Service({ autoProvided: false })
export class PrivacyStore {
  private readonly settingsRepository = inject(SettingsRepository);

  private readonly settingsResource = resource({
    loader: () => this.settingsRepository.getStoreSettings(),
  });

  readonly isLoading = this.settingsResource.isLoading;
  /** A failed load also counts as no number, so the page never shows a broken button */
  readonly whatsappUrl = computed(() => {
    const storeWhatsapp = this.settingsResource.hasValue()
      ? this.settingsResource.value().storeWhatsapp
      : null;

    return storeWhatsapp ? whatsappLink(storeWhatsapp, DATA_DELETION_MESSAGE) : null;
  });
}
