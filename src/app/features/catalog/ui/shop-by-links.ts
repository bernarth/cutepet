import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { ShopByLink } from '../models/shop-by-links';

@Component({
  selector: 'cp-shop-by-links',
  imports: [MatButtonModule, RouterLink],
  template: `
    @for (link of links(); track link.label) {
      <a mat-stroked-button routerLink="/catalogo" [queryParams]="link.queryParams">
        {{ link.label }}
      </a>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      gap: var(--cp-space-sm);
    }
  `,
})
export class ShopByLinks {
  readonly links = input.required<readonly ShopByLink[]>();
}
