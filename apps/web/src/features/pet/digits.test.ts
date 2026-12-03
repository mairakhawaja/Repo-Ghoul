import { describe, expect, it } from 'vitest';
import { diffDigits } from './digits.js';
describe('diffDigits', () => {
  it('swaps only the digits that changed and keeps the shared leading ones still', () => {
    const cells = diffDigits('1299', '1305');
    expect(cells.map((c) => c.ch).join('')).toBe('1305');
    expect(cells[0]).toMatchObject({ ch: '1', same: true });
    expect(cells[1]).toMatchObject({ ch: '3', old: '2', same: false });
  });
  it('rolls 100 down to 16: every digit changes', () => {
    const cells = diffDigits('100', '16');
    expect(cells.map((c) => c.ch)).toEqual(['1', '6']);
    expect(cells[0]).toMatchObject({ same: true });
    expect(cells[1]).toMatchObject({ ch: '6', old: '0', same: false, stagger: 2 });
  });
  it('rolls 16 up to 99 and marks the last two digits to ripple', () => {
    const cells = diffDigits('16', '99');
    expect(cells.map((c) => [c.ch, c.old, c.stagger])).toEqual([
      ['9', '1', 1],
      ['9', '6', 2],
    ]);
  });
  it('has no old digit for a digit with nothing to replace', () => {
    const cells = diffDigits('99', '100');
    expect(cells[0]).toMatchObject({ ch: '1', same: false });
    expect(cells[0]?.old).toBeUndefined();
  });
  it('shows an unchanged number as all still', () => {
    expect(diffDigits('42', '42').every((c) => c.same)).toBe(true);
  });
});
