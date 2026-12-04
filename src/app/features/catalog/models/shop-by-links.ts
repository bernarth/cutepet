import { FILTER_PARAMS, FilterOption } from './catalog-filters';

export interface ShopByLink {
  readonly label: string;
  readonly queryParams: Readonly<Record<string, string>>;
}

/**
 * @description Home shortcuts into the filtered catalog: pet types first, then categories
 */
export function shopByLinks(
  petTypes: readonly FilterOption[],
  categories: readonly FilterOption[],
): ShopByLink[] {
  const link = (param: string) => (option: FilterOption) => ({
    label: option.label,
    queryParams: { [param]: option.value },
  });
  return [
    ...petTypes.map(link(FILTER_PARAMS.petType)),
    ...categories.map(link(FILTER_PARAMS.category)),
  ];
}
