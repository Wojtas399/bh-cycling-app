import * as deployedFunctions from '../index';

describe('the deployed Cloud Functions', () => {
  it.each(Object.entries(deployedFunctions))(
    'deploys %s to europe-west1 only',
    (_name, deployedFunction) => {
      expect(deployedFunction.__endpoint.region).toEqual(['europe-west1']);
    },
  );

  it.each(Object.entries(deployedFunctions))(
    'caps the instances of %s, so a flood of calls has a bounded cost',
    (_name, deployedFunction) => {
      expect(deployedFunction.__endpoint.maxInstances).toEqual(
        expect.any(Number),
      );
    },
  );
});
