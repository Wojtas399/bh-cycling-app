import { lacksScope } from '../intervalsScopes';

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
