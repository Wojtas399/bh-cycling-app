import { healthDataConsent } from '../healthDataConsent';
import { HEALTH_DATA_CONSENT_VERSION } from '@/constants/legal';

const CURRENT_VERSION = 4;
const CURRENT_RECORD = { consentVersion: CURRENT_VERSION };
const OLDER_RECORD = { consentVersion: 3 };
const SCOPE_WITH_WELLNESS =
  'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:READ';
const SCOPE_WITH_WELLNESS_WRITE_ONLY =
  'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:WRITE';
const SCOPE_WITHOUT_WELLNESS = 'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ';

describe('healthDataConsent', () => {
  describe('state', () => {
    it('is given with a current record and Wellness access granted', () => {
      expect(
        healthDataConsent(CURRENT_RECORD, SCOPE_WITH_WELLNESS, CURRENT_VERSION)
          .state,
      ).toBe('given');
    });

    it('is given with a current record and only Wellness write access granted, as when the athlete ticks UPDATE on Intervals.icu', () => {
      expect(
        healthDataConsent(
          CURRENT_RECORD,
          SCOPE_WITH_WELLNESS_WRITE_ONLY,
          CURRENT_VERSION,
        ).state,
      ).toBe('given');
    });

    it('needs consent without a record, even when a stale token still carries Wellness access', () => {
      expect(
        healthDataConsent(null, SCOPE_WITH_WELLNESS, CURRENT_VERSION).state,
      ).toBe('needsConsent');
    });

    it('needs consent with a record for an older consent version', () => {
      expect(
        healthDataConsent(OLDER_RECORD, SCOPE_WITH_WELLNESS, CURRENT_VERSION)
          .state,
      ).toBe('needsConsent');
    });

    it('needs only a re-authorization with a current record but no Wellness access', () => {
      expect(
        healthDataConsent(
          CURRENT_RECORD,
          SCOPE_WITHOUT_WELLNESS,
          CURRENT_VERSION,
        ).state,
      ).toBe('needsReauthorization');
    });

    it('is given with a current record and an unknown stored scope, leaving the request to decide', () => {
      expect(
        healthDataConsent(CURRENT_RECORD, null, CURRENT_VERSION).state,
      ).toBe('given');
    });
  });

  describe('hasCurrentRecord, which alone unlocks heart rate in Activities', () => {
    it('is true with a current record and Wellness access granted', () => {
      expect(
        healthDataConsent(CURRENT_RECORD, SCOPE_WITH_WELLNESS, CURRENT_VERSION)
          .hasCurrentRecord,
      ).toBe(true);
    });

    it('is true with a current record but no Wellness access, where the state needs only a re-authorization', () => {
      expect(
        healthDataConsent(
          CURRENT_RECORD,
          SCOPE_WITHOUT_WELLNESS,
          CURRENT_VERSION,
        ).hasCurrentRecord,
      ).toBe(true);
    });

    it('is false without a record, even when a stale token still carries Wellness access', () => {
      expect(
        healthDataConsent(null, SCOPE_WITH_WELLNESS, CURRENT_VERSION)
          .hasCurrentRecord,
      ).toBe(false);
    });

    it('is false with a record for an older consent version', () => {
      expect(
        healthDataConsent(OLDER_RECORD, SCOPE_WITH_WELLNESS, CURRENT_VERSION)
          .hasCurrentRecord,
      ).toBe(false);
    });
  });

  describe('canWriteWeight', () => {
    it('is true with a current record and Wellness write access granted', () => {
      expect(
        healthDataConsent(
          CURRENT_RECORD,
          SCOPE_WITH_WELLNESS_WRITE_ONLY,
          CURRENT_VERSION,
        ).canWriteWeight,
      ).toBe(true);
    });

    it('is false with a current record but only Wellness read access, as when the athlete leaves READ ticked on Intervals.icu', () => {
      expect(
        healthDataConsent(CURRENT_RECORD, SCOPE_WITH_WELLNESS, CURRENT_VERSION)
          .canWriteWeight,
      ).toBe(false);
    });

    it('is false without a record, even when the token carries Wellness write access', () => {
      expect(
        healthDataConsent(null, SCOPE_WITH_WELLNESS_WRITE_ONLY, CURRENT_VERSION)
          .canWriteWeight,
      ).toBe(false);
    });

    it('is false with a record for an older consent version', () => {
      expect(
        healthDataConsent(
          OLDER_RECORD,
          SCOPE_WITH_WELLNESS_WRITE_ONLY,
          CURRENT_VERSION,
        ).canWriteWeight,
      ).toBe(false);
    });

    it('is false with a current record and an unknown stored scope, since a feature that writes never assumes the write access', () => {
      expect(
        healthDataConsent(CURRENT_RECORD, null, CURRENT_VERSION).canWriteWeight,
      ).toBe(false);
    });
  });

  describe('connect, which a new connection, a reconnect after a 401 and authorizing again all use', () => {
    const CONNECTION_SCOPES = [
      'ACTIVITY:READ',
      'CALENDAR:READ',
      'SETTINGS:READ',
    ];

    it('asks only for the connection scopes and keeps the consent without a record', () => {
      expect(healthDataConsent(null, null, CURRENT_VERSION).connect).toEqual({
        scopes: CONNECTION_SCOPES,
        healthData: { action: 'keep', consentVersion: CURRENT_VERSION },
      });
    });

    it('asks for Wellness write access too and keeps the consent with a current record, so a reconnect after a 401 keeps Wellness and entering Weight', () => {
      expect(
        healthDataConsent(CURRENT_RECORD, null, CURRENT_VERSION).connect,
      ).toEqual({
        scopes: [...CONNECTION_SCOPES, 'WELLNESS:WRITE'],
        healthData: { action: 'keep', consentVersion: CURRENT_VERSION },
      });
    });

    it('asks for Wellness write access again with a current record whose access was taken away on Intervals.icu', () => {
      expect(
        healthDataConsent(
          CURRENT_RECORD,
          SCOPE_WITHOUT_WELLNESS,
          CURRENT_VERSION,
        ).connect,
      ).toEqual({
        scopes: [...CONNECTION_SCOPES, 'WELLNESS:WRITE'],
        healthData: { action: 'keep', consentVersion: CURRENT_VERSION },
      });
    });

    it('asks only for the connection scopes with a record for an older consent version', () => {
      expect(
        healthDataConsent(OLDER_RECORD, SCOPE_WITH_WELLNESS, CURRENT_VERSION)
          .connect,
      ).toEqual({
        scopes: CONNECTION_SCOPES,
        healthData: { action: 'keep', consentVersion: CURRENT_VERSION },
      });
    });
  });

  describe('grant', () => {
    it('grants the consent to the current version with the age statement, asking for Wellness write access too, so entering Weight needs no second trip to Intervals.icu', () => {
      expect(healthDataConsent(null, null, CURRENT_VERSION).grant).toEqual({
        scopes: [
          'ACTIVITY:READ',
          'CALENDAR:READ',
          'SETTINGS:READ',
          'WELLNESS:WRITE',
        ],
        healthData: {
          action: 'grant',
          consentVersion: CURRENT_VERSION,
          ageConfirmed: true,
        },
      });
    });
  });

  describe('withdraw', () => {
    it('withdraws the consent, asking only for the connection scopes so Intervals.icu takes both Wellness read and write access away too', () => {
      expect(
        healthDataConsent(CURRENT_RECORD, SCOPE_WITH_WELLNESS, CURRENT_VERSION)
          .withdraw,
      ).toEqual({
        scopes: ['ACTIVITY:READ', 'CALENDAR:READ', 'SETTINGS:READ'],
        healthData: { action: 'withdraw' },
      });
    });
  });

  describe("at the app's consent version, which names saving the Weight the athlete enters", () => {
    it('needs consent with a version 3 record, given before the consent named saving Weight', () => {
      expect(
        healthDataConsent(
          { consentVersion: 3 },
          SCOPE_WITH_WELLNESS,
          HEALTH_DATA_CONSENT_VERSION,
        ).state,
      ).toBe('needsConsent');
    });

    it('is given with a version 4 record', () => {
      expect(
        healthDataConsent(
          { consentVersion: 4 },
          SCOPE_WITH_WELLNESS,
          HEALTH_DATA_CONSENT_VERSION,
        ).state,
      ).toBe('given');
    });
  });
});
