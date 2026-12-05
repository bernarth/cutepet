import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { GarmentMeasurements, MEASUREMENTS, MEASUREMENT_LABELS } from '@core/catalog/size';
import { formatCm } from '@shared/pipes/centimeters';

/**
 * @description The measurements of one size, big and in a fixed order, so the customer compares them
 * with their pet before buying
 */
@Component({
  selector: 'cp-garment-measurements',
  imports: [MatIconModule, RouterLink],
  template: `
    <div aria-live="polite">
      <h2>Medidas de esta prenda (Talla {{ sizeLabel() }})</h2>
      <dl>
        @for (row of rows(); track row.label) {
          <div>
            <dt>{{ row.label }}</dt>
            <dd>{{ row.value }}</dd>
          </div>
        }
      </dl>
    </div>
    <div class="notice">
      <mat-icon aria-hidden="true">info</mat-icon>
      <div>
        <p>
          Revisa que estas medidas le queden a tu mascota antes de comprar. No aceptamos cambios ni
          devoluciones. Si la prenda necesita un ajuste, lo hacemos con un costo adicional.
        </p>
        <a routerLink="/guia-de-tallas">¿Cómo medir a tu mascota?</a>
        @if (whatsappUrl(); as url) {
          <a target="_blank" rel="noopener" [href]="url">
            ¿Dudas con la talla? Escríbenos por WhatsApp
          </a>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      padding: var(--cp-space-md);
      border: var(--cp-border-soft);
      border-radius: var(--cp-radius);
      background: var(--mat-sys-surface-container-low);
    }
    h2 {
      margin: 0 0 var(--cp-space-sm);
      font: var(--mat-sys-title-medium);
      font-family: var(--cp-font-display);
    }
    dl {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--cp-space-sm);
      margin: 0;
    }
    dt {
      font: var(--mat-sys-label-large);
      color: var(--mat-sys-on-surface-variant);
    }
    dd {
      margin: 0;
      font: var(--mat-sys-title-large);
      font-weight: 700;
    }
    .notice {
      display: flex;
      gap: var(--cp-space-sm);
      margin-top: var(--cp-space-md);
      padding-top: var(--cp-space-md);
      border-top: var(--cp-border-soft);
    }
    .notice mat-icon {
      flex-shrink: 0;
      color: var(--mat-sys-primary);
    }
    .notice > div {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--cp-space-sm);
    }
    p {
      margin: 0;
      font: var(--mat-sys-body-medium);
    }
    a {
      padding-block: var(--cp-space-xs);
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-primary);
    }
  `,
})
export class GarmentMeasurementsView {
  readonly sizeLabel = input.required<string>();
  readonly measurements = input.required<GarmentMeasurements>();
  readonly whatsappUrl = input<string | null>(null);

  protected readonly rows = computed(() =>
    MEASUREMENTS.map((measurement) => ({
      label: capitalize(MEASUREMENT_LABELS[measurement]),
      value: formatCm(this.measurements()[measurement]),
    })),
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
