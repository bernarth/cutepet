import { PickupPoint } from '@core/orders/pickup-point';

export interface PickupPointLink {
  readonly label: string;
  readonly icon: string;
  readonly url: string;
}

/** Only the links the owner added, map first */
export function pickupPointLinks(
  point: Pick<PickupPoint, 'mapsUrl' | 'videoUrl'>,
): PickupPointLink[] {
  const links: PickupPointLink[] = [
    { label: 'Abrir en Google Maps', icon: 'map', url: point.mapsUrl },
    { label: 'Ver cómo llegar', icon: 'play_circle', url: point.videoUrl },
  ];
  return links.filter((link) => link.url !== '');
}
