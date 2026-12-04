import { Service, computed, inject, resource } from '@angular/core';

import { SettingsRepository } from '@core/settings/settings.repository';
import { customRequestWhatsappUrl } from '../models/custom-request-whatsapp';

/**
 * @description Provided by the custom request page. Only the store WhatsApp number is loaded
 */
@Service({ autoProvided: false })
export class CustomRequestStore {
  private readonly settingsRepository = inject(SettingsRepository);

  private readonly settingsResource = resource({
    loader: () => this.settingsRepository.getStoreSettings(),
  });

  readonly isLoading = this.settingsResource.isLoading;
  /** A failed load also counts as no number, so the page never shows a broken button */
  readonly whatsappUrl = computed(() =>
    customRequestWhatsappUrl(
      this.settingsResource.hasValue() ? this.settingsResource.value().storeWhatsapp : null,
    ),
  );
}
