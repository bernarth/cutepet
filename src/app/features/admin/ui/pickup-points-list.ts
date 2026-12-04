import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import {
  AdminPickupPoint,
  noActivePointsWarning,
  toPickupPointRow,
} from '../models/pickup-point-form';
import { CatalogList } from './catalog-list';

/**
 * @description The pickup points of the settings page. Each change is saved at once
 */
@Component({
  selector: 'cp-pickup-points-list',
  imports: [MatButtonModule, MatIconModule, CatalogList],
  template: `
    <p class="hint">Los cambios en los puntos se guardan al momento.</p>
    @if (warning(); as text) {
      <p class="notice" role="status"><mat-icon aria-hidden="true">warning</mat-icon>{{ text }}</p>
    }
    <cp-catalog-list
      inactiveLabel="Inactivo"
      [rows]="rows()"
      (edit)="edit.emit($event)"
      (toggleActive)="toggleActive.emit($event)"
    />
    <button mat-stroked-button type="button" (click)="edit.emit(null)">
      <mat-icon>add</mat-icon>
      Agregar punto
    </button>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-sm);
      margin-bottom: var(--cp-space-md);
    }
    p {
      margin: 0;
    }
    .hint {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .notice {
      display: flex;
      gap: var(--cp-space-xs);
      padding: var(--cp-space-sm) var(--cp-space-md);
      border-radius: var(--cp-radius);
      background: color-mix(in srgb, var(--cp-brand) 35%, var(--cp-bg));
    }
    button {
      align-self: flex-start;
    }
  `,
})
export class PickupPointsList {
  readonly points = input.required<readonly AdminPickupPoint[]>();
  readonly edit = output<number | null>();
  readonly toggleActive = output<number>();

  protected readonly rows = computed(() => this.points().map(toPickupPointRow));
  protected readonly warning = computed(() => noActivePointsWarning(this.points()));
}
