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

  it('rejects text that reads as no Weight', () => {
    expect(errors('72,45')).toEqual({
      weight: 'weight.entry.validation.format',
    });
  });

  it('hands the submit kilograms, from a comma or a dot', () => {
    expect(v.parse(weightEntrySchema, { weight: '72,4' })).toEqual({
      weight: 72.4,
    });
    expect(v.parse(weightEntrySchema, { weight: ' 300.0 ' })).toEqual({
      weight: 300,
    });
  });
});
