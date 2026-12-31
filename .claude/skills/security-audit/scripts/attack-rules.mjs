const { FIRESTORE_EMULATOR_HOST, GCLOUD_PROJECT } = process.env;

if (!FIRESTORE_EMULATOR_HOST || !GCLOUD_PROJECT?.startsWith('demo-')) {
  throw new Error('Run this through the Firestore emulator on a demo project.');
}

const DOCUMENTS = `http://${FIRESTORE_EMULATOR_HOST}/v1/projects/${GCLOUD_PROJECT}/databases/(default)/documents`;

const INTEGRATION = 'users/victim/integrations/intervals';
const CONSENT = 'users/victim/consents/healthData';
const PREFERENCES = 'users/victim/preferences/features';

const encode = value =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

function signedInAs(uid) {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    sub: uid,
    user_id: uid,
    email_verified: true,
    aud: GCLOUD_PROJECT,
    iss: `https://securetoken.google.com/${GCLOUD_PROJECT}`,
    iat: now,
    exp: now + 3600,
    firebase: { sign_in_provider: 'password', identities: {} },
  };

  return {
    Authorization: `Bearer ${encode({ alg: 'none', typ: 'JWT' })}.${encode(claims)}.`,
  };
}

const ACTORS = {
  anonymous: {},
  attacker: signedInAs('attacker'),
  owner: signedInAs('victim'),
};

const read = path => ({ name: `read ${path}`, method: 'GET', path });
const remove = path => ({ name: `delete ${path}`, method: 'DELETE', path });
const write = (path, fields) => ({
  name: `write ${path} ${JSON.stringify(fields)}`,
  method: 'PATCH',
  path,
  body: { fields },
});
const queryEveryUsers = collectionId => ({
  name: `query every user's ${collectionId}`,
  method: 'POST',
  path: ':runQuery',
  body: {
    structuredQuery: { from: [{ collectionId, allDescendants: true }] },
  },
});

const TOKEN = { accessToken: { stringValue: 'forged' } };
const FORGED_CONSENT = { consentVersion: { integerValue: '99' } };
const VALID_PREFERENCES = { weightEnabled: { booleanValue: true } };

const DENIED_TO_STRANGERS = [
  read(INTEGRATION),
  write(INTEGRATION, TOKEN),
  remove(INTEGRATION),
  read(CONSENT),
  write(CONSENT, FORGED_CONSENT),
  remove(CONSENT),
  read(PREFERENCES),
  write(PREFERENCES, VALID_PREFERENCES),
  remove(PREFERENCES),
  read('users/victim'),
  read('users'),
  queryEveryUsers('integrations'),
  queryEveryUsers('consents'),
  queryEveryUsers('preferences'),
];

const DENIED_TO_THE_OWNER = [
  write(INTEGRATION, TOKEN),
  write(CONSENT, FORGED_CONSENT),
  remove(CONSENT),
  write(PREFERENCES, { ...VALID_PREFERENCES, admin: { booleanValue: true } }),
  write(PREFERENCES, { weightEnabled: { stringValue: 'yes' } }),
  remove(PREFERENCES),
  write('users/victim', VALID_PREFERENCES),
  write('users/victim/anything/else', VALID_PREFERENCES),
];

const ALLOWED_TO_THE_OWNER = [
  read(INTEGRATION),
  read(CONSENT),
  write(PREFERENCES, VALID_PREFERENCES),
  read(PREFERENCES),
  remove(INTEGRATION),
];

const expecting = (actor, denied, requests) =>
  requests.map(request => ({ actor, denied, request }));

const cases = [
  ...expecting('anonymous', true, DENIED_TO_STRANGERS),
  ...expecting('attacker', true, DENIED_TO_STRANGERS),
  ...expecting('owner', true, DENIED_TO_THE_OWNER),
  ...expecting('owner', false, ALLOWED_TO_THE_OWNER),
];

async function statusOf(actor, { method, path, body }) {
  const separator = path.startsWith(':') ? '' : '/';
  const response = await fetch(`${DOCUMENTS}${separator}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...ACTORS[actor] },
    body: body && JSON.stringify(body),
  });

  await response.arrayBuffer();

  return response.status;
}

let failures = 0;

for (const { actor, denied, request } of cases) {
  const status = await statusOf(actor, request);
  const held = denied ? status === 403 : status === 200 || status === 404;

  if (!held) failures += 1;

  console.log(
    `${held ? 'ok  ' : 'FAIL'} ${status} ${actor} must ${denied ? 'not ' : ''}${request.name}`,
  );
}

console.log(`${cases.length} requests, ${failures} failed`);
process.exitCode = failures ? 1 : 0;
