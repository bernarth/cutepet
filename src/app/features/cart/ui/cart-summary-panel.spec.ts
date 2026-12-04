import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CartSummaryPanel } from './cart-summary-panel';

async function setup(qrCheckoutAvailable: boolean) {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(CartSummaryPanel);
  const inputs: Record<string, unknown> = {
    total: 120,
    units: 1,
    pickupPoints: [],
    pickupPoint: null,
    pickupFee: 0,
    freePickupFromUnits: 3,
    whatsappUrl: 'https://wa.me/59170000000?text=hola',
    hasReserved: false,
    allReservedByYou: false,
    qrCheckoutAvailable,
    qrDisabledMessage: 'Por ahora solo pedidos por WhatsApp.',
    shippingPromo: null,
    delivery: 'bus_parcel',
    pickupPointId: null,
    measurementsChecked: false,
  };
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  await fixture.whenStable();

  const element = fixture.nativeElement as HTMLElement;
  const qrButton = () =>
    [...element.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Pagar con QR'),
    );
  const whatsappLink = () => element.querySelector<HTMLAnchorElement>('a[href^="https://wa.me"]');
  const checkMeasurements = async () => {
    element.querySelector<HTMLInputElement>('mat-checkbox input')?.click();
    await fixture.whenStable();
  };

  return { fixture, qrButton, whatsappLink, checkMeasurements };
}

describe('CartSummaryPanel', () => {
  it('keeps both order buttons disabled until the measurements are checked', async () => {
    const { qrButton, whatsappLink, checkMeasurements } = await setup(true);

    expect(qrButton()?.disabled).toBe(true);
    expect(whatsappLink()?.getAttribute('aria-disabled')).toBe('true');

    await checkMeasurements();

    expect(qrButton()?.disabled).toBe(false);
    expect(whatsappLink()?.getAttribute('aria-disabled')).not.toBe('true');
  });

  it('keeps the WhatsApp order disabled when it is the only way to order', async () => {
    const { qrButton, whatsappLink, checkMeasurements } = await setup(false);

    expect(qrButton()).toBeUndefined();
    expect(whatsappLink()?.getAttribute('aria-disabled')).toBe('true');

    await checkMeasurements();

    expect(whatsappLink()?.getAttribute('aria-disabled')).not.toBe('true');
  });

  it('writes the checked box back to the cart page', async () => {
    const { fixture, checkMeasurements } = await setup(true);

    await checkMeasurements();

    expect(fixture.componentInstance.measurementsChecked()).toBe(true);
  });
});
