import { Component, computed, input, model } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

import { CartLine } from '@core/cart/cart-line';
import { sizeChipLabel } from '../models/cart-presence';
import { Variant } from '../models/product';

@Component({
  selector: 'cp-size-picker',
  imports: [MatButtonToggleModule],
  template: `
    <span class="label" id="size-picker-label">Talla</span>
    <mat-button-toggle-group
      aria-labelledby="size-picker-label"
      hideSingleSelectionIndicator
      [value]="selectedId()"
      (change)="selectedId.set($event.value)"
    >
      @for (variant of variants(); track variant.id) {
        @let count = inCart().get(variant.id) ?? 0;
        <mat-button-toggle
          [value]="variant.id"
          [disabled]="variant.isReserved"
          [aria-label]="chipLabel(variant.sizeLabel, count)"
        >
          <span class="size">
            {{ variant.sizeLabel }}
            @if (count > 0) {
              <span class="count" aria-hidden="true">{{ count }}</span>
            }
          </span>
        </mat-button-toggle>
      }
    </mat-button-toggle-group>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-xs);
    }
    .label {
      font: var(--mat-sys-label-large);
    }
    mat-button-toggle-group {
      --mat-button-toggle-height: 44px;
      flex-wrap: wrap;
      width: fit-content;
      max-width: 100%;
    }
    mat-button-toggle {
      min-width: 60px;
    }
    .size {
      position: relative;
      display: inline-block;
    }
    .count {
      position: absolute;
      top: 4px;
      left: calc(100% + 2px);
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-width: 1rem;
      height: 1rem;
      padding: 0 3px;
      border-radius: 999px;
      background: var(--mat-sys-primary);
      color: var(--mat-sys-on-primary);
      font: var(--mat-sys-label-small);
      line-height: 1;
      pointer-events: none;
    }
  `,
})
export class SizePicker {
  readonly variants = input.required<readonly Variant[]>();
  readonly cartLines = input<readonly CartLine[]>([]);
  readonly selectedId = model<number | null>(null);

  protected readonly inCart = computed(
    () => new Map(this.cartLines().map((line) => [line.variantId, line.quantity])),
  );
  protected readonly chipLabel = sizeChipLabel;
}
