import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { AccountView } from '../data-access/account.store';
import { VisitorPanel } from './visitor-panel';

/**
 * @description Google sign-in for visitors, or the account email with "Cerrar sesión". Nothing for guests
 */
@Component({
  selector: 'cp-account-session',
  imports: [MatButtonModule, MatIconModule, VisitorPanel],
  template: `
    @switch (view()) {
      @case ('visitor') {
        <cp-visitor-panel
          [whatsappUrl]="whatsappUrl()"
          [isBusy]="isBusy()"
          (signIn)="signIn.emit()"
        />
      }
      @case ('account') {
        <div class="session">
          <p class="email">{{ email() }}</p>
          <button mat-stroked-button type="button" [disabled]="isBusy()" (click)="signOut.emit()">
            <mat-icon>logout</mat-icon>
            Cerrar sesión
          </button>
        </div>
      }
    }
  `,
  styles: `
    .session {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--cp-space-sm);
      margin-bottom: var(--cp-space-lg);
    }
    .email {
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class AccountSession {
  readonly view = input.required<AccountView>();
  readonly email = input.required<string>();
  readonly whatsappUrl = input.required<string | null>();
  readonly isBusy = input.required<boolean>();
  readonly signIn = output();
  readonly signOut = output();
}
