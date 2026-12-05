import { Size } from '@core/catalog/size';
import { hasProductsInSize, recommendSize } from './size-calculator';

function size(id: number, label: string, [neck, chest, back]: number[][]): Size {
  return {
    id,
    label,
    sortOrder: id,
    neck: { min: neck[0], max: neck[1] },
    chest: { min: chest[0], max: chest[1] },
    backLength: { min: back[0], max: back[1] },
  };
}

const SIZES: Size[] = [
  size(3, '0', [
    [24, 26],
    [35, 39],
    [25, 29],
  ]),
  size(1, '000', [
    [17, 20],
    [25, 29],
    [15, 19],
  ]),
  size(2, '00', [
    [21, 23],
    [30, 34],
    [20, 24],
  ]),
];

describe('recommendSize', () => {
  it('treats each range as [min, next size min) to cover the 1 cm gaps', () => {
    expect(recommendSize(SIZES, { chest: 29.5 }).size?.label).toBe('000');
    expect(recommendSize(SIZES, { chest: 30 }).size?.label).toBe('00');
  });

  it('lets the last size reach max + 1', () => {
    expect(recommendSize(SIZES, { chest: 39.9 }).size?.label).toBe('0');
    expect(recommendSize(SIZES, { chest: 40 }).size).toBeNull();
  });

  it('recommends the largest match and flags that the matches differ', () => {
    const result = recommendSize(SIZES, { chest: 27, neck: 22, backLength: 26 });
    expect(result.size?.label).toBe('0');
    expect(result.matchesDiffer).toBe(true);
    expect(result.approximate).toBe(false);
  });

  it('does not flag a difference when every measurement matches the same size', () => {
    const result = recommendSize(SIZES, { chest: 31, neck: 22, backLength: 21 });
    expect(result.size?.label).toBe('00');
    expect(result.matchesDiffer).toBe(false);
  });

  it('suggests a custom request when any measurement is outside every size', () => {
    expect(recommendSize(SIZES, { chest: 31, neck: 10 }).size).toBeNull();
  });

  it('marks the result as approximate with fewer than three measurements', () => {
    expect(recommendSize(SIZES, { chest: 31 }).approximate).toBe(true);
  });
});

describe('hasProductsInSize', () => {
  it('knows when the catalog has products in the suggested size', () => {
    expect(hasProductsInSize([2, 3], 3)).toBe(true);
    expect(hasProductsInSize([2, 3], 4)).toBe(false);
  });

  it('keeps the catalog link when the stock is unknown', () => {
    expect(hasProductsInSize(null, 4)).toBe(true);
  });
});
