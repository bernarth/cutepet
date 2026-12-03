import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { QuantityStepper } from '@shared/ui/quantity-stepper';
import { CartAction } from '../models/cart-presence';

/**
 * @description The buy area of the product page and what of this product is already in the cart
 */
@Component({
  selector: 'cp-add-to-cart',
  imports: [MatButtonModule, RouterLink, QuantityStepper],
  template: `
    @switch (action()) {
      @case ('in_cart') {
        <a mat-stroked-button class="button" routerLink="/carrito">
          Ya está en tu carrito · Ver carrito
        </a>
      }
      @case ('stepper') {
        <cp-quantity-stepper
          [quantity]="quantity()"
          [max]="max()"
          [label]="label()"
          (setQuantity)="setQuantity.emit($event)"
          (remove)="remove.emit()"
        />
      }
      @default {
        <button
          mat-flat-button
          class="cp-cta button"
          type="button"
          [disabled]="action() === 'unavailable'"
          (click)="add.emit()"
        >
          Agregar al carrito
        </button>
      }
    }
    @if (inCart(); as text) {
      <p>
        {{ text }}
        @if (action() !== 'in_cart') {
          · <a routerLink="/carrito">Ver carrito</a>
        }
      </p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-sm);
    }
    .button {
      width: 100%;
    }
    @media (min-width: 768px) {
      .button {
        width: fit-content;
        min-width: 16rem;
      }
    }
    p {
      margin: 0;
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class AddToCart {
  readonly action = input.required<CartAction>();
  readonly inCart = input.required<string | null>();
  readonly quantity = input.required<number>();
  readonly max = input.required<number>();
  /** For screen readers, "Cantidad de Poncho talla 3" */
  readonly label = input.required<string>();
  readonly add = output();
  readonly setQuantity = output<number>();
  readonly remove = output();
}
