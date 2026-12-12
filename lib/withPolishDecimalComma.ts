export function withPolishDecimalComma(value: number, digits: number): string {
  return value.toFixed(digits).replace('.', ',');
}
