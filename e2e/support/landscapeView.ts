import { expect } from 'e2e';
import type { Locator } from 'e2e';

export async function expectWiderThanTall(target: Locator): Promise<void> {
  await expect
    .poll(
      async () => {
        const box = await target.boundingBox();

        return box ? box.width - box.height : 0;
      },
      { message: 'It never turned sideways.' },
    )
    .toBeGreaterThan(0);
}
