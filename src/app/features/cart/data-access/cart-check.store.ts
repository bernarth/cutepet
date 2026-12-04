import { Service, computed, effect, inject, resource, signal, untracked } from '@angular/core';

import { countUnits } from '@core/cart/cart-line';
import { itemsTotal, pickupFee } from '@core/cart/cart-summary';
import { AuthStore } from '@core/auth/auth.store';
import { CartStore } from '@core/cart/cart.store';
import { RUNTIME_CONFIG } from '@core/config/runtime-config';
import { SettingsRepository } from '@core/settings/settings.repository';
import { whatsappLink } from '@shared/whatsapp/whatsapp-link';
import { CartVariant, reviewCart, toCartItems } from '../models/cart-item';
import { chosenPickupPoint, hasDeliveryCost } from '../models/delivery';
import { shippingPromoNotice } from '../models/qr-checkout';
import { whatsappOrderMessage } from '../models/whatsapp-order';
import { CartRepository, OrderItemRequest } from './cart.repository';

/**
 * @description Provided by CartPage. Checks the stored cart against the database when the cart is
 * restored and on demand. The check also changes the cart (removes sold pieces), so it is an explicit
 * command instead of a resource
 */
@Service({ autoProvided: false })
export class CartCheckStore {
  private readonly auth = inject(AuthStore);
  private readonly cart = inject(CartStore);
  private readonly repository = inject(CartRepository);
  private readonly settingsRepository = inject(SettingsRepository);
  private readonly siteUrl = inject(RUNTIME_CONFIG).siteUrl;

  private readonly settingsResource = resource({
    loader: () => this.settingsRepository.getStoreSettings(),
  });
  private readonly pickupPointsResource = resource({
    loader: () => this.settingsRepository.getPickupPoints(),
  });
  /** Never creates a session: only a customer who already started a QR checkout has one */
  private readonly pendingPaymentResource = resource({
    params: () => this.auth.user()?.id,
    loader: () => this.repository.findPendingPayment(),
  });
  private readonly pendingPayment = computed(() =>
    this.pendingPaymentResource.hasValue() ? this.pendingPaymentResource.value() : null,
  );
  private readonly variants = signal<ReadonlyMap<number, CartVariant> | null>(null);
  private readonly checking = signal(false);
  private readonly checkFailed = signal(false);
  private readonly reviewNotices = signal<readonly string[]>([]);
  private latestCheck = 0;

  readonly delivery = this.cart.delivery;
  readonly pickupPointId = this.cart.pickupPointId;
  readonly notices = this.reviewNotices.asReadonly();

  readonly settings = computed(() =>
    this.settingsResource.hasValue() ? this.settingsResource.value() : null,
  );
  readonly pickupPoints = computed(() =>
    this.pickupPointsResource.hasValue() ? this.pickupPointsResource.value() : [],
  );
  readonly pickupPoint = computed(() =>
    chosenPickupPoint(this.pickupPoints(), this.cart.pickupPointId()),
  );
  readonly items = computed(() => {
    const variants = this.variants();
    return variants
      ? toCartItems(this.cart.lines(), variants, this.pendingPayment()?.variantIds)
      : [];
  });
  readonly hasReserved = computed(() => this.items().some((item) => item.isReserved));
  readonly pendingPaymentCode = computed(() => this.pendingPayment()?.code ?? null);
  readonly allReservedByYou = computed(() => {
    const reserved = this.items().filter((item) => item.isReserved);
    return reserved.length > 0 && reserved.every((item) => item.isReservedByYou);
  });

