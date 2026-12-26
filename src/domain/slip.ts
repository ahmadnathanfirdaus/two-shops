const NUMBER = /^[HL]-\d{4,6}$/;

export const isOrderNumber = (text: string): boolean => NUMBER.test(text);

/**
 * The order that a code is about. A slip holds the address of the order, so any phone can open it. Codes come from strangers,
 * so only the number is taken from it, and never the address itself.
 */
export const orderNumberFrom = (code: string): string | null => {
  const text = code.trim().toUpperCase();
  if (isOrderNumber(text)) return text;
  const found = /[?&]NUMBER=([HL]-\d{4,6})(?:&|#|$)/.exec(text)?.[1];
  return found ?? null;
};
