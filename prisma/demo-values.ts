/** Deterministic ids and valid documents for the demo's data. */

/** A fixed UUID (v7 layout) per kind and number — the same every run. */
export function id(kind: number, n: number): string {
  const tail = (kind * 0x10000 + n).toString(16).padStart(12, '0');

  return `01d0e000-0000-7000-8000-${tail}`;
}

function checkDigit(digits: number[], weights: number[]): number {
  const sum = digits.reduce((total, digit, index) => total + digit * weights[index]!, 0);
  const rest = sum % 11;

  return rest < 2 ? 0 : 11 - rest;
}

/** A CNPJ with valid check digits, from a 12-digit base. */
export function cnpj(base: string): string {
  const digits = base.split('').map(Number);
  const first = checkDigit(digits, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const second = checkDigit([...digits, first], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const all = `${base}${first}${second}`;

  return `${all.slice(0, 2)}.${all.slice(2, 5)}.${all.slice(5, 8)}/${all.slice(8, 12)}-${all.slice(12)}`;
}

/** A CPF with valid check digits, from a 9-digit base. */
export function cpf(base: string): string {
  const digits = base.split('').map(Number);
  const first = checkDigit(digits, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const second = checkDigit([...digits, first], [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const all = `${base}${first}${second}`;

  return `${all.slice(0, 3)}.${all.slice(3, 6)}.${all.slice(6, 9)}-${all.slice(9)}`;
}
