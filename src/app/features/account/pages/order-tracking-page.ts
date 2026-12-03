import { Component, DestroyRef, computed, effect, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

import { DateTimePipe } from '@core/dates/date-time.pipe';
import { DeliveryDetailsPanel } from '@core/orders/delivery-details-panel';
import { OrderStatusBadge } from '@core/orders/order-status-badge';
import { PricePipe } from '@shared/pipes/price';
import { EmptyState } from '@shared/ui/empty-state';
import { LoadingBar } from '@shared/ui/loading-bar';
import { PageHeader } from '@shared/ui/page-header';
import { OrderTrackingStore } from '../data-access/order-tracking.store';
import { statusNote } from '../models/order-tracking';

@Component({
  selector: 'cp-order-tracking-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    DateTimePipe,
    PricePipe,
    PageHeader,
    LoadingBar,
    EmptyState,
    OrderStatusBadge,
    DeliveryDetailsPanel,
  ],
  providers: [OrderTrackingStore],
  templateUrl: './order-tracking-page.html',
  styleUrl: './order-tracking-page.scss',
})
export class OrderTrackingPage {
  /** Route parameter `:token` */
  readonly token = input.required<string>();

  protected readonly store = inject(OrderTrackingStore);
  protected readonly note = computed(() => {
    const order = this.store.order();
    return order ? statusNote(order.status) : '';
  });

  constructor() {
    effect(() => this.store.load(this.token()));
    this.keepOutOfSearch();
  }

  /** Anyone with the link sees the order, so search engines must not list it */
  private keepOutOfSearch(): void {
    const meta = inject(Meta);
    meta.updateTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => meta.removeTag("name='robots'"));
  }
}
