import {
  type GarminConnection,
  canConnectGarmin,
  garminReadGate,
  garminRow,
} from '../garminConnection';

const SWITCH_ON = { loading: false, enabled: true };
const SWITCH_OFF = { loading: false, enabled: false };
const INTERVALS_CONNECTED = { loading: false, isConnected: true };
const NOT_CONNECTED = { status: 'notConnected' } as const;
const CONNECTED_ON = '2026-12-26';
const CONNECTED = {
  status: 'connected',
  connectedOn: CONNECTED_ON,
  partialPermissions: false,
} as const;
const ENDED_IN_GARMIN = { status: 'endedInGarmin' } as const;
const SWITCH_LOADING = { loading: true, enabled: false };
const INTERVALS_NOT_CONNECTED = { loading: false, isConnected: false };

describe('garminRow', () => {
  it('offers Garmin to an athlete with Intervals.icu connected while the switch is on', () => {
    expect(garminRow(NOT_CONNECTED, INTERVALS_CONNECTED, SWITCH_ON)).toEqual({
      kind: 'notConnected',
    });
  });

  it('hides the row from an unconnected athlete while the switch is off', () => {
    expect(garminRow(NOT_CONNECTED, INTERVALS_CONNECTED, SWITCH_OFF)).toEqual({
      kind: 'hidden',
    });
  });

  it('shows since when a connected athlete is connected, with no partial permissions line', () => {
    expect(
      garminRow(
        {
          status: 'connected',
          connectedOn: CONNECTED_ON,
          partialPermissions: false,
        },
        INTERVALS_CONNECTED,
        SWITCH_ON,
      ),
    ).toEqual({
      kind: 'connected',
      connectedOn: CONNECTED_ON,
      partialPermissions: false,
    });
  });

  it('adds the partial permissions line when some data is off in Garmin Connect', () => {
    expect(
      garminRow(
        { ...CONNECTED, partialPermissions: true },
        INTERVALS_CONNECTED,
        SWITCH_ON,
      ),
    ).toEqual({
      kind: 'connected',
      connectedOn: CONNECTED_ON,
      partialPermissions: true,
    });
  });

  it('keeps showing a connected athlete their connection while the switch is off, so they can still disconnect', () => {
    expect(garminRow(CONNECTED, INTERVALS_CONNECTED, SWITCH_OFF)).toEqual({
      kind: 'connected',
      connectedOn: CONNECTED_ON,
      partialPermissions: false,
    });
  });

  it('keeps showing a connected athlete their connection while the switch is still loading', () => {
    expect(garminRow(CONNECTED, INTERVALS_CONNECTED, SWITCH_LOADING)).toEqual({
      kind: 'connected',
      connectedOn: CONNECTED_ON,
      partialPermissions: false,
    });
  });

  it('shows a connection that is still connected while Intervals.icu is not, as the backend ends it', () => {
    expect(garminRow(CONNECTED, INTERVALS_NOT_CONNECTED, SWITCH_ON)).toEqual({
      kind: 'connected',
      connectedOn: CONNECTED_ON,
      partialPermissions: false,
    });
  });

  it('says the connection was ended in Garmin Connect', () => {
    expect(garminRow(ENDED_IN_GARMIN, INTERVALS_CONNECTED, SWITCH_ON)).toEqual({
      kind: 'endedInGarmin',
    });
  });

  it('hides a connection ended in Garmin Connect while the switch is off, as it can only be reconnected', () => {
    expect(garminRow(ENDED_IN_GARMIN, INTERVALS_CONNECTED, SWITCH_OFF)).toEqual(
      { kind: 'hidden' },
    );
  });

  it.each([
    ['not connected', NOT_CONNECTED],
    ['ended in Garmin Connect', ENDED_IN_GARMIN],
  ])(
    'explains that Garmin needs Intervals.icu to an athlete without it, whose Garmin is %s',
    (_, garmin) => {
      expect(garminRow(garmin, INTERVALS_NOT_CONNECTED, SWITCH_ON)).toEqual({
        kind: 'needsIntervals',
      });
    },
  );

  it('hides the row from an athlete without Intervals.icu while the switch is off', () => {
    expect(
      garminRow(NOT_CONNECTED, INTERVALS_NOT_CONNECTED, SWITCH_OFF),
    ).toEqual({ kind: 'hidden' });
  });

  it('hides the row from an unconnected athlete until the switch has loaded', () => {
    expect(
      garminRow(NOT_CONNECTED, INTERVALS_CONNECTED, SWITCH_LOADING),
    ).toEqual({ kind: 'hidden' });
  });

  it('hides the row until the Garmin Connection has loaded', () => {
    expect(
      garminRow({ status: 'loading' }, INTERVALS_CONNECTED, SWITCH_ON),
    ).toEqual({ kind: 'hidden' });
  });

  it('hides the row from an unconnected athlete until the Intervals.icu connection has loaded', () => {
    expect(
      garminRow(
        NOT_CONNECTED,
        { loading: true, isConnected: false },
        SWITCH_ON,
      ),
    ).toEqual({ kind: 'hidden' });
  });
});

