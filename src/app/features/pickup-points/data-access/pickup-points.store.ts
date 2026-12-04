import { Service, computed, inject, resource } from '@angular/core';

import { SettingsRepository } from '@core/settings/settings.repository';

/**
 * @description Provided by the pickup points page. Only active points, in the owner's order
 */
@Service({ autoProvided: false })
export class PickupPointsStore {
  private readonly settingsRepository = inject(SettingsRepository);

  private readonly pointsResource = resource({
    loader: () => this.settingsRepository.getPickupPoints(),
  });

  readonly isLoading = this.pointsResource.isLoading;
  readonly failed = computed(() => this.pointsResource.status() === 'error');
  readonly points = computed(() =>
    this.pointsResource.hasValue() ? this.pointsResource.value() : [],
  );
}
