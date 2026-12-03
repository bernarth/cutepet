import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { Pet } from './pet';

/**
 * @description "Usar medidas de" with one button per saved pet. Shows nothing without pets
 */
@Component({
  selector: 'cp-pet-picker',
  imports: [MatButtonModule, MatIconModule],
  template: `
    @if (pets().length > 0) {
      <p id="pet-picker-label">Usar medidas de</p>
      <div class="pets" role="group" aria-labelledby="pet-picker-label">
        @for (pet of pets(); track pet.id) {
          <button mat-stroked-button type="button" (click)="pick.emit(pet)">
            <mat-icon>pets</mat-icon>
            {{ pet.name }}
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    p {
      margin: 0 0 var(--cp-space-xs);
      font: var(--mat-sys-label-large);
    }
    .pets {
      display: flex;
      flex-wrap: wrap;
      gap: var(--cp-space-sm);
      margin-bottom: var(--cp-space-md);
    }
  `,
})
export class PetPicker {
  readonly pets = input.required<readonly Pet[]>();
  readonly pick = output<Pet>();
}
