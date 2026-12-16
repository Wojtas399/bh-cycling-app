import { msg, requiredString } from '@/lib/validation';
import { isEnterableWeight, parseEnteredWeight } from '@/lib/weight';
import * as v from 'valibot';

export const weightEntrySchema = v.object({
  weight: v.pipe(
    requiredString('weight.entry.validation.required'),
    v.rawTransform(({ dataset, addIssue, NEVER }) => {
      const kilograms = parseEnteredWeight(dataset.value);

      if (kilograms === null) {
        addIssue({ message: msg('weight.entry.validation.format') });

        return NEVER;
      }

      return kilograms;
    }),
    v.check(isEnterableWeight, msg('weight.entry.validation.range')),
  ),
});

export type WeightEntryInput = v.InferInput<typeof weightEntrySchema>;
export type WeightEntryValues = v.InferOutput<typeof weightEntrySchema>;
