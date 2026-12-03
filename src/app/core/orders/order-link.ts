import { ACCOUNT_PATH } from '@core/auth/return-path';

/** Anyone with the link sees the order status, with or without a session */
export function orderLinkPath(shareToken: string): string {
  return `${ACCOUNT_PATH}/pedido/${shareToken}`;
}

export function orderLinkUrl(siteUrl: string, shareToken: string): string {
  return `${siteUrl}${orderLinkPath(shareToken)}`;
}
