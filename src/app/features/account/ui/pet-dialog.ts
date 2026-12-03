import { Component, inject, signal } from '@angular/core';
import { FormField, form, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { Pet, PetInput, PetType } from '@core/pets/pet';
import { petErrorMessage, petFormFrom, petFormSchema, toPetInput } from '../models/pet-form';

export interface PetDialogData {
  /** Null to add a new pet */
  readonly pet: Pet | null;
  readonly petTypes: readonly PetType[];
  readonly save: (pet: PetInput) => Promise<void>;
}

@Component({
  selector: 'cp-pet-dialog',
  imports: [
    FormField,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './pet-dialog.html',
  styles: `
    mat-dialog-content {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-xs);
    }
    mat-form-field {
      width: 100%;
    }
    .measurements {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: var(--cp-space-sm);
    }
    p {
      margin: 0;
    }
    .note {
      margin-bottom: var(--cp-space-sm);
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .error {
      color: var(--mat-sys-error);
    }
  `,
})
export class PetDialog {
  protected readonly data = inject<PetDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<PetDialog, boolean>>(MatDialogRef);

  private readonly model = signal(petFormFrom(this.data.pet));
  protected readonly form = form(this.model, petFormSchema);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected save(event: Event): void {
    event.preventDefault();
    void submit(this.form, async () => {
      this.isSaving.set(true);
      this.errorMessage.set(null);
      try {
        await this.data.save(toPetInput(this.model()));
        this.dialogRef.close(true);
      } catch (error) {
        this.errorMessage.set(petErrorMessage(error));
      } finally {
        this.isSaving.set(false);
      }
    });
  }
}
