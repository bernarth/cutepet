import { Component, computed, effect, inject, linkedSignal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';

import { quantityInCart } from '@core/cart/cart-line';
import { CartStore } from '@core/cart/cart.store';
import { PetsStore } from '@core/pets/pets.store';
import { PageMeta } from '@core/seo/page-meta';
import { EmptyState } from '@shared/ui/empty-state';
import { PricePipe } from '@shared/pipes/price';
import { LoadingBar } from '@shared/ui/loading-bar';
import { ProductStore } from '../data-access/product.store';
import { addedMessage, cartAction, inCartText, unitsLeftText } from '../models/cart-presence';
import { measurementsText, referenceMeasurementsText } from '../models/measurements-text';
import { productMetaDescription } from '../models/product-meta';
import { AddToCart } from '../ui/add-to-cart';
import { PhotoGallery } from '../ui/photo-gallery';
import { SizeCalculator } from '../ui/size-calculator';
import { SizePicker } from '../ui/size-picker';

@Component({
  selector: 'cp-product-page',
  imports: [
    PricePipe,
    RouterLink,
    MatButtonModule,
    LoadingBar,
    EmptyState,
    PhotoGallery,
    SizePicker,
    SizeCalculator,
    AddToCart,
  ],
  providers: [ProductStore],
  templateUrl: './product-page.html',
  styles: `
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--cp-space-lg);
    }
    @media (min-width: 768px) {
      .layout {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        align-items: start;
      }
    }
    .info {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-md);
      min-width: 0;
    }
    h1 {
      margin: 0;
      font-family: var(--cp-font-display);
      line-height: 1.2;
      overflow-wrap: anywhere;
    }
    p {
      margin: 0;
    }
    .price {
      font: var(--mat-sys-headline-small);
      font-weight: 700;
    }
    .reserved {
      opacity: 0.55;
    }
    .notice {
      padding: var(--cp-space-md);
      border-radius: var(--cp-radius);
      background: var(--cp-lavender);
      color: var(--cp-ink);
    }
    .units-left {
      font: var(--mat-sys-label-large);
      color: var(--mat-sys-primary);
    }
    .hint,
    .meta {
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    .calculator h2 {
      margin: 0 0 var(--cp-space-sm);
      font: var(--mat-sys-title-medium);
      font-family: var(--cp-font-display);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--cp-space-sm);
    }
  `,
})
export class ProductPage {
  protected readonly store = inject(ProductStore);
  protected readonly petsStore = inject(PetsStore);
  private readonly pageMeta = inject(PageMeta);
  protected readonly cart = inject(CartStore);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly selectedVariantId = linkedSignal(
    () => this.store.product()?.variants.find((variant) => !variant.isReserved)?.id ?? null,
  );

  private readonly selectedVariant = computed(
    () =>
      this.store.product()?.variants.find((variant) => variant.id === this.selectedVariantId()) ??
      null,
  );

  /**
   * @description Measurements of the selected size, or of the first one when every size is reserved.
   * Without exact measurements it falls back to the reference ranges of the size table
   */
  protected readonly measurements = computed(() => {
    const shown = this.selectedVariant() ?? this.store.product()?.variants[0];
    if (!shown) {
      return null;
    }
    const size = this.store.sizes().find((item) => item.id === shown.sizeId);
    return measurementsText(shown) ?? (size ? referenceMeasurementsText(size) : null);
  });

  protected readonly hasReservedSize = computed(() => {
    const product = this.store.product();
    return (
      product?.status === 'available' && product.variants.some((variant) => variant.isReserved)
    );
  });

  protected readonly selectedInCart = computed(() => {
    const variant = this.selectedVariant();
    return variant ? quantityInCart(this.cart.lines(), variant.id) : 0;
  });

  protected readonly cartAction = computed(() =>
    cartAction(this.selectedVariant(), this.selectedInCart()),
  );
  protected readonly selectedMax = computed(() => this.selectedVariant()?.availableStock ?? 0);
  protected readonly stepperLabel = computed(
    () => `Cantidad de ${this.store.product()?.name} talla ${this.selectedVariant()?.sizeLabel}`,
  );

  protected readonly unitsLeft = computed(() => {
    const variant = this.selectedVariant();
    return variant && !variant.isReserved
      ? unitsLeftText(variant.availableStock, this.selectedInCart())
      : null;
  });

  protected readonly inCart = computed(() =>
    inCartText(this.cart.lines(), this.store.product()?.variants ?? []),
  );

  protected addToCart(): void {
    const product = this.store.product();
    const variant = this.selectedVariant();

    if (!product || !variant) {
      return;
    }

    this.cart.add(
      { variantId: variant.id, productName: product.name, sizeLabel: variant.sizeLabel },
      variant.availableStock,
    );
    this.snackBar
      .open(addedMessage(variant.sizeLabel, this.selectedInCart()), 'Ver carrito', {
        duration: 4000,
      })
      .onAction()
      .subscribe(() => void this.router.navigateByUrl('/carrito'));
  }

  protected changeQuantity(quantity: number): void {
    const variant = this.selectedVariant();
    if (variant) {
      this.snackBar.dismiss();
      this.cart.setQuantity(variant.id, quantity, variant.availableStock);
    }
  }

  protected removeFromCart(): void {
    const variant = this.selectedVariant();
    if (variant) {
      this.snackBar.dismiss();
      this.cart.remove([variant.id]);
    }
  }

  constructor() {
    effect(() => {
      const product = this.store.product();

      if (product) {
        this.pageMeta.set({
          title: product.name,
          description: productMetaDescription(product),
          path: `/catalogo/${product.slug}`,
          imageUrl: product.photo?.url,
          price: product.price,
        });
      } else if (this.store.isSoldOut()) {
        this.pageMeta.set({
          title: 'Prenda no disponible',
          description:
            'Esta prenda ya no está disponible. Mira el catálogo o pide una personalizada.',
          path: '/catalogo',
          noIndex: true,
        });
      } else if (this.store.notFound()) {
        this.pageMeta.set({
          title: 'Prenda no encontrada',
          description: 'Esta prenda no existe.',
          path: '/catalogo',
          noIndex: true,
        });
        this.pageMeta.setNotFoundStatus();
      }
    });
  }
}
