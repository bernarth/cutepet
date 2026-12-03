import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { MAX_PETS, Pet } from '@core/pets/pet';
import { petMeasurementsText } from '../models/pet-form';

@Component({
  selector: 'cp-pets-panel',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <p class="intro">Guarda sus medidas para encontrar su talla con un toque.</p>
    @if (hasError()) {
      <p role="alert">No pudimos cargar tus mascotas.</p>
      <button mat-stroked-button type="button" (click)="retry.emit()">Reintentar</button>
    } @else {
      <ul>
        @for (pet of pets(); track pet.id) {
          <li>
            <div class="info">
              <h3>{{ pet.name }}</h3>
              <p class="meta">{{ pet.petTypeName }} · {{ measurementsText(pet) }}</p>
            </div>
            <div class="actions">
              <button mat-button type="button" (click)="edit.emit(pet)">
                <mat-icon>edit</mat-icon>
                Editar
              </button>
              <button mat-button type="button" (click)="remove.emit(pet)">
                <mat-icon>delete</mat-icon>
                Borrar
              </button>
            </div>
          </li>
        }
      </ul>
      @if (pets().length < maxPets) {
        <button mat-stroked-button type="button" [disabled]="isLoading()" (click)="add.emit()">
          <mat-icon>add</mat-icon>
          Agregar mascota
        </button>
      } @else {
        <p class="meta">Puedes guardar hasta {{ maxPets }} mascotas.</p>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--cp-space-sm);
    }
    p,
    h3,
    ul {
      margin: 0;
    }
    .intro {
      font: var(--mat-sys-body-medium);
    }
    ul {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-sm);
      width: 100%;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--cp-space-xs) var(--cp-space-sm);
      padding: var(--cp-space-sm) var(--cp-space-md);
      border: var(--cp-border-soft);
      border-radius: var(--cp-radius);
      background: var(--mat-sys-surface-container-lowest);
    }
    .info {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    h3 {
      font: var(--mat-sys-title-medium);
    }
    .meta {
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
    }
  `,
})
export class PetsPanel {
  readonly pets = input.required<readonly Pet[]>();
  readonly isLoading = input.required<boolean>();
  readonly hasError = input.required<boolean>();
  readonly add = output();
  readonly edit = output<Pet>();
  readonly remove = output<Pet>();
  readonly retry = output();

  protected readonly maxPets = MAX_PETS;

  protected measurementsText(pet: Pet): string {
    return petMeasurementsText(pet);
  }
}
