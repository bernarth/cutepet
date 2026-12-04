import { ComponentType } from '@angular/cdk/portal';
import { Component, DestroyRef, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormField, form, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';

import { ConfirmDialog, ConfirmDialogData } from '@shared/ui/confirm-dialog';
import { EmptyState } from '@shared/ui/empty-state';
import { LoadingBar } from '@shared/ui/loading-bar';
import { AdminSettingsStore } from '../data-access/admin-settings.store';
import { isoDate } from '@core/dates/date-format';
import { deactivationMessage, pickupPointFormFrom } from '../models/pickup-point-form';
import { qrExpiryNotice } from '../models/settings';
import {
  EMPTY_SETTINGS,
  QR_IMAGE_MAX_BYTES,
  QR_IMAGE_TYPES,
  SettingsFormModel,
  settingsSchema,
} from '../models/settings-form';
import { nextSortOrder } from '../models/sort-order';
import { PickupPointDialog, PickupPointDialogData } from '../ui/pickup-point-dialog';
import { PickupPointsList } from '../ui/pickup-points-list';
import { SaveState } from '../ui/save-state';

const DIALOG_CONFIG = { width: '560px', maxWidth: 'calc(100vw - 32px)' };

@Component({
  selector: 'cp-admin-settings-page',
  imports: [
    FormField,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSlideToggleModule,
    EmptyState,
    LoadingBar,
    PickupPointsList,
  ],
  templateUrl: './admin-settings-page.html',
  styleUrl: './admin-settings-page.scss',
})
export class AdminSettingsPage {
  protected readonly store = inject(AdminSettingsStore);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  private readonly today = isoDate(new Date());
  protected readonly saving = new SaveState();
  protected readonly qrFileError = signal<string | null>(null);
  private readonly newQrImage = signal<File | null>(null);

  private readonly model = linkedSignal<SettingsFormModel>(
    () => this.store.form() ?? { ...EMPTY_SETTINGS },
  );
  protected readonly form = form(this.model, settingsSchema(this.today));

  protected readonly qrNotice = computed(() =>
    qrExpiryNotice(this.model().qrExpiresOn, this.today),
  );
  protected readonly hasChanges = computed(() => this.form().dirty() || this.newQrImage() !== null);

  constructor() {
    this.store.reload();
    inject(DestroyRef).onDestroy(() => this.releasePreview());
  }

  protected pickQr(picker: HTMLInputElement): void {
    const [file] = picker.files ?? [];
    picker.value = '';

    if (!file) {
      return;
    }
    if (!QR_IMAGE_TYPES.includes(file.type)) {
      this.qrFileError.set('Sube el QR en PNG o JPG, tal como lo descargaste del banco.');
      return;
    }
    if (file.size > QR_IMAGE_MAX_BYTES) {
      this.qrFileError.set('La imagen pesa más de 2 MB. Usa la que descargaste del banco.');
      return;
    }

    this.releasePreview();
    this.qrFileError.set(null);
    this.newQrImage.set(file);
    this.form.qrImage().value.set(URL.createObjectURL(file));
  }

  protected async editPickupPoint(id: number | null): Promise<void> {
    const points = this.store.pickupPoints();
    const point = points.find((candidate) => candidate.id === id) ?? null;
    const data: PickupPointDialogData = {
      title: point ? `Editar ${point.name}` : 'Agregar punto de recojo',
      model: pickupPointFormFrom(point, nextSortOrder(points)),
      freeFromUnits: this.model().freePickupMinItems ?? 1,
      save: (model) => this.store.savePickupPoint(id, model),
    };
    if (await this.open(PickupPointDialog, data)) {
      this.notify(point ? 'Punto de recojo guardado' : 'Punto de recojo agregado');
    }
  }

  /**
   * @description Activating needs no confirmation. Deactivating says how many open orders use the point
   */
  protected async togglePickupPoint(id: number): Promise<void> {
    const point = this.store.pickupPoints().find((candidate) => candidate.id === id);
    if (!point) {
      return;
    }
    if (point.active) {
      const data: ConfirmDialogData = {
        title: `Desactivar ${point.name}`,
        message: deactivationMessage(point.openOrders),
        confirmLabel: 'Desactivar',
      };
      if (!(await this.open(ConfirmDialog, data))) {
        return;
      }
    }
    if (await this.saving.run(() => this.store.setPickupPointActive(id, !point.active))) {
      this.notify(point.active ? 'Punto de recojo desactivado' : 'Punto de recojo activado');
    }
  }

  protected save(event: Event): void {
    event.preventDefault();
    void submit(this.form, async () => {
      const saved = await this.saving.run(() => this.store.save(this.model(), this.newQrImage()));

      if (saved) {
        this.releasePreview();
        this.newQrImage.set(null);
        this.form().reset();
        this.snackBar.open('Configuración guardada', undefined, { duration: 3000 });
      }
    });
  }

  private async open<TDialog, TData>(
    component: ComponentType<TDialog>,
    data: TData,
  ): Promise<boolean> {
    const result: unknown = await firstValueFrom(
      this.dialog.open(component, { ...DIALOG_CONFIG, data }).afterClosed(),
    );
    return result === true;
  }

  private notify(message: string): void {
    this.snackBar.open(message, undefined, { duration: 3000 });
  }

  private releasePreview(): void {
    const image = this.model().qrImage;
    if (image.startsWith('blob:')) {
      URL.revokeObjectURL(image);
    }
  }
}