describe('canConnectGarmin', () => {
  it('lets an unconnected athlete connect while the switch is on', () => {
    expect(
      canConnectGarmin(
        garminRow(NOT_CONNECTED, INTERVALS_CONNECTED, SWITCH_ON),
      ),
    ).toBe(true);
  });

  it('lets an athlete reconnect through the same flow after the connection was ended in Garmin Connect', () => {
    expect(
      canConnectGarmin(
        garminRow(ENDED_IN_GARMIN, INTERVALS_CONNECTED, SWITCH_ON),
      ),
    ).toBe(true);
  });

  it('lets nobody connect while the switch is off', () => {
    expect(
      canConnectGarmin(
        garminRow(NOT_CONNECTED, INTERVALS_CONNECTED, SWITCH_OFF),
      ),
    ).toBe(false);
    expect(
      canConnectGarmin(
        garminRow(ENDED_IN_GARMIN, INTERVALS_CONNECTED, SWITCH_OFF),
      ),
    ).toBe(false);
  });

  it('offers no connect to a connected athlete or one without Intervals.icu', () => {
    expect(
      canConnectGarmin(garminRow(CONNECTED, INTERVALS_CONNECTED, SWITCH_ON)),
    ).toBe(false);
    expect(
      canConnectGarmin(
        garminRow(NOT_CONNECTED, INTERVALS_NOT_CONNECTED, SWITCH_ON),
      ),
    ).toBe(false);
  });
});

describe('garminReadGate', () => {
  const CONNECTED: GarminConnection = {
    status: 'connected',
    connectedOn: '2026-12-26',
    partialPermissions: false,
  };
  const CURRENT_CONSENT = { loading: false, hasCurrentRecord: true };

  it('opens under a current Health Data Consent while Garmin is connected', () => {
    expect(garminReadGate(CURRENT_CONSENT, CONNECTED)).toBe('open');
  });

  it.each([
    [
      'the consent record',
      { loading: true, hasCurrentRecord: false },
      CONNECTED,
    ],
    ['the Garmin Connection', CURRENT_CONSENT, { status: 'loading' } as const],
  ])('is deciding while %s loads', (_, consent, connection) => {
    expect(garminReadGate(consent, connection)).toBe('deciding');
  });

  it.each<[string, GarminConnection]>([
    ['not connected', { status: 'notConnected' }],
    ['ended in Garmin Connect', { status: 'endedInGarmin' }],
  ])('stays closed when Garmin is %s', (_, connection) => {
    expect(garminReadGate(CURRENT_CONSENT, connection)).toBe('closed');
  });

  it('stays closed without a current Health Data Consent, even while Garmin is connected', () => {
    expect(
      garminReadGate({ loading: false, hasCurrentRecord: false }, CONNECTED),
    ).toBe('closed');
  });
});