  private readonly orderItems = computed(() =>
    this.items()
      .filter((item) => !item.isReserved)
      .map((item) => ({
        ...item,
        unitPrice: item.variant.unitPrice,
        quantity: item.line.quantity,
      })),
  );
  readonly total = computed(() => itemsTotal(this.orderItems()));
  readonly units = computed(() => countUnits(this.orderItems()));
  readonly reserveItems = computed<OrderItemRequest[]>(() =>
    this.orderItems().map((item) => ({ variant_id: item.line.variantId, quantity: item.quantity })),
  );
  readonly qrCheckoutAvailable = computed(() => this.settings()?.qrCheckoutAvailable ?? false);
  readonly shippingPromo = computed(() =>
    shippingPromoNotice(this.settings()?.shippingPromo ?? null, this.units(), this.total()),
  );
  readonly pickupFee = computed(() => {
    const settings = this.settings();
    const point = this.pickupPoint();
    return settings && point
      ? pickupFee(this.orderItems(), point.fee, settings.freePickupFromUnits)
      : 0;
  });
  readonly shippingPaidByStore = computed(() => this.shippingPromo()?.paidByStore ?? false);
  readonly hasDeliveryCost = computed(() =>
    hasDeliveryCost(this.delivery(), this.pickupFee(), this.shippingPaidByStore()),
  );

  readonly whatsappUrl = computed(() => {
    const storeNumber = this.settings()?.storeWhatsapp;
    if (!storeNumber) {
      return null;
    }

    const message = whatsappOrderMessage({
      items: this.orderItems().map((item) => ({
        productName: item.variant.productName,
        sizeLabel: item.line.sizeLabel,
        measurements: item.variant.measurements,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        productUrl: `${this.siteUrl}/catalogo/${item.variant.slug}`,
      })),
      total: this.total(),
      units: this.units(),
      delivery: this.delivery(),
      pickupFee: this.pickupFee(),
      pickupPoint: this.pickupPoint(),
      shippingPaidByStore: this.shippingPaidByStore(),
    });

    return whatsappLink(storeNumber, message);
  });

  readonly isLoading = computed(
    () =>
      this.checking() ||
      !this.cart.restored() ||
      this.settingsResource.isLoading() ||
      this.pickupPointsResource.isLoading(),
  );
  readonly hasError = computed(
    () =>
      this.checkFailed() ||
      this.settingsResource.status() === 'error' ||
      this.pickupPointsResource.status() === 'error',
  );

  constructor() {
    effect(() => {
      if (this.cart.restored()) {
        untracked(() => void this.revalidate());
      }
    });
    effect(() => {
      const noPickup = this.pickupPointsResource.hasValue() && this.pickupPoints().length === 0;
      if (noPickup && this.cart.delivery() === 'pickup_point') {
        this.cart.delivery.set('bus_parcel');
      }
    });
  }

  /**
   * @description Only the latest check may change the cart. A failed check never touches it
   */
  async revalidate(): Promise<void> {
    const checkId = ++this.latestCheck;
    const lines = this.cart.lines();
    this.checking.set(true);
    this.checkFailed.set(false);

    try {
      const found = await this.repository.findVariants(lines.map((line) => line.variantId));
      if (checkId !== this.latestCheck) {
        return;
      }
      const variants = new Map(found.map((variant) => [variant.id, variant]));
      const review = reviewCart(lines, variants);

      this.cart.remove(review.soldIds);
      review.limits.forEach((limit) => this.cart.limit(limit.variantId, limit.maxQuantity));
      this.reviewNotices.set(review.notices);
      this.variants.set(variants);
    } catch {
      if (checkId === this.latestCheck) {
        this.checkFailed.set(true);
      }
    } finally {
      if (checkId === this.latestCheck) {
        this.checking.set(false);
      }
    }
  }

  reloadSettings(): void {
    this.settingsResource.reload();
  }

  reloadPickupPoints(): void {
    this.pickupPointsResource.reload();
  }

  retry(): void {
    if (this.settingsResource.status() === 'error') {
      this.settingsResource.reload();
    }
    if (this.pickupPointsResource.status() === 'error') {
      this.pickupPointsResource.reload();
    }
    void this.revalidate();
  }
}
