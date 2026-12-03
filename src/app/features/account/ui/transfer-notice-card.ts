import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { TransferredOrder } from '@core/auth/sign-in-attempt';
import { orderLinkPath } from '@core/orders/order-link';
import { TransferNotice } from '../models/transfer-notice';

@Component({
  selector: 'cp-transfer-notice-card',
  imports: [RouterLink, MatButtonModule],
  template: `
    <p>{{ notice().message }}</p>
    @switch (notice().kind) {
      @case ('invalid') {
        @if (orders().length > 0) {
          <p>Mientras tanto, puedes ver cómo van:</p>
          <ul>
            @for (order of orders(); track order.code) {
              <li>
                <a [routerLink]="linkPath(order.shareToken)">Ver pedido {{ order.code }}</a>
              </li>
            }
          </ul>
        }
        @if (whatsappUrl(); as url) {
          <a mat-stroked-button [href]="url" target="_blank" rel="noopener">
            Escribir por WhatsApp
          </a>
        }
      }
      @case ('moved') {}
      @default {
        <button mat-stroked-button type="button" (click)="retry.emit()">Reintentar</button>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--cp-space-sm);
      margin-bottom: var(--cp-space-md);
      padding: var(--cp-space-md);
      border-radius: var(--cp-radius);
      background: var(--cp-brand-soft);
      color: var(--cp-ink);
    }
    p,
    ul {
      margin: 0;
    }
    ul {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-xs);
      padding-inline-start: var(--cp-space-md);
    }
    a:not([mat-stroked-button]) {
      color: inherit;
    }
  `,
})
export class TransferNoticeCard {
  readonly notice = input.required<TransferNotice>();
  readonly whatsappUrl = input.required<string | null>();
  /** Guest orders that could not move. Their links still work */
  readonly orders = input<readonly TransferredOrder[]>([]);
  readonly retry = output();

  protected linkPath(shareToken: string): string {
    return orderLinkPath(shareToken);
  }
}
