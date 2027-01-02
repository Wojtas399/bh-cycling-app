import { fastSteps } from '../check';

const PAGE = 'app/(app)/activity/[id].tsx';

function argsByStep(touched: { changed?: string[]; deleted?: string[] }) {
  return new Map(
    fastSteps({ changed: [], deleted: [], ...touched }).map(step => [
      step.name,
      step.args,
    ]),
  );
}

describe('fastSteps', () => {
  it('runs nothing when nothing changed', () => {
    expect(argsByStep({}).size).toBe(0);
  });

  it('lints and tests only the changed app files, and leaves functions alone', () => {
    const steps = argsByStep({ changed: [PAGE] });

    expect(steps.get('eslint')).toContain(PAGE);
    expect(steps.get('jest')).toContain(PAGE);
    expect(steps.has('tsc')).toBe(true);
    expect(steps.has('functions tsc')).toBe(false);
  });

  it('checks a functions file from its own folder, and leaves the app alone', () => {
    const steps = argsByStep({ changed: ['functions/src/index.ts'] });

    expect(steps.get('functions eslint')).toContain('src/index.ts');
    expect(steps.get('functions jest')).toContain('src/index.ts');
    expect(steps.has('functions tsc')).toBe(true);
    expect(steps.has('tsc')).toBe(false);
  });

  it('type-checks after a deletion, without passing the missing file on', () => {
    const steps = argsByStep({ deleted: ['lib/gone.ts'] });

    expect(steps.has('tsc')).toBe(true);
    expect([...steps.values()].flat()).not.toContain('lib/gone.ts');
  });

  it('checks the format of files ESLint does not lint', () => {
    const steps = argsByStep({ changed: ['README.md', PAGE] });

    expect(steps.get('prettier')).toContain('README.md');
    expect(steps.get('prettier')).not.toContain(PAGE);
  });
});
