import { confirmPasswordHandler } from './account/confirmPassword';
import { deleteAccountHandler } from './account/deleteAccount';
import { removeForeignPasswordHandler } from './account/removeForeignPassword';
import { disconnectIntervalsHandler } from './intervals/disconnect';
import {
  exchangeIntervalsTokenHandler,
  intervalsClientId,
  intervalsClientSecret,
} from './intervals/exchangeToken';
import { getApps, initializeApp } from 'firebase-admin/app';
import { setGlobalOptions } from 'firebase-functions/v2';
import { onCall } from 'firebase-functions/v2/https';

if (!getApps().length) {
  initializeApp();
}

const MAX_INSTANCES_TO_CAP_THE_BILL = 10;

setGlobalOptions({
  region: 'europe-west1',
  maxInstances: MAX_INSTANCES_TO_CAP_THE_BILL,
});

export const exchangeIntervalsToken = onCall(
  { secrets: [intervalsClientId, intervalsClientSecret] },
  exchangeIntervalsTokenHandler,
);

export const disconnectIntervals = onCall(disconnectIntervalsHandler);

export const confirmPassword = onCall(confirmPasswordHandler);

export const removeForeignPassword = onCall(removeForeignPasswordHandler);

export const deleteAccount = onCall(deleteAccountHandler);
