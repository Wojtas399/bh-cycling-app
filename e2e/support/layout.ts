import { expect } from 'e2e';
import type { Locator } from 'e2e';

export async function expectAbove(
  upper: Locator,
  lower: Locator,
): Promise<void> {
  await expect
    .poll(
      async () => {
        const upperBox = await upper.boundingBox();
        const lowerBox = await lower.boundingBox();

        return upperBox && lowerBox
          ? lowerBox.y - (upperBox.y + upperBox.height)
          : Number.NEGATIVE_INFINITY;
      },
      { message: 'It never sat above the other.' },
    )
    .toBeGreaterThanOrEqual(0);
}
