import { formatCm, formatCmRange } from './centimeters';

describe('formatCm', () => {
  it('keeps the number and the unit together with a non breaking space', () => {
    expect(formatCm(38.5)).toBe('38,5 cm');
  });

  it('only joins the last number of a range to the unit', () => {
    expect(formatCmRange(45, 49.5)).toBe('45 a 49,5 cm');
  });
});
