import { test } from '../support/fixtures';
import { signIn } from '../support/signIn';

test('signs the test athlete in and leaves the app open on Home', async ({
  screen,
}) => {
  await signIn(screen);
});
