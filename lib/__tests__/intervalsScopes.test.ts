import { grantsScope, lacksScope } from '../intervalsScopes';

describe('lacksScope', () => {
  it('reads scopes separated by commas, as Intervals.icu stores them', () => {
    expect(lacksScope('ACTIVITY:READ,CALENDAR:READ', 'WELLNESS:READ')).toBe(
      true,
    );
    expect(lacksScope('ACTIVITY:READ,WELLNESS:READ', 'WELLNESS:READ')).toBe(
      false,
    );
  });

  it('reads scopes separated by spaces, as OAuth returns them', () => {
    expect(lacksScope('ACTIVITY:READ CALENDAR:READ', 'WELLNESS:READ')).toBe(
      true,
    );
    expect(lacksScope('ACTIVITY:READ WELLNESS:READ', 'WELLNESS:READ')).toBe(
      false,
    );
  });

  it('takes a write scope as covering the read scope, since Intervals.icu stores only the higher one the athlete ticked', () => {
    expect(
      lacksScope(
        'ACTIVITY:WRITE,CALENDAR:WRITE,SETTINGS:WRITE,WELLNESS:WRITE',
        'WELLNESS:READ',
      ),
    ).toBe(false);
    expect(lacksScope('ACTIVITY:WRITE,CALENDAR:WRITE', 'WELLNESS:READ')).toBe(
      true,
    );
  });

  it('shows nothing missing for an unknown stored scope, leaving the request to decide', () => {
    expect(lacksScope(null, 'WELLNESS:READ')).toBe(false);
  });

  it('counts a granted write scope as its read scope, since UPDATE on Intervals.icu includes READ', () => {
    expect(lacksScope('ACTIVITY:READ,WELLNESS:WRITE', 'WELLNESS:READ')).toBe(
      false,
    );
  });

  it('does not count a granted read scope as its write scope', () => {
    expect(lacksScope('ACTIVITY:READ,WELLNESS:READ', 'WELLNESS:WRITE')).toBe(
      true,
    );
  });

  it("does not count another area's write scope as the read scope", () => {
    expect(lacksScope('ACTIVITY:WRITE,CALENDAR:READ', 'WELLNESS:READ')).toBe(
      true,
    );
  });
});

describe('grantsScope', () => {
  it('reads scopes separated by commas or spaces', () => {
    expect(grantsScope('ACTIVITY:READ,WELLNESS:WRITE', 'WELLNESS:WRITE')).toBe(
      true,
    );
    expect(grantsScope('ACTIVITY:READ WELLNESS:WRITE', 'WELLNESS:WRITE')).toBe(
      true,
    );
    expect(grantsScope('ACTIVITY:READ,WELLNESS:READ', 'WELLNESS:WRITE')).toBe(
      false,
    );
  });

  it('counts a granted write scope as its read scope', () => {
    expect(grantsScope('ACTIVITY:READ,WELLNESS:WRITE', 'WELLNESS:READ')).toBe(
      true,
    );
  });

  it('grants nothing for an unknown stored scope, so a feature that writes never assumes the access', () => {
    expect(grantsScope(null, 'WELLNESS:WRITE')).toBe(false);
  });
});
