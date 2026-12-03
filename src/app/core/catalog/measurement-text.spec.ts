import { measurementText, parseMeasurement } from './measurement-text';

describe('parseMeasurement', () => {
  it('accepts a dot or a comma as decimal separator', () => {
    expect(parseMeasurement('38')).toBe(38);
    expect(parseMeasurement(' 38,5 ')).toBe(38.5);
    expect(parseMeasurement('38.5')).toBe(38.5);
  });

  it('returns undefined for empty, zero or text', () => {
    expect(parseMeasurement('')).toBeUndefined();
    expect(parseMeasurement('0')).toBeUndefined();
    expect(parseMeasurement('abc')).toBeUndefined();
  });
});

describe('measurementText', () => {
  it('writes the decimal comma and leaves missing measurements empty', () => {
    expect(measurementText(38.5)).toBe('38,5');
    expect(measurementText(40)).toBe('40');
    expect(measurementText(null)).toBe('');
    expect(measurementText(undefined)).toBe('');
  });
});
