import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { QuantityStepper } from '@shared/ui/quantity-stepper';
import { CartAction } from '../models/cart-presence';

/**
 * @description The buy area of the product page. Once a size with several units is in the cart, its
 * quantity changes here and the main action becomes going to the cart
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
        <div class="stepper-row">
          <cp-quantity-stepper
            [quantity]="quantity()"
            [max]="max()"
            [label]="label()"
            (setQuantity)="setQuantity.emit($event)"
            (remove)="remove.emit()"
          />
          <a mat-flat-button class="cp-cta cart-link" routerLink="/carrito">Ver carrito</a>
        </div>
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
    .stepper-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--cp-space-sm);
    }
    .cart-link {
      flex: 1 1 10rem;
    }
    @media (min-width: 768px) {
      .button {
        width: fit-content;
        min-width: 16rem;
      }
      .cart-link {
        flex: 0 0 auto;
        min-width: 12rem;
      }
    }
  `,
})
export class AddToCart {
  readonly action = input.required<CartAction>();
  readonly quantity = input.required<number>();
  readonly max = input.required<number>();
  /** For screen readers, "Cantidad de Poncho talla 3" */
  readonly label = input.required<string>();
  readonly add = output();
  readonly setQuantity = output<number>();
  readonly remove = output();
}
