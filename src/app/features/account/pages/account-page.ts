import { Clipboard } from '@angular/cdk/clipboard';
import { Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';

import { ACCOUNT_PATH } from '@core/auth/return-path';
import { RUNTIME_CONFIG } from '@core/config/runtime-config';
import { Pet } from '@core/pets/pet';
import { PetsStore } from '@core/pets/pets.store';
import { ConfirmDialog, ConfirmDialogData } from '@shared/ui/confirm-dialog';
import { LoadingBar } from '@shared/ui/loading-bar';
import { PageHeader } from '@shared/ui/page-header';
import { SIGN_IN_FAILURE_MESSAGES, SignInFailure } from '../models/sign-in-failure';
import { AccountStore } from '../data-access/account.store';
import { GuestTransferStore } from '../data-access/guest-transfer.store';
import { AccountOrders } from '../ui/account-orders';
import { AccountSession } from '../ui/account-session';
import { KeepOrdersPanel } from '../ui/keep-orders-panel';
import { PetDialog, PetDialogData } from '../ui/pet-dialog';
import { PetsPanel } from '../ui/pets-panel';
import { SignInHelp } from '../ui/sign-in-help';
import { TransferNoticeCard } from '../ui/transfer-notice-card';

const DIALOG_CONFIG = { width: '520px', maxWidth: 'calc(100vw - 32px)' };

const NOT_MINE_DIALOG: ConfirmDialogData = {
  title: '¿Ingresar sin estos pedidos?',
  message:
    'Dejarán de verse en este navegador. Si alguno es tuyo, guárdalo primero en tu cuenta: después solo podremos encontrarlo por WhatsApp.',
  confirmLabel: 'Sí, ingresar sin ellos',
  cancelLabel: 'Volver',
};

@Component({
  selector: 'cp-account-page',
  imports: [
    PageHeader,
    LoadingBar,
    AccountOrders,
    KeepOrdersPanel,
    AccountSession,
    SignInHelp,
    TransferNoticeCard,
    PetsPanel,
  ],
  providers: [AccountStore, GuestTransferStore],
  templateUrl: './account-page.html',
  styleUrl: './account-page.scss',
  host: { '(window:pageshow)': 'store.checkUnfinishedSignIn()' },
})
export class AccountPage {
  protected readonly store = inject(AccountStore);
  protected readonly transfer = inject(GuestTransferStore);
  protected readonly pets = inject(PetsStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly clipboard = inject(Clipboard);
  private readonly accountUrl = `${inject(RUNTIME_CONFIG).siteUrl}${ACCOUNT_PATH}`;

  protected copyLink(): void {
    const copied = this.clipboard.copy(this.accountUrl);
    this.say(copied ? 'Enlace copiado' : 'No se pudo copiar el enlace');
  }

  protected async signIn(): Promise<void> {
    this.sayIfFailed(await this.store.signIn());
  }

  protected async signOut(): Promise<void> {
    if (await this.store.signOut()) {
      this.say('No se pudo cerrar la sesión. Inténtalo de nuevo.');
    }
  }

  protected async signInWithoutOrders(): Promise<void> {
    const dialog = this.dialog.open(ConfirmDialog, {
      data: NOT_MINE_DIALOG,
      maxWidth: DIALOG_CONFIG.maxWidth,
    });
    if ((await firstValueFrom(dialog.afterClosed())) === true) {
      this.sayIfFailed(await this.store.signInWithoutOrders());
    }
  }

  protected openPetDialog(pet: Pet | null): void {
    const data: PetDialogData = {
      pet,
      petTypes: this.store.petTypes(),
      save: (input) => (pet ? this.pets.update(pet.id, input) : this.pets.add(input)),
    };
    this.dialog.open(PetDialog, { ...DIALOG_CONFIG, data });
  }

  protected async removePet(pet: Pet): Promise<void> {
    const dialog = this.dialog.open(ConfirmDialog, {
      data: {
        title: `¿Borrar a ${pet.name}?`,
        message: 'Se borrarán sus medidas guardadas.',
        confirmLabel: 'Sí, borrar',
        cancelLabel: 'Volver',
      } satisfies ConfirmDialogData,
      maxWidth: DIALOG_CONFIG.maxWidth,
    });
    if ((await firstValueFrom(dialog.afterClosed())) !== true) {
      return;
    }
    try {
      await this.pets.remove(pet.id);
      this.say(`Borramos a ${pet.name}.`);
    } catch {
      this.say('No pudimos borrar. Revisa tu conexión e inténtalo de nuevo.');
    }
  }

  private sayIfFailed(failure: SignInFailure | null): void {
    if (failure === 'linking_unavailable') {
      this.say(SIGN_IN_FAILURE_MESSAGES[failure]);
    } else if (failure) {
      this.say('No pudimos abrir el ingreso con Google. Inténtalo de nuevo.');
    }
  }

  private say(message: string): void {
    this.snackBar.open(message, 'Cerrar', { duration: 8000 });
  }
}
