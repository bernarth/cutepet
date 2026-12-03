import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { OrderLinkActions } from '@core/orders/order-link-actions';
import { EmptyState } from '@shared/ui/empty-state';
import { ProofUpload } from './proof-upload';

/**
 * @description A payment is never lost: a proof sent after the reservation ran out is still accepted
 */
@Component({
  selector: 'cp-expired-order-card',
  imports: [RouterLink, MatButtonModule, MatIconModule, EmptyState, ProofUpload, OrderLinkActions],
  template: `
    <cp-empty-state icon="timer_off" message="Tu reserva venció y tus prendas quedaron libres.">
      <p class="code">Pedido {{ code() }}</p>
      <p>
        Si ya pagaste, sube tu comprobante y lo revisaremos. Si la prenda ya se vendió, te
        escribiremos por WhatsApp para ofrecerte otra o devolverte tu dinero.
      </p>
      <div class="actions">
        <cp-proof-upload [uploading]="uploading()" [error]="error()" (file)="file.emit($event)" />
        <a mat-stroked-button routerLink="/carrito">Volver a intentarlo</a>
        @if (chatUrl(); as url) {
          <a mat-button [href]="url" target="_blank" rel="noopener">
            <mat-icon>chat</mat-icon>
            Escríbenos por WhatsApp
          </a>
        }
      </div>
      <p>Guarda el enlace de tu pedido para ver cómo va desde cualquier dispositivo.</p>
      <cp-order-link-actions class="link" [shareToken]="shareToken()" [canOpen]="false" />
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
    .actions {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: var(--cp-space-md);
      width: 100%;
      max-width: 320px;
      margin-top: var(--cp-space-sm);
    }
    .link {
      justify-content: center;
    }
  `,
})
export class ExpiredOrderCard {
  readonly code = input.required<string>();
  readonly shareToken = input.required<string>();
  readonly chatUrl = input.required<string | null>();
  readonly uploading = input.required<boolean>();
  readonly error = input.required<string | null>();
  readonly file = output<File>();
}
