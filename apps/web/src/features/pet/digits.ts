export interface DigitCell {
  /** The character to show. */
  ch: string;
  /** The digit it replaces, shown leaving upward. Absent for characters that did not change. */
  old?: string;
  /** Leading characters old and new share: they stay still. */
  same: boolean;
  /** 0 for most digits, 1 and 2 for the last two so they ripple. */
  stagger: 0 | 1 | 2;
}
/**
 * Splits a number change into cells for the transitions.dev number pop-in: the leading characters
 * both numbers share stay still and only the digits that changed swap (see the recipe's JS).
 */
export function diffDigits(prev: string, next: string): DigitCell[] {
  let same = 0;
  while (same < prev.length && same < next.length && prev[same] === next[same]) same += 1;
  return [...next].map((ch, i) => {
    const fromEnd = next.length - 1 - i;
    const stagger = fromEnd === 0 ? 2 : fromEnd === 1 ? 1 : 0;
    if (i < same || !/\d/.test(ch)) return { ch, same: true, stagger: 0 };
    const old = prev[prev.length - (next.length - i)];
    return old !== undefined && /\d/.test(old)
      ? { ch, old, same: false, stagger }
      : { ch, same: false, stagger };
  });
}
