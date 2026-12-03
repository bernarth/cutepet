import { Clipboard } from '@angular/cdk/clipboard';
import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';

import { RUNTIME_CONFIG } from '@core/config/runtime-config';
import { orderLinkPath, orderLinkUrl } from './order-link';

/**
 * @description Opens or copies the order status link. Used by the customer screens and the panel
 */
@Component({
  selector: 'cp-order-link-actions',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    @if (canOpen()) {
      <a mat-stroked-button [routerLink]="path()">
        <mat-icon>visibility</mat-icon>
        Ver estado del pedido
      </a>
    }
    <button mat-button type="button" (click)="copy()">
      <mat-icon>content_copy</mat-icon>
      Copiar enlace
    </button>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      gap: var(--cp-space-sm);
    }
  `,
})
export class OrderLinkActions {
  readonly shareToken = input.required<string>();
  /** Off before paying or uploading the proof, so the customer stays on the page */
  readonly canOpen = input(true);

  private readonly clipboard = inject(Clipboard);
  private readonly snackBar = inject(MatSnackBar);
  private readonly siteUrl = inject(RUNTIME_CONFIG).siteUrl;

  protected readonly path = computed(() => orderLinkPath(this.shareToken()));

  protected copy(): void {
    const copied = this.clipboard.copy(orderLinkUrl(this.siteUrl, this.shareToken()));
    this.snackBar.open(copied ? 'Enlace copiado' : 'No se pudo copiar el enlace', undefined, {
      duration: 3000,
    });
  }
}
