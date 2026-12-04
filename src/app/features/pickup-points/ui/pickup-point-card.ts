import { Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { PickupPoint, pickupPointTitle } from '@core/orders/pickup-point';
import { pickupPointLinks } from '../models/pickup-point-links';

@Component({
  selector: 'cp-pickup-point-card',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <h2>{{ title() }}</h2>
    @for (line of lines(); track $index) {
      <p [class.muted]="!$first">{{ line }}</p>
    }
    @if (links().length) {
      <div class="links">
        @for (link of links(); track link.url) {
          <a mat-stroked-button target="_blank" rel="noopener" [href]="link.url">
            <mat-icon aria-hidden="true">{{ link.icon }}</mat-icon>
            {{ link.label }}
          </a>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-xs);
      padding: var(--cp-space-md);
      border: var(--cp-border-soft);
      border-radius: var(--cp-radius);
      background: var(--cp-card);
    }
    h2 {
      margin: 0;
      font: var(--mat-sys-title-medium);
    }
    p {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .muted {
      color: var(--mat-sys-on-surface-variant);
    }
    .links {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-sm);
      margin-top: var(--cp-space-sm);
    }
    @media (min-width: 768px) {
      .links {
        flex-direction: row;
        flex-wrap: wrap;
      }
    }
  `,
})
export class PickupPointCard {
  readonly point = input.required<PickupPoint>();

  protected readonly title = computed(() => pickupPointTitle(this.point()));
  /** Address first, then hours and notice, skipping empty ones */
  protected readonly lines = computed(() => {
    const { address, hours, notice } = this.point();
    return [address, hours, notice].filter(Boolean);
  });
  protected readonly links = computed(() => pickupPointLinks(this.point()));
}
