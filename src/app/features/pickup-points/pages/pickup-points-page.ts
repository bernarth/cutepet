import { Component, inject } from '@angular/core';

import { PageMeta } from '@core/seo/page-meta';
import { EmptyState } from '@shared/ui/empty-state';
import { LoadingBar } from '@shared/ui/loading-bar';
import { PageHeader } from '@shared/ui/page-header';
import { PickupPointsStore } from '../data-access/pickup-points.store';
import { PickupPointCard } from '../ui/pickup-point-card';

/**
 * @description Where customers can collect their order. Map and video are optional links per point
 */
@Component({
  selector: 'cp-pickup-points-page',
  imports: [EmptyState, LoadingBar, PageHeader, PickupPointCard],
  providers: [PickupPointsStore],
  template: `
    <cp-page-header title="Puntos de recojo" subtitle="Recoge tu pedido en el punto que elijas." />
    <cp-loading-bar [active]="store.isLoading()" />
    @if (store.failed()) {
      <cp-empty-state icon="warning" message="No pudimos cargar los puntos. Vuelve a intentar." />
    } @else if (!store.isLoading() && store.points().length === 0) {
      <cp-empty-state
        icon="storefront"
        message="Por ahora solo enviamos por encomienda. Pronto tendremos puntos de recojo."
      />
    }
    <ul class="points">
      @for (point of store.points(); track point.id) {
        <li><cp-pickup-point-card [point]="point" /></li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      max-width: 40rem;
    }
    .points {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-md);
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class PickupPointsPage {
  protected readonly store = inject(PickupPointsStore);

  constructor() {
    inject(PageMeta).set({
      title: 'Puntos de recojo',
      description:
        'Recoge tu pedido de CutePet en La Paz o El Alto. Mira la dirección, el horario y cómo llegar.',
      path: '/puntos-de-recojo',
    });
  }
}
