import { Component, inject, signal } from '@angular/core';
import { FormField, form, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { PickupPointFormModel, pickupPointFormSchema } from '../models/pickup-point-form';
import { SaveState } from './save-state';

export interface PickupPointDialogData {
  readonly title: string;
  readonly model: PickupPointFormModel;
  readonly freeFromUnits: number;
  readonly save: (model: PickupPointFormModel) => Promise<void>;
}

@Component({
  selector: 'cp-pickup-point-dialog',
  imports: [FormField, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  templateUrl: './pickup-point-dialog.html',
  styleUrl: './dialog-form.scss',
})
export class PickupPointDialog {
  protected readonly data = inject<PickupPointDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<PickupPointDialog, boolean>>(MatDialogRef);

  protected readonly saving = new SaveState();
  private readonly model = signal<PickupPointFormModel>({ ...this.data.model });
  protected readonly form = form(this.model, pickupPointFormSchema);

  protected save(event: Event): void {
    event.preventDefault();
    void submit(this.form, async () => {
      if (await this.saving.run(() => this.data.save(this.model()))) {
        this.dialogRef.close(true);
      }
    });
  }
}
