import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * - Server: public pages that must show a real preview when shared on WhatsApp/Facebook
 *   and be indexable by Google (catalog and product pages change with stock, sizes are edited by the admin)
 * - Client: private or session-dependent pages (cart, checkout, account, admin)
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Server },
  { path: 'catalogo', renderMode: RenderMode.Server },
  { path: 'catalogo/:slug', renderMode: RenderMode.Server },
  { path: 'guia-de-tallas', renderMode: RenderMode.Server },
  { path: 'personalizado', renderMode: RenderMode.Server },
  { path: 'puntos-de-recojo', renderMode: RenderMode.Server },
  { path: 'privacidad', renderMode: RenderMode.Server },
  {
    path: 'mi-cuenta/pedido/:token',
    renderMode: RenderMode.Client,
    headers: { 'X-Robots-Tag': 'noindex' },
  },
  { path: '**', renderMode: RenderMode.Client },
];
