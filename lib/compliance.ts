export type ComplianceBand = 'green' | 'orange' | 'red';

export function complianceBand(value: number): ComplianceBand {
  if (value >= 80 && value <= 120) return 'green';

  if (value >= 50 && value <= 150) return 'orange';

  return 'red';
}
