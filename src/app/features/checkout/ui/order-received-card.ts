import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { DeliveryDetailsPanel } from '@core/orders/delivery-details-panel';
import { OrderLinkActions } from '@core/orders/order-link-actions';
import { EmptyState } from '@shared/ui/empty-state';
import { OrderReceived } from '../models/order-received';

@Component({
  selector: 'cp-order-received-card',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    EmptyState,
    DeliveryDetailsPanel,
    OrderLinkActions,
  ],
  template: `
    <cp-empty-state
      [icon]="received().delivery ? 'check_circle' : 'info'"
      [message]="received().message"
    >
      <p class="code">Pedido {{ code() }}</p>
      @if (received().contact; as contact) {
        <p>{{ contact }}</p>
      }
      @if (received().delivery; as delivery) {
        <cp-delivery-details-panel class="delivery" [details]="delivery" />
      }
      <p>Guarda el enlace de tu pedido para ver cómo va desde cualquier dispositivo.</p>
      <cp-order-link-actions class="link" [shareToken]="shareToken()" />
      @if (chatUrl(); as url) {
        <a mat-button [href]="url" target="_blank" rel="noopener">
          <mat-icon>chat</mat-icon>
          ¿Dudas? Escríbenos por WhatsApp
        </a>
      }
      <a mat-flat-button routerLink="/catalogo">Seguir viendo prendas</a>
    </cp-empty-state>
  `,
  styles: `
    p {
      margin: 0;
      max-width: 420px;
    }
    .code {
      font: var(--mat-sys-label-large);
      color: var(--mat-sys-on-surface-variant);
    }
    .delivery {
      margin: var(--cp-space-sm) 0;
    }
    .link {
      justify-content: center;
    }
  `,
})
export class OrderReceivedCard {
  readonly received = input.required<OrderReceived>();
  readonly code = input.required<string>();
  readonly shareToken = input.required<string>();
  readonly chatUrl = input.required<string | null>();
}
