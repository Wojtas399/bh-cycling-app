import type {
  Control,
  FieldValues,
  Path,
  UseFormSetFocus,
} from 'react-hook-form';

export interface FormBinding<T extends FieldValues, TTransformed = T> {
  control: Control<T, unknown, TTransformed>;
  setFocus: UseFormSetFocus<T>;
  busy: boolean;
  onFieldChange: () => void;
  serverError: (name: Path<T>) => string;
  deps?: Partial<Record<Path<T>, Path<T>[]>>;
}

export function noServerErrorOnAnyField(): string {
  return '';
}
