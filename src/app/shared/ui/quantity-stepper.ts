import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/**
 * @description − N + for a cart line. At 1 the − becomes a trash button that removes the line
 */
@Component({
  selector: 'cp-quantity-stepper',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="stepper" role="group" [attr.aria-label]="label()">
      @if (quantity() > 1) {
        <button
          mat-icon-button
          type="button"
          aria-label="Quitar una unidad"
          (click)="setQuantity.emit(quantity() - 1)"
        >
          <mat-icon>remove</mat-icon>
        </button>
      } @else {
        <button
          mat-icon-button
          type="button"
          aria-label="Quitar del carrito"
          (click)="remove.emit()"
        >
          <mat-icon>delete</mat-icon>
        </button>
      }
      <span class="quantity" aria-live="polite">{{ quantity() }}</span>
      <button
        mat-icon-button
        type="button"
        aria-label="Agregar una unidad"
        [disabled]="quantity() >= max()"
        (click)="setQuantity.emit(quantity() + 1)"
      >
        <mat-icon>add</mat-icon>
      </button>
    </div>
  `,
  styles: `
    .stepper {
      display: flex;
      align-items: center;
      width: fit-content;
      border: var(--cp-border-soft);
      border-radius: var(--cp-radius);
    }
    .quantity {
      min-width: 2ch;
      font: var(--mat-sys-title-small);
      text-align: center;
    }
  `,
})
export class QuantityStepper {
  readonly quantity = input.required<number>();
  readonly max = input.required<number>();
  /** Names the piece for screen readers, for example "Cantidad de Poncho talla 3" */
  readonly label = input.required<string>();
  readonly setQuantity = output<number>();
  readonly remove = output();
}
