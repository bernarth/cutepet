import { Service, computed, inject, resource, signal } from '@angular/core';

import { orderQuestionMessage } from '@core/orders/customer-details';
import { SettingsRepository } from '@core/settings/settings.repository';
import { whatsappLink } from '@shared/whatsapp/whatsapp-link';
import { isShareToken, trackedDelivery } from '../models/order-tracking';
import { AccountOrderRepository } from './account-order.repository';

/**
 * @description Provided by OrderTrackingPage. The order link works without a session
 */
@Service({ autoProvided: false })
export class OrderTrackingStore {
  private readonly repository = inject(AccountOrderRepository);
  private readonly settingsRepository = inject(SettingsRepository);

  private readonly shareToken = signal<string | undefined>(undefined);

  private readonly orderResource = resource({
    params: () => this.shareToken(),
    loader: ({ params: token }) =>
      isShareToken(token) ? this.repository.findTrackedOrder(token) : Promise.resolve(null),
  });
  private readonly settingsResource = resource({
    loader: () => this.settingsRepository.getStoreSettings(),
  });

  readonly order = computed(() =>
    this.orderResource.hasValue() ? this.orderResource.value() : null,
  );
  readonly isLoading = computed(() => this.orderResource.isLoading());
  readonly hasError = computed(() => this.orderResource.status() === 'error');
  readonly notFound = computed(() => this.orderResource.status() === 'resolved' && !this.order());

  private readonly settings = computed(() =>
    this.settingsResource.hasValue() ? this.settingsResource.value() : null,
  );
  readonly delivery = computed(() => {
    const order = this.order();
    const settings = this.settings();
    return order && settings ? trackedDelivery(order, settings.pickup) : null;
  });
  readonly chatUrl = computed(() => {
    const number = this.settings()?.storeWhatsapp;
    const code = this.order()?.code;
    return number && code ? whatsappLink(number, orderQuestionMessage(code)) : null;
  });

  load(shareToken: string): void {
    this.shareToken.set(shareToken);
  }

  retry(): void {
    this.orderResource.reload();
  }
}
