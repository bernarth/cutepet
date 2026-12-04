import { Routes } from '@angular/router';

import { signInLandingGuard } from '@core/auth/sign-in-landing.guard';
import { Shell } from '@core/layout/shell';

export const routes: Routes = [
  {
    path: '',
    component: Shell,
    children: [
      {
        path: '',
        title: 'CutePet - Ropa para mascotas',
        canActivate: [signInLandingGuard],
        loadComponent: () => import('@features/catalog/pages/home-page').then((m) => m.HomePage),
      },
      {
        path: 'catalogo',
        loadChildren: () =>
          import('@features/catalog/catalog.routes').then((m) => m.CATALOG_ROUTES),
      },
      {
        path: 'carrito',
        title: 'Carrito - CutePet',
        loadComponent: () => import('@features/cart/pages/cart-page').then((m) => m.CartPage),
      },
      {
        path: 'pagar',
        title: 'Pagar - CutePet',
        loadComponent: () =>
          import('@features/checkout/pages/checkout-page').then((m) => m.CheckoutPage),
      },
      {
        path: 'pagar/:code',
        title: 'Pagar - CutePet',
        loadComponent: () =>
          import('@features/checkout/pages/checkout-page').then((m) => m.CheckoutPage),
      },
      {
        path: 'guia-de-tallas',
        title: 'Guía de tallas - CutePet',
        loadComponent: () =>
          import('@features/catalog/pages/size-guide-page').then((m) => m.SizeGuidePage),
      },
      {
        path: 'personalizado',
        title: 'Prendas a medida - CutePet',
        loadComponent: () =>
          import('@features/custom-request/pages/custom-request-page').then(
            (m) => m.CustomRequestPage,
          ),
      },
      {
        path: 'puntos-de-recojo',
        title: 'Puntos de recojo - CutePet',
        loadComponent: () =>
          import('@features/pickup-points/pages/pickup-points-page').then(
            (m) => m.PickupPointsPage,
          ),
      },
      {
        path: 'privacidad',
        title: 'Política de privacidad - CutePet',
        loadComponent: () =>
          import('@features/privacy/pages/privacy-page').then((m) => m.PrivacyPage),
      },
      {
        path: 'ingresar/google',
        title: 'Ingresar con Google - CutePet',
        loadComponent: () =>
          import('@features/account/pages/google-sign-in-page').then((m) => m.GoogleSignInPage),
      },
      {
        path: 'mi-cuenta',
        title: 'Mi cuenta - CutePet',
        loadComponent: () =>
          import('@features/account/pages/account-page').then((m) => m.AccountPage),
      },
      {
        path: 'mi-cuenta/pedido/:token',
        title: 'Tu pedido - CutePet',
        loadComponent: () =>
          import('@features/account/pages/order-tracking-page').then((m) => m.OrderTrackingPage),
      },
    ],
  },
  {
    path: 'admin',
    loadChildren: () => import('@features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
