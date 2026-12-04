import { Component, computed, input, output } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';

import { PickupPoint } from '@core/orders/pickup-point';
import { pickupOptionText, pickupRuleText } from '../models/delivery';

/**
 * @description The active pickup points with their fee. A single point is shown as text, not as a
 * choice of one. Nothing is shown without points
 */
@Component({
  selector: 'cp-pickup-point-choice',
  imports: [MatRadioModule],
  host: { '[style.display]': "points().length ? 'flex' : 'none'" },
  template: `
    @if (options().length > 1) {
      <span class="label" id="pickup-point-label">Punto de recojo</span>
      <mat-radio-group
        aria-labelledby="pickup-point-label"
        [value]="chosen()?.id"
        (change)="choose.emit($event.value)"
      >
        @for (option of options(); track option.id) {
          <mat-radio-button [value]="option.id">{{ option.text }}</mat-radio-button>
        }
      </mat-radio-group>
    } @else if (options()[0]; as option) {
      <p>{{ option.text }}</p>
    }
    @if (chosen()?.address; as address) {
      <p class="hint">Dirección: {{ address }}</p>
    }
    <p class="hint">{{ ruleText() }}</p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-xs);
      padding-left: var(--cp-space-md);
      border-left: 2px solid var(--mat-sys-outline-variant);
    }
    .label {
      font: var(--mat-sys-label-large);
    }
    mat-radio-group {
      display: flex;
      flex-direction: column;
    }
    p {
      margin: 0;
    }
    .hint {
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class PickupPointChoice {
  readonly points = input.required<readonly PickupPoint[]>();
  readonly chosen = input.required<PickupPoint | null>();
  readonly isFree = input.required<boolean>();
  readonly freeFromUnits = input.required<number>();
  readonly choose = output<number>();

  protected readonly options = computed(() =>
    this.points().map((point) => ({
      id: point.id,
      text: pickupOptionText(point, this.isFree()),
    })),
  );
  protected readonly ruleText = computed(() => pickupRuleText(this.freeFromUnits(), this.isFree()));
}
