import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { PageMeta } from '@core/seo/page-meta';
import { LoadingBar } from '@shared/ui/loading-bar';
import { PageHeader } from '@shared/ui/page-header';
import { CustomRequestStore } from '../data-access/custom-request.store';

/**
 * @description Made to measure pieces are agreed by WhatsApp only, with photos and measurements
 */
@Component({
  selector: 'cp-custom-request-page',
  imports: [MatButtonModule, RouterLink, LoadingBar, PageHeader],
  providers: [CustomRequestStore],
  template: `
    <cp-page-header title="¿Buscas algo a medida?" />
    <cp-loading-bar [active]="store.isLoading()" />
    <p class="intro">
      Hacemos prendas personalizadas. Escríbenos por WhatsApp con fotos de lo que te gusta y las
      medidas de tu mascota, y te enviamos una cotización.
    </p>
    <div class="actions">
      @if (store.whatsappUrl(); as url) {
        <a mat-flat-button class="cp-cta" target="_blank" rel="noopener" [href]="url">
          Escríbenos por WhatsApp
        </a>
      } @else if (!store.isLoading()) {
        <p class="notice">Muy pronto podrás pedir tu prenda a medida aquí.</p>
      }
      <a mat-button routerLink="/guia-de-tallas">¿Cómo medir a tu mascota?</a>
    </div>
  `,
  styles: `
    :host {
      display: block;
      max-width: 40rem;
    }
    .intro {
      margin: 0 0 var(--cp-space-lg);
      font: var(--mat-sys-body-large);
    }
    .actions {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: var(--cp-space-sm);
    }
    .notice {
      margin: 0;
      color: var(--mat-sys-on-surface-variant);
    }
    @media (min-width: 768px) {
      .actions {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
      }
    }
  `,
})
export class CustomRequestPage {
  protected readonly store = inject(CustomRequestStore);

  constructor() {
    inject(PageMeta).set({
      title: 'Prendas a medida',
      description:
        'Hacemos prendas personalizadas para tu mascota. Escríbenos por WhatsApp con fotos y sus medidas y te enviamos una cotización.',
      path: '/personalizado',
    });
  }
}
