import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

import { PageMeta } from '@core/seo/page-meta';
import { LoadingBar } from '@shared/ui/loading-bar';
import { PageHeader } from '@shared/ui/page-header';
import { PrivacyStore } from '../data-access/privacy.store';

/**
 * @description Privacy policy. Google OAuth brand verification needs it on our domain
 */
@Component({
  selector: 'cp-privacy-page',
  imports: [MatButtonModule, LoadingBar, PageHeader],
  providers: [PrivacyStore],
  templateUrl: './privacy-page.html',
  styles: `
    :host {
      display: block;
      max-width: 40rem;
    }
    h2 {
      margin: var(--cp-space-lg) 0 var(--cp-space-sm);
      font: var(--mat-sys-title-large);
      font-family: var(--cp-font-display);
    }
    p,
    ul {
      margin: 0 0 var(--cp-space-sm);
      font: var(--mat-sys-body-large);
    }
    ul {
      padding-left: var(--cp-space-lg);
    }
    li + li {
      margin-top: var(--cp-space-xs);
    }
    .actions {
      display: flex;
      flex-direction: column;
      margin-top: var(--cp-space-md);
    }
    @media (min-width: 768px) {
      .actions {
        flex-direction: row;
      }
    }
  `,
})
export class PrivacyPage {
  protected readonly store = inject(PrivacyStore);

  constructor() {
    inject(PageMeta).set({
      title: 'Política de privacidad',
      description:
        'Qué datos guarda CutePet, para qué los usa, quién los ve y cómo pedir que los borremos.',
      path: '/privacidad',
    });
  }
}
