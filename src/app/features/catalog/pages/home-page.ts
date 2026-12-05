import { NgOptimizedImage } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { PageMeta } from '@core/seo/page-meta';
import { HomeStore } from '../data-access/home.store';
import { ProductGrid } from '../ui/product-grid';
import { ShopByLinks } from '../ui/shop-by-links';

/**
 * @description Lives in the catalog feature because it shows the same product cards
 */
@Component({
  selector: 'cp-home-page',
  imports: [NgOptimizedImage, MatButtonModule, RouterLink, ProductGrid, ShopByLinks],
  providers: [HomeStore],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  protected readonly store = inject(HomeStore);

  constructor() {
    inject(PageMeta).set({
      title: 'Diseños exclusivos para tu mascota',
      description:
        'Ropa hecha a mano en La Paz para perros y gatos. Pide por WhatsApp o paga ahora con QR y recibe en paquetería.',
      path: '/',
    });
  }
}
