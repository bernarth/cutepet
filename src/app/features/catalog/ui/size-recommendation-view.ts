import { Component, computed, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { FILTER_PARAMS } from '../models/catalog-filters';
import { SizeRecommendation, hasProductsInSize } from '../models/size-calculator';

/**
 * @description A suggested size only. Each garment has its own measurements, so it never says it fits
 */
@Component({
  selector: 'cp-size-recommendation-view',
  imports: [MatButtonModule, RouterLink],
  template: `
    @if (result().size; as size) {
      <p class="headline">Talla sugerida: {{ size.label }}</p>
      @if (result().matchesDiffer) {
        <p>Sus medidas caen en tallas distintas. Te sugerimos la más grande.</p>
      }
      @if (result().approximate) {
        <p class="note">Resultado aproximado. Agrega las tres medidas para mayor precisión.</p>
      }
      @if (hasProducts()) {
        <p>Cada prenda tiene sus propias medidas. Revísalas en la prenda antes de comprar.</p>
        <a mat-flat-button routerLink="/catalogo" [queryParams]="catalogParams()">
          Ver prendas en Talla {{ size.label }}
        </a>
      } @else {
        <p>Por ahora no tenemos prendas en Talla {{ size.label }}.</p>
        <a mat-stroked-button routerLink="/personalizado">Pide una prenda personalizada</a>
      }
    } @else {
      <p class="headline">Sus medidas están fuera de nuestra tabla.</p>
      <p>
        Te hacemos una prenda a su medida.
        <a routerLink="/personalizado">Pide una prenda personalizada</a>.
      </p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--cp-space-xs);
    }
    p {
      margin: 0;
    }
    .headline {
      font: var(--mat-sys-title-medium);
    }
    .note {
      color: var(--mat-sys-on-surface-variant);
    }
    a[mat-flat-button],
    a[mat-stroked-button] {
      margin-top: var(--cp-space-sm);
    }
  `,
})
export class SizeRecommendationView {
  readonly result = input.required<SizeRecommendation>();
  /** Sizes with products in the catalog, null when unknown */
  readonly sizeIdsInCatalog = input<readonly number[] | null>(null);

  protected readonly hasProducts = computed(() => {
    const size = this.result().size;
    return size !== null && hasProductsInSize(this.sizeIdsInCatalog(), size.id);
  });
  protected readonly catalogParams = computed(() => ({
    [FILTER_PARAMS.size]: this.result().size?.label,
  }));
}
