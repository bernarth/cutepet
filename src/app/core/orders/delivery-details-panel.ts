import { Component, input } from '@angular/core';

import { DeliveryDetails } from './delivery-details';

@Component({
  selector: 'cp-delivery-details-panel',
  template: `
    <h2 id="delivery-title">{{ details().title }}</h2>
    <ul>
      @for (line of details().lines; track line) {
        <li>{{ line }}</li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      box-sizing: border-box;
      width: 100%;
      max-width: 420px;
      padding: var(--cp-space-md);
      border: var(--cp-border-soft);
      border-radius: var(--cp-radius);
      background: var(--mat-sys-surface-container-lowest);
      text-align: start;
    }
    h2,
    ul {
      margin: 0;
    }
    h2 {
      font: var(--mat-sys-title-medium);
      font-family: var(--cp-font-display);
    }
    ul {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-xs);
      margin-top: var(--cp-space-sm);
      padding-inline-start: var(--cp-space-md);
      font: var(--mat-sys-body-medium);
    }
  `,
  host: { role: 'region', 'aria-labelledby': 'delivery-title' },
})
export class DeliveryDetailsPanel {
  readonly details = input.required<DeliveryDetails>();
}
