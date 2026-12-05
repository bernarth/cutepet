import {
  Component,
  ElementRef,
  computed,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';

import { DeliveryMethod } from '@core/orders/customer-details';
import { PickupPoint } from '@core/orders/pickup-point';
import { pickupFeeText } from '../models/delivery';
import { ShippingPromoNotice, busParcelNotes } from '../models/qr-checkout';
import { CheckoutBar } from './checkout-bar';
import { PickupPointChoice } from './pickup-point-choice';

const HIGHLIGHT_MS = 1600;

@Component({
  selector: 'cp-cart-summary-panel',
  imports: [MatButtonModule, MatCheckboxModule, MatRadioModule, CheckoutBar, PickupPointChoice],
  templateUrl: './cart-summary-panel.html',
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-md);
      padding: var(--cp-space-md);
      border: var(--cp-border-soft);
      border-radius: var(--cp-radius);
      background: var(--mat-sys-surface-container-low);
    }
    h2 {
      margin: 0;
      font: var(--mat-sys-title-large);
      font-family: var(--cp-font-display);
    }
    .label {
      font: var(--mat-sys-label-large);
    }
    mat-radio-group {
      display: flex;
      flex-direction: column;
      margin-top: calc(-1 * var(--cp-space-sm));
    }
    p {
      margin: 0;
    }
    .hint {
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface-variant);
    }
    mat-checkbox {
      margin: calc(-1 * var(--cp-space-sm)) 0 0 calc(-1 * var(--cp-space-sm));
      border-radius: var(--cp-radius);
    }
    .highlight {
      animation: highlight 1.6s ease-out;
    }
    @keyframes highlight {
      from {
        background: var(--cp-brand);
      }
      to {
        background: transparent;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .highlight {
        animation: none;
        background: var(--cp-brand-soft);
      }
    }
    .reminder {
      font: var(--mat-sys-body-small);
      text-align: center;
    }
    .policy {
      margin-top: calc(-1 * var(--cp-space-sm));
      font: var(--mat-sys-body-small);
      color: var(--mat-sys-on-surface-variant);
    }
    .note {
      margin-top: calc(-1 * var(--cp-space-sm));
      font: var(--mat-sys-body-medium);
      color: var(--mat-sys-on-surface);
    }
  `,
})
export class CartSummaryPanel {
  readonly total = input.required<number>();
  readonly units = input.required<number>();
  readonly pickupPoints = input.required<readonly PickupPoint[]>();
  readonly pickupPoint = input.required<PickupPoint | null>();
  readonly pickupFee = input.required<number>();
  readonly freePickupFromUnits = input.required<number>();
  readonly whatsappUrl = input.required<string | null>();
  readonly hasReserved = input.required<boolean>();
  readonly allReservedByYou = input.required<boolean>();
  readonly qrCheckoutAvailable = input.required<boolean>();
  readonly qrDisabledMessage = input.required<string>();
  readonly shippingPromo = input.required<ShippingPromoNotice | null>();
  readonly delivery = model.required<DeliveryMethod>();
  readonly pickupPointId = model.required<number | null>();
  readonly measurementsChecked = model.required<boolean>();
  readonly ordered = output();
  readonly recheck = output();
  readonly payWithQr = output();

  protected readonly canOrder = computed(() => this.units() > 0 && this.measurementsChecked());
  protected readonly showCheckReminder = computed(
    () => this.units() > 0 && !this.measurementsChecked(),
  );
  protected readonly highlightCheck = signal(false);
  private readonly measurementsCheck = viewChild.required('measurementsCheck', {
    read: ElementRef<HTMLElement>,
  });
  protected readonly pickupFeeText = computed(() =>
    pickupFeeText(this.pickupFee(), this.freePickupFromUnits()),
  );
  protected readonly busParcelNotes = computed(() =>
    this.delivery() === 'bus_parcel' ? busParcelNotes(this.shippingPromo()) : [],
  );
  protected readonly shownPickupPoints = computed(() =>
    this.delivery() === 'pickup_point' ? this.pickupPoints() : [],
  );
  protected readonly hints = computed(() => {
    const hints: string[] = [];
    if (!this.qrCheckoutAvailable()) {
      hints.push(
        this.whatsappUrl() ? this.qrDisabledMessage() : 'Muy pronto podrás hacer tu pedido aquí.',
      );
    }
    if (this.units() === 0) {
      hints.push(
        this.allReservedByYou()
          ? 'Tus prendas están reservadas en tu pago pendiente.'
          : 'Tus prendas están reservadas por alguien más en este momento.',
      );
    }
    return hints;
  });
  protected readonly secondaryWhatsappUrl = computed(() =>
    this.qrCheckoutAvailable() ? this.whatsappUrl() : null,
  );

  /**
   * @description The button only looks disabled, so a tap before checking the measurements takes the
   * customer to the checkbox instead of doing nothing
   */
  protected tryPayWithQr(): void {
    if (this.canOrder()) {
      this.payWithQr.emit();
    } else if (this.units() > 0) {
      this.showMeasurementsCheck();
    }
  }

  private showMeasurementsCheck(): void {
    const element = this.measurementsCheck().nativeElement;
    element.scrollIntoView({ block: 'center' });
    element.querySelector('input')?.focus({ preventScroll: true });
    this.highlightCheck.set(false);
    requestAnimationFrame(() => this.highlightCheck.set(true));
    setTimeout(() => this.highlightCheck.set(false), HIGHLIGHT_MS);
  }
}
