import { weightEntrySchema } from '../weightEntrySchema';
import { firstIssuePerField } from '@/test-utils/schemaIssues';
import * as v from 'valibot';

function errors(weight: string) {
  return firstIssuePerField(weightEntrySchema, { weight });
}

describe('weightEntrySchema', () => {
  it('requires a Weight', () => {
    expect(errors('')).toEqual({ weight: 'weight.entry.validation.required' });
  });

  it.each([['72,45'], ['abc'], ['72,']])(
    'rejects %p, which reads as no Weight',
    text => {
      expect(errors(text)).toEqual({
        weight: 'weight.entry.validation.format',
      });
    },
  );

  it.each([['19,9'], ['7,2'], ['300,1']])(
    'rejects %p kg, outside 20–300 kg',
    text => {
      expect(errors(text)).toEqual({
        weight: 'weight.entry.validation.range',
      });
    },
  );

  it('hands the submit kilograms, from a comma or a dot', () => {
    expect(v.parse(weightEntrySchema, { weight: '72,4' })).toEqual({
      weight: 72.4,
    });
    expect(v.parse(weightEntrySchema, { weight: ' 300.0 ' })).toEqual({
      weight: 300,
    });
  });
});
